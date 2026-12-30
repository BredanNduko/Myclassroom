import db from './models/db';
import { createApp } from './app';
import { ALLOWED_ORIGINS } from './config';

const PORT = Number(process.env.PORT) || 3001;

async function start() {
  try {
    await db.init();
    console.log('Database initialized');
  } catch (error) {
    console.error('Failed to initialize database:', error);
    process.exit(1);
  }

  createApp().listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
    console.log(`Allowed origins: ${ALLOWED_ORIGINS.join(', ')}`);
  });
}

start();
