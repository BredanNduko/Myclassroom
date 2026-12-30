import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import { randomBytes, randomUUID } from 'crypto';

/** Values that appear in this repo or its history, so anyone could sign a session with them. */
const PUBLISHED = ['change-me', 'myclassroom-secret-key-change-in-production'];

function readSecret(): string {
  const secret = process.env.JWT_SECRET;
  if (secret && !PUBLISHED.includes(secret)) return secret;
  if (process.env.NODE_ENV === 'production') throw new Error('Set JWT_SECRET to a long random value in production.');
  return randomBytes(48).toString('hex'); // development only: a restart signs everyone out
}

const JWT_SECRET = readSecret();
const SALT_ROUNDS = 10;

export const hashPassword = async (password: string): Promise<string> => {
  return await bcrypt.hash(password, SALT_ROUNDS);
};

export const comparePassword = async (password: string, hash: string): Promise<boolean> => {
  return await bcrypt.compare(password, hash);
};

export const generateToken = (userId: string, role: string): string => {
  return jwt.sign({ userId, role }, JWT_SECRET, { algorithm: 'HS256', expiresIn: '7d' });
};

export const verifyToken = (token: string): { userId: string; role: string } | null => {
  try {
    return jwt.verify(token, JWT_SECRET, { algorithms: ['HS256'] }) as { userId: string; role: string };
  } catch {
    return null;
  }
};

export const generateId = (): string => randomUUID();
