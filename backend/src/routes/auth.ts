import express from 'express';
import { rateLimit } from 'express-rate-limit';
import { body, validationResult } from 'express-validator';
import type { Request, Response } from 'express';
import db from '../models/db';
import { authMiddleware } from '../middleware/auth';
import { generateId, hashPassword, comparePassword, generateToken, verifyToken } from '../utils/auth';

const router = express.Router();

/** Slows down password guessing. Successful requests don't count. */
const attemptLimit = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  skipSuccessfulRequests: true,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many attempts. Wait 15 minutes and try again.' },
});

router.post('/register', attemptLimit, [
  body('email').isEmail().normalizeEmail(),
  body('password').isLength({ min: 6 }),
  body('name').trim().notEmpty(),
  body('role').isIn(['student', 'lecturer']),
], async (req: Request, res: Response) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }
    const { email, password, name, role } = req.body;

    const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(email);
    if (existing) {
      return res.status(400).json({ error: 'Email already registered' });
    }

    const hashedPassword = await hashPassword(password);
    const id = generateId();

    db.prepare(`
      INSERT INTO users (id, email, password, name, role)
      VALUES (?, ?, ?, ?, ?)
    `).run(id, email, hashedPassword, name, role);

    const token = generateToken(id, role);
    res.status(201).json({ user: { id, email, name, role }, token });
  } catch (error) {
    console.error('Registration error:', error);
    res.status(500).json({ error: 'Registration failed' });
  }
});

router.post('/login', attemptLimit, [
  body('email').isEmail().normalizeEmail(),
  body('password').notEmpty(),
  body('role').optional().isIn(['student', 'lecturer']),
], async (req: Request, res: Response) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }
    const { email, password, role } = req.body;

    const user = db.prepare('SELECT * FROM users WHERE email = ?').get(email) as any;

    if (!user || !(await comparePassword(password, user.password))) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }
    // Only reveal the role mismatch once the password is verified.
    if (role && role !== user.role) {
      return res.status(401).json({ error: `This account is registered as a ${user.role}. Switch to "${user.role === 'student' ? 'Student' : 'Lecturer'}" and try again.` });
    }

    const token = generateToken(user.id, user.role);
    res.json({ user: { id: user.id, email: user.email, name: user.name, role: user.role }, token });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ error: 'Login failed' });
  }
});

router.get('/me', (req: Request, res: Response) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Unauthorized' });
  }

  const token = authHeader.substring(7);
  const decoded = verifyToken(token);
  if (!decoded) {
    return res.status(401).json({ error: 'Invalid token' });
  }

  const user = db.prepare('SELECT id, email, name, role FROM users WHERE id = ?').get(decoded.userId);
  if (!user) {
    return res.status(404).json({ error: 'User not found' });
  }

  res.json({ user });
});

// Update your own profile (display name).
router.put('/me', authMiddleware, [
  body('name').trim().isLength({ min: 1, max: 100 }).withMessage('Name is required'),
], (req: Request, res: Response) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }
  db.prepare('UPDATE users SET name = ? WHERE id = ?').run(req.body.name, req.user!.userId);
  const user = db.prepare('SELECT id, email, name, role FROM users WHERE id = ?').get(req.user!.userId);
  res.json({ user });
});

// Change password: requires the current one.
router.put('/password', authMiddleware, attemptLimit, [
  body('currentPassword').notEmpty(),
  body('newPassword').isLength({ min: 6 }).withMessage('New password must be at least 6 characters'),
], async (req: Request, res: Response) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }
  const user = db.prepare('SELECT id, password FROM users WHERE id = ?').get(req.user!.userId) as any;
  if (!user || !(await comparePassword(req.body.currentPassword, user.password))) {
    return res.status(400).json({ error: 'Current password is incorrect' });
  }
  const hashed = await hashPassword(req.body.newPassword);
  db.prepare('UPDATE users SET password = ? WHERE id = ?').run(hashed, user.id);
  res.json({ message: 'Password updated' });
});

export default router;
