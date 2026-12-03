import initSqlJs from 'sql.js';
import path from 'path';
import fs from 'fs';

const dbPath = process.env.DB_PATH || path.join(process.cwd(), 'data', 'myclassroom.db');
const inMemory = dbPath === ':memory:';

let db: any = null;

async function init() {
  const SQL = await initSqlJs();
  
  if (!inMemory) {
    const dataDir = path.dirname(dbPath);
    if (!fs.existsSync(dataDir)) {
      fs.mkdirSync(dataDir, { recursive: true });
    }
  }

  if (!inMemory && fs.existsSync(dbPath)) {
    const fileBuffer = fs.readFileSync(dbPath);
    db = new SQL.Database(fileBuffer);
  } else {
    db = new SQL.Database();
  }

  db.exec('PRAGMA foreign_keys = ON;');
  createTables();
  migrate();
  save();
}

/** Additive schema changes for databases created by older versions. */
function migrate() {
  const columns = (table: string): string[] => {
    const res = db.exec(`PRAGMA table_info(${table})`);
    return res.length ? res[0].values.map((row: any[]) => String(row[1])) : [];
  };
  if (!columns('assignment_submissions').includes('fileName')) {
    db.exec('ALTER TABLE assignment_submissions ADD COLUMN fileName TEXT');
  }
}

function createTables() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      email TEXT UNIQUE NOT NULL,
      password TEXT NOT NULL,
      name TEXT NOT NULL,
      role TEXT NOT NULL CHECK(role IN ('student', 'lecturer')),
      createdAt TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS classes (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      code TEXT NOT NULL,
      lecturerId TEXT NOT NULL,
      schedule TEXT,
      location TEXT,
      semester TEXT DEFAULT 'Current',
      createdAt TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (lecturerId) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS class_enrollments (
      id TEXT PRIMARY KEY,
      classId TEXT NOT NULL,
      studentId TEXT NOT NULL,
      enrolledAt TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (classId) REFERENCES classes(id) ON DELETE CASCADE,
      FOREIGN KEY (studentId) REFERENCES users(id) ON DELETE CASCADE,
      UNIQUE(classId, studentId)
    );

    CREATE TABLE IF NOT EXISTS notes (
      id TEXT PRIMARY KEY,
      classId TEXT NOT NULL,
      lecturerId TEXT NOT NULL,
      title TEXT NOT NULL,
      description TEXT,
      fileName TEXT,
      filePath TEXT,
      fileSize INTEGER,
      mimeType TEXT,
      createdAt TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (classId) REFERENCES classes(id) ON DELETE CASCADE,
      FOREIGN KEY (lecturerId) REFERENCES users(id) ON DELETE SET NULL
    );

    CREATE TABLE IF NOT EXISTS assignments (
      id TEXT PRIMARY KEY,
      classId TEXT NOT NULL,
      lecturerId TEXT NOT NULL,
      title TEXT NOT NULL,
      description TEXT,
      dueDate TEXT,
      points INTEGER DEFAULT 100,
      createdAt TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (classId) REFERENCES classes(id) ON DELETE CASCADE,
      FOREIGN KEY (lecturerId) REFERENCES users(id) ON DELETE SET NULL
    );

    CREATE TABLE IF NOT EXISTS assignment_submissions (
      id TEXT PRIMARY KEY,
      assignmentId TEXT NOT NULL,
      studentId TEXT NOT NULL,
      filePath TEXT,
      submittedAt TEXT DEFAULT (datetime('now')),
      grade TEXT,
      feedback TEXT,
      FOREIGN KEY (assignmentId) REFERENCES assignments(id) ON DELETE CASCADE,
      FOREIGN KEY (studentId) REFERENCES users(id) ON DELETE CASCADE,
      UNIQUE(assignmentId, studentId)
    );

    CREATE TABLE IF NOT EXISTS announcements (
      id TEXT PRIMARY KEY,
      classId TEXT NOT NULL,
      lecturerId TEXT NOT NULL,
      title TEXT NOT NULL,
      content TEXT NOT NULL,
      priority TEXT DEFAULT 'normal' CHECK(priority IN ('low', 'normal', 'high')),
      createdAt TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (classId) REFERENCES classes(id) ON DELETE CASCADE,
      FOREIGN KEY (lecturerId) REFERENCES users(id) ON DELETE SET NULL
    );

    CREATE TABLE IF NOT EXISTS todos (
      id TEXT PRIMARY KEY,
      studentId TEXT NOT NULL,
      text TEXT NOT NULL,
      completed INTEGER DEFAULT 0,
      dueDate TEXT,
      priority TEXT DEFAULT 'medium' CHECK(priority IN ('low', 'medium', 'high')),
      createdAt TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (studentId) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS evaluations (
      id TEXT PRIMARY KEY,
      classId TEXT NOT NULL,
      studentId TEXT NOT NULL,
      rating INTEGER CHECK(rating >= 1 AND rating <= 5),
      feedback TEXT,
      submittedAt TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (classId) REFERENCES classes(id) ON DELETE CASCADE,
      FOREIGN KEY (studentId) REFERENCES users(id) ON DELETE CASCADE,
      UNIQUE(classId, studentId)
    );

    CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
    CREATE INDEX IF NOT EXISTS idx_classes_lecturer ON classes(lecturerId);
    CREATE INDEX IF NOT EXISTS idx_enrollments_student ON class_enrollments(studentId);
    CREATE INDEX IF NOT EXISTS idx_notes_class ON notes(classId);
    CREATE INDEX IF NOT EXISTS idx_assignments_class ON assignments(classId);
    CREATE INDEX IF NOT EXISTS idx_announcements_class ON announcements(classId);
    CREATE INDEX IF NOT EXISTS idx_todos_student ON todos(studentId);
  `);
}

function save() {
  if (inMemory) return;
  const data = db.export();
  fs.writeFileSync(dbPath, Buffer.from(data));
  // sql.js resets connection-level pragmas on export(), so turn FK enforcement back on.
  db.exec('PRAGMA foreign_keys = ON;');
}

function isWrite(sql: string): boolean {
  return !/^\s*(SELECT|WITH|PRAGMA)\b/i.test(sql);
}

// Prepare-like API
function prepare(sql: string) {
  return {
    get: (...params: any[]) => get(sql, params),
    all: (...params: any[]) => exec(sql, params),
    run: (...params: any[]) => run(sql, params),
  };
}

function exec(sql: string, params: any[] = []): any[] {
  try {
    const stmt = db.prepare(sql);
    if (params.length) stmt.bind(params);
    const results: any[] = [];
    while (stmt.step()) {
      results.push(stmt.getAsObject());
    }
    stmt.free();
    if (isWrite(sql)) save();
    return results;
  } catch (err) {
    console.error('SQL error:', err);
    throw err;
  }
}

function get(sql: string, params: any[] = []): any {
  const results = exec(sql, params);
  return results[0] || null;
}

function run(sql: string, params: any[] = []): { changes: number } {
  const stmt = db.prepare(sql);
  try {
    if (params.length) stmt.bind(params);
    stmt.step();
  } finally {
    stmt.free();
  }
  // Read the change count BEFORE save(): db.export() resets it to 0, which used to make
  // every UPDATE/DELETE look like it matched nothing and return 404.
  const changes = db.getRowsModified();
  save();
  return { changes };
}

export default { init, getDB: () => db, prepare, exec, get, run };
