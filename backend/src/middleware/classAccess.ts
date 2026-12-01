import db from '../models/db';

/**
 * A user may read a class's content if they teach it, or are enrolled in it.
 */
export function canAccessClass(user: { userId: string; role: string }, classId: string): boolean {
  if (user.role === 'lecturer') {
    return !!db.prepare('SELECT id FROM classes WHERE id = ? AND lecturerId = ?').get(classId, user.userId);
  }
  return !!db
    .prepare('SELECT id FROM class_enrollments WHERE classId = ? AND studentId = ?')
    .get(classId, user.userId);
}
