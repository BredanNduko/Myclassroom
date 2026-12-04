import express from 'express';
import fs from 'fs';
import { body, validationResult } from 'express-validator';
import type { Request, Response } from 'express';
import { authMiddleware, roleMiddleware } from '../middleware/auth';
import { generateId } from '../utils/auth';
import db from '../models/db';
import { canAccessClass } from '../middleware/classAccess';
import { upload } from '../middleware/upload';

const router = express.Router();

router.get('/class/:classId', authMiddleware, (req: Request, res: Response) => {
  const { classId } = req.params;
  if (!canAccessClass(req.user!, classId)) {
    return res.status(403).json({ error: 'You do not have access to this class' });
  }

  const assignments = db.prepare(`
    SELECT a.*, u.name as lecturerName,
      (SELECT COUNT(*) FROM assignment_submissions WHERE assignmentId = a.id) as submissionCount
    FROM assignments a
    JOIN users u ON a.lecturerId = u.id
    WHERE a.classId = ?
    ORDER BY a.dueDate ASC
  `).all(classId);

  res.json({ assignments });
});

router.post('/', authMiddleware, roleMiddleware('lecturer'), [
  body('classId').notEmpty(),
  body('title').trim().notEmpty(),
  body('dueDate').optional().isISO8601(),
], async (req: Request, res: Response) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }
  const { classId, title, description, dueDate, points } = req.body;
  const lecturerId = req.user!.userId;

  const classExists = db.prepare('SELECT id FROM classes WHERE id = ? AND lecturerId = ?')
    .get(classId, lecturerId);
  if (!classExists) {
    return res.status(404).json({ error: 'Class not found or unauthorized' });
  }

  const id = generateId();
  db.prepare(`
    INSERT INTO assignments (id, classId, lecturerId, title, description, dueDate, points)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `).run(id, classId, lecturerId, title, description || '', dueDate || null, points || 100);

  res.status(201).json({ message: 'Assignment created', assignmentId: id });
});

router.delete('/:id', authMiddleware, roleMiddleware('lecturer'), (req: Request, res: Response) => {
  const { id } = req.params;
  const lecturerId = req.user!.userId;

  const result = db.prepare('DELETE FROM assignments WHERE id = ? AND lecturerId = ?')
    .run(id, lecturerId);

  if (result.changes === 0) {
    return res.status(404).json({ error: 'Assignment not found or unauthorized' });
  }

  res.json({ message: 'Assignment deleted successfully' });
});

router.post('/:id/submit', authMiddleware, roleMiddleware('student'), upload.single('file'), (req: Request, res: Response) => {
  const { id: assignmentId } = req.params;
  const studentId = req.user!.userId;

  const assignment = db.prepare('SELECT * FROM assignments WHERE id = ?').get(assignmentId);
  if (!assignment) {
    return res.status(404).json({ error: 'Assignment not found' });
  }
  if (!canAccessClass(req.user!, assignment.classId)) {
    return res.status(403).json({ error: 'Not enrolled in this class' });
  }

  const filePath = req.file ? req.file.path : null;
  const fileName = req.file ? req.file.originalname : null;

  const existing = db.prepare('SELECT id, filePath, grade FROM assignment_submissions WHERE assignmentId = ? AND studentId = ?')
    .get(assignmentId, studentId);

  if (existing) {
    if (existing.grade) {
      return res.status(409).json({ error: 'This assignment has already been graded' });
    }
    if (filePath) {
      // Replace the old file; a resubmission without a file keeps the previous one.
      if (existing.filePath) fs.unlink(existing.filePath, () => undefined);
      db.prepare("UPDATE assignment_submissions SET filePath = ?, fileName = ?, submittedAt = datetime('now') WHERE id = ?")
        .run(filePath, fileName, existing.id);
    } else {
      db.prepare("UPDATE assignment_submissions SET submittedAt = datetime('now') WHERE id = ?").run(existing.id);
    }
    res.json({ message: 'Assignment resubmitted successfully', submissionId: existing.id });
  } else {
    const submissionId = generateId();
    db.prepare('INSERT INTO assignment_submissions (id, assignmentId, studentId, filePath, fileName) VALUES (?, ?, ?, ?, ?)')
      .run(submissionId, assignmentId, studentId, filePath, fileName);
    res.status(201).json({ message: 'Assignment submitted successfully', submissionId });
  }
});

router.get('/my/pending', authMiddleware, roleMiddleware('student'), (req: Request, res: Response) => {
  const studentId = req.user!.userId;

  const pending = db.prepare(`
    SELECT a.*, c.name as className,
      s.submittedAt, s.grade,
      CASE WHEN a.dueDate < datetime('now') THEN 1 ELSE 0 END as isOverdue
    FROM assignments a
    JOIN classes c ON a.classId = c.id
    JOIN class_enrollments ce ON c.id = ce.classId
    LEFT JOIN assignment_submissions s ON a.id = s.assignmentId AND s.studentId = ?
    WHERE ce.studentId = ?
      AND (s.id IS NULL OR s.grade IS NULL)
    ORDER BY a.dueDate IS NULL, a.dueDate ASC
  `).all(studentId, studentId);

  res.json({ assignments: pending });
});

// Student: graded work with marks and feedback, newest first.
router.get('/my/graded', authMiddleware, roleMiddleware('student'), (req: Request, res: Response) => {
  const graded = db.prepare(`
    SELECT s.id as submissionId, s.grade, s.feedback, s.submittedAt, s.fileName,
      a.id as assignmentId, a.title, a.points, a.dueDate, c.name as className, c.code as classCode
    FROM assignment_submissions s
    JOIN assignments a ON s.assignmentId = a.id
    JOIN classes c ON a.classId = c.id
    WHERE s.studentId = ? AND s.grade IS NOT NULL
    ORDER BY s.submittedAt DESC
  `).all(req.user!.userId);

  res.json({ submissions: graded });
});

// Download a submitted file: the student who submitted it, or the assignment's lecturer.
router.get('/submissions/:submissionId/download', authMiddleware, (req: Request, res: Response) => {
  const sub = db.prepare(`
    SELECT s.filePath, s.fileName, s.studentId, a.lecturerId
    FROM assignment_submissions s JOIN assignments a ON s.assignmentId = a.id
    WHERE s.id = ?
  `).get(req.params.submissionId);

  if (!sub || !sub.filePath) {
    return res.status(404).json({ error: 'File not found' });
  }
  const { userId } = req.user!;
  if (userId !== sub.studentId && userId !== sub.lecturerId) {
    return res.status(403).json({ error: 'Unauthorized' });
  }
  if (!fs.existsSync(sub.filePath)) {
    return res.status(404).json({ error: 'File is no longer available' });
  }
  res.download(sub.filePath, sub.fileName || 'submission');
});

// Lecturer: see who has submitted an assignment, and grade it.
router.get('/:id/submissions', authMiddleware, roleMiddleware('lecturer'), (req: Request, res: Response) => {
  const { id } = req.params;
  const assignment = db.prepare('SELECT id FROM assignments WHERE id = ? AND lecturerId = ?').get(id, req.user!.userId);
  if (!assignment) {
    return res.status(404).json({ error: 'Assignment not found or unauthorized' });
  }

  const submissions = db.prepare(`
    SELECT s.id, s.studentId, s.submittedAt, s.grade, s.feedback, s.fileName, (s.filePath IS NOT NULL) as hasFile,
      u.name as studentName, u.email as studentEmail
    FROM assignment_submissions s
    JOIN users u ON s.studentId = u.id
    WHERE s.assignmentId = ?
    ORDER BY s.submittedAt DESC
  `).all(id);

  res.json({ submissions });
});

router.put('/submissions/:submissionId/grade', authMiddleware, roleMiddleware('lecturer'), [
  body('grade').trim().notEmpty(),
  body('feedback').optional().isString(),
], (req: Request, res: Response) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }
  const { submissionId } = req.params;
  const owned = db.prepare(`
    SELECT s.id FROM assignment_submissions s
    JOIN assignments a ON s.assignmentId = a.id
    WHERE s.id = ? AND a.lecturerId = ?
  `).get(submissionId, req.user!.userId);
  if (!owned) {
    return res.status(404).json({ error: 'Submission not found or unauthorized' });
  }

  db.prepare('UPDATE assignment_submissions SET grade = ?, feedback = ? WHERE id = ?')
    .run(req.body.grade, req.body.feedback || null, submissionId);
  res.json({ message: 'Submission graded' });
});

export default router;
