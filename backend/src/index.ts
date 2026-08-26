import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import type { Request, Response } from 'express';
import db from './models/db';

const app = express();
const PORT = process.env.PORT || 3001;
const FRONTEND_URL = process.env.FRONTEND_URL || 'http://localhost:5174';

app.use(helmet());
app.use(cors({ origin: FRONTEND_URL, credentials: true }));
app.use(express.json());
app.use('/uploads', express.static('backend/uploads'));

async function start() {
  try {
    await db.init();
    (global as any).db = db;
    console.log('Database initialized');
  } catch (error) {
    console.error('Failed to initialize database:', error);
    process.exit(1);
  }

  const authRoute = await import('./routes/auth');
  const studentsRoute = await import('./routes/students');
  const lecturersRoute = await import('./routes/lecturers');
  const classesRoute = await import('./routes/classes');
  const notesRoute = await import('./routes/notes');
  const assignmentsRoute = await import('./routes/assignments');
  const announcementsRoute = await import('./routes/announcements');
  const todosRoute = await import('./routes/todos');
  const evaluationsRoute = await import('./routes/evaluations');
  const filesRoute = await import('./routes/files');

  app.use('/api/auth', authRoute.default);
  app.use('/api/students', studentsRoute.default);
  app.use('/api/lecturers', lecturersRoute.default);
  app.use('/api/classes', classesRoute.default);
  app.use('/api/notes', notesRoute.default);
  app.use('/api/assignments', assignmentsRoute.default);
  app.use('/api/announcements', announcementsRoute.default);
  app.use('/api/todos', todosRoute.default);
  app.use('/api/evaluations', evaluationsRoute.default);
  app.use('/api/files', filesRoute.default);

  app.get('/api/health', (req: Request, res: Response) => {
    res.json({ status: 'ok', timestamp: new Date().toISOString() });
  });

  app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
  });
}

start();
