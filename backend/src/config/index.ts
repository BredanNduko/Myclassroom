import path from 'path';
import fs from 'fs';

export const UPLOAD_DIR = path.resolve(process.env.UPLOAD_DIR || path.join(process.cwd(), 'uploads'));
fs.mkdirSync(UPLOAD_DIR, { recursive: true });

/** Comma-separated list of allowed browser origins, e.g. "http://localhost:5173,https://myclassroom.vercel.app" */
export const ALLOWED_ORIGINS = (process.env.FRONTEND_URL || 'http://localhost:5173,http://localhost:5174')
  .split(',')
  .map((o) => o.trim())
  .filter(Boolean);

export const MAX_UPLOAD_BYTES = 20 * 1024 * 1024; // 20 MB
