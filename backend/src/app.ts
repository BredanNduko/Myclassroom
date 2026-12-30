import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import type { NextFunction, Request, Response } from 'express';
import { ALLOWED_ORIGINS } from './config';
import authRoute from './routes/auth';
import studentsRoute from './routes/students';
import lecturersRoute from './routes/lecturers';
import classesRoute from './routes/classes';
import notesRoute from './routes/notes';
import assignmentsRoute from './routes/assignments';
import announcementsRoute from './routes/announcements';
import todosRoute from './routes/todos';
import evaluationsRoute from './routes/evaluations';
import filesRoute from './routes/files';

/** Builds the Express app. The database must already be initialised (see db.init()). */
export function createApp() {
  const app = express();

  // Hosts such as Render put a proxy in front, so read the visitor's address from its header.
  app.set('trust proxy', 1);

  app.use(helmet());
  app.use(
    cors({
      origin: (origin, cb) => {
        // Allow same-origin / curl requests (no Origin header) and any configured origin.
        if (!origin || ALLOWED_ORIGINS.includes('*') || ALLOWED_ORIGINS.includes(origin)) return cb(null, true);
        cb(null, false);
      },
      credentials: true,
    }),
  );
  app.use(express.json());

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ status: 'ok', timestamp: new Date().toISOString() });
  });

  app.use('/api/auth', authRoute);
  app.use('/api/students', studentsRoute);
  app.use('/api/lecturers', lecturersRoute);
  app.use('/api/classes', classesRoute);
  app.use('/api/notes', notesRoute);
  app.use('/api/assignments', assignmentsRoute);
  app.use('/api/announcements', announcementsRoute);
  app.use('/api/todos', todosRoute);
  app.use('/api/evaluations', evaluationsRoute);
  app.use('/api/files', filesRoute);

  app.use('/api', (_req: Request, res: Response) => {
    res.status(404).json({ error: 'Not found' });
  });

  // Last-resort error handler so a thrown error returns JSON instead of an HTML stack trace.
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  app.use((err: Error & { code?: string }, _req: Request, res: Response, _next: NextFunction) => {
    if (err.code === 'LIMIT_FILE_SIZE') {
      return res.status(413).json({ error: 'File is too large (max 20 MB)' });
    }
    console.error(err);
    res.status(500).json({ error: 'Internal server error' });
  });

  return app;
}
