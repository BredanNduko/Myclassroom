import multer from 'multer';
import { MAX_UPLOAD_BYTES, UPLOAD_DIR } from '../config';

export const upload = multer({ dest: UPLOAD_DIR, limits: { fileSize: MAX_UPLOAD_BYTES } });
