/**
 * End-to-end API tests. Run with `npm test`.
 * Uses an in-memory database and a temp upload folder, so nothing on disk is touched.
 */
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import os from 'os';
import path from 'path';
import type { Server } from 'http';
import type { AddressInfo } from 'net';

process.env.DB_PATH = ':memory:';
process.env.UPLOAD_DIR = path.join(os.tmpdir(), `myclassroom-test-${process.pid}`);
process.env.FRONTEND_URL = 'http://localhost:5173';

let server: Server;
let base = '';

async function call(method: string, url: string, token?: string, body?: unknown) {
  const res = await fetch(base + url, {
    method,
    headers: {
      ...(body !== undefined && !(body instanceof FormData) ? { 'content-type': 'application/json' } : {}),
      ...(token ? { authorization: `Bearer ${token}` } : {}),
    },
    body: body === undefined ? undefined : body instanceof FormData ? body : JSON.stringify(body),
  });
  const text = await res.text();
  let json: any = text;
  try { json = JSON.parse(text); } catch { /* binary download */ }
  return { status: res.status, body: json, headers: res.headers };
}

async function register(name: string, role: 'student' | 'lecturer') {
  const r = await call('POST', '/api/auth/register', undefined, {
    email: `${name.toLowerCase()}@test.dev`, password: 'secret123', name, role,
  });
  assert.equal(r.status, 201, JSON.stringify(r.body));
  return r.body.token as string;
}

let lecturer = '', student = '', outsider = '', classId = '';

before(async () => {
  const { default: db } = await import('../src/models/db');
  const { createApp } = await import('../src/app');
  await db.init();
  server = createApp().listen(0);
  base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;

  lecturer = await register('Lecturer', 'lecturer');
  student = await register('Student', 'student');
  outsider = await register('Outsider', 'student');
});

after(() => server?.close());

test('health endpoint', async () => {
  const r = await call('GET', '/api/health');
  assert.equal(r.status, 200);
  assert.equal(r.body.status, 'ok');
});

test('CORS allows the default Vite dev origin', async () => {
  const res = await fetch(base + '/api/health', { headers: { Origin: 'http://localhost:5173' } });
  assert.equal(res.headers.get('access-control-allow-origin'), 'http://localhost:5173');
});

test('duplicate registration is rejected and login works', async () => {
  const dup = await call('POST', '/api/auth/register', undefined, {
    email: 'student@test.dev', password: 'secret123', name: 'Again', role: 'student',
  });
  assert.equal(dup.status, 400);
  const login = await call('POST', '/api/auth/login', undefined, { email: 'student@test.dev', password: 'secret123' });
  assert.equal(login.status, 200);
  assert.equal(login.body.user.role, 'student');
  const bad = await call('POST', '/api/auth/login', undefined, { email: 'student@test.dev', password: 'nope-nope' });
  assert.equal(bad.status, 401);
  const wrongRole = await call('POST', '/api/auth/login', undefined, { email: 'student@test.dev', password: 'secret123', role: 'lecturer' });
  assert.equal(wrongRole.status, 401);
  assert.match(wrongRole.body.error, /registered as a student/);
});

test('lecturer creates and edits a class; student enrolls', async () => {
  const c = await call('POST', '/api/lecturers', lecturer, { name: 'Algorithms', code: 'CS201', schedule: 'Mon 9am' });
  assert.equal(c.status, 201);
  classId = c.body.class.id;

  const upd = await call('PUT', `/api/lecturers/${classId}`, lecturer, { location: 'Room 4' });
  assert.equal(upd.status, 200);
  const mine = await call('GET', '/api/lecturers', lecturer);
  assert.equal(mine.body.classes[0].location, 'Room 4');
  assert.equal(mine.body.classes[0].schedule, 'Mon 9am', 'partial update must keep other fields');

  assert.equal((await call('POST', '/api/lecturers', student, { name: 'x', code: 'y' })).status, 403);

  const avail = await call('GET', '/api/classes/available', student);
  assert.equal(avail.body.classes.length, 1);
  assert.equal((await call('POST', '/api/students', student, { classId })).status, 201);
  assert.equal((await call('POST', '/api/students', student, { classId })).status, 400);
  assert.equal((await call('GET', '/api/classes/my', student)).body.classes.length, 1);
});

test('announcements keep their content and priority, and are only visible to the class', async () => {
  const created = await call('POST', '/api/announcements', lecturer, {
    classId, title: 'Exam moved', content: 'The exam is now on Friday.', priority: 'high',
  });
  assert.equal(created.status, 201);

  const list = await call('GET', `/api/announcements/class/${classId}`, student);
  assert.equal(list.status, 200);
  assert.equal(list.body.announcements[0].content, 'The exam is now on Friday.');
  assert.equal(list.body.announcements[0].priority, 'high');

  assert.equal((await call('GET', `/api/announcements/class/${classId}`)).status, 401);
  assert.equal((await call('GET', `/api/announcements/class/${classId}`, outsider)).status, 403);

  const del = await call('DELETE', `/api/announcements/${created.body.announcementId}`, lecturer);
  assert.equal(del.status, 200, 'delete must report success (regression: changes count was always 0)');
});

test('notes: upload, download with auth, students cannot delete', async () => {
  const form = new FormData();
  form.append('classId', classId);
  form.append('title', 'Week 1');
  form.append('file', new Blob(['hello notes'], { type: 'text/plain' }), 'week1.txt');
  const up = await call('POST', '/api/notes', lecturer, form);
  assert.equal(up.status, 201, JSON.stringify(up.body));
  const noteId = up.body.noteId;

  const list = await call('GET', `/api/notes/class/${classId}`, student);
  assert.equal(list.body.notes[0].hasFile, 1);
  assert.equal(list.body.notes[0].filePath, undefined, 'server file paths must not leak to clients');

  const dl = await call('GET', `/api/notes/${noteId}/download`, student);
  assert.equal(dl.status, 200);
  assert.equal(dl.body, 'hello notes');
  assert.equal((await call('GET', `/api/notes/${noteId}/download`, outsider)).status, 403);

  assert.equal((await call('DELETE', `/api/notes/${noteId}`, student)).status, 403);
  assert.equal((await call('DELETE', `/api/notes/${noteId}`, lecturer)).status, 200);
});

test('submission files: upload, download by owner/lecturer only, resubmit without file keeps it', async () => {
  const a = await call('POST', '/api/assignments', lecturer, { classId, title: 'Essay', points: 20 });
  const id = a.body.assignmentId;

  const form = new FormData();
  form.append('file', new Blob(['my essay'], { type: 'text/plain' }), 'essay.txt');
  const sub = await call('POST', `/api/assignments/${id}/submit`, student, form);
  assert.equal(sub.status, 201);
  const subId = sub.body.submissionId;

  const subs = await call('GET', `/api/assignments/${id}/submissions`, lecturer);
  assert.equal(subs.body.submissions[0].fileName, 'essay.txt');

  const byLecturer = await call('GET', `/api/assignments/submissions/${subId}/download`, lecturer);
  assert.equal(byLecturer.status, 200);
  assert.equal(byLecturer.body, 'my essay');
  assert.match(byLecturer.headers.get('content-disposition') ?? '', /essay\.txt/);
  assert.equal((await call('GET', `/api/assignments/submissions/${subId}/download`, student)).status, 200);
  assert.equal((await call('GET', `/api/assignments/submissions/${subId}/download`, outsider)).status, 403);

  assert.equal((await call('POST', `/api/assignments/${id}/submit`, student, new FormData())).status, 200);
  assert.equal((await call('GET', `/api/assignments/submissions/${subId}/download`, student)).body, 'my essay');

  await call('PUT', `/api/assignments/submissions/${subId}/grade`, lecturer, { grade: '18/20', feedback: 'Strong' });
  const graded = await call('GET', '/api/assignments/my/graded', student);
  const essay = graded.body.submissions.find((g: any) => g.assignmentId === id);
  assert.equal(essay.grade, '18/20');
  assert.equal(essay.feedback, 'Strong');
  assert.equal(essay.className, 'Algorithms');
  assert.equal((await call('POST', `/api/assignments/${id}/submit`, student, new FormData())).status, 409, 'cannot resubmit graded work');
});

test('class roster lists enrolled students for the owning lecturer only', async () => {
  const r = await call('GET', `/api/lecturers/${classId}/students`, lecturer);
  assert.equal(r.status, 200);
  assert.equal(r.body.students.length, 1);
  assert.equal(r.body.students[0].email, 'student@test.dev');
  assert.ok(r.body.students[0].submissions >= 1);
  assert.equal((await call('GET', `/api/lecturers/${classId}/students`, student)).status, 403);
});

test('profile and password updates', async () => {
  const renamed = await call('PUT', '/api/auth/me', outsider, { name: 'Outsider Renamed' });
  assert.equal(renamed.status, 200);
  assert.equal(renamed.body.user.name, 'Outsider Renamed');
  assert.equal((await call('PUT', '/api/auth/me', outsider, { name: '  ' })).status, 400);

  assert.equal((await call('PUT', '/api/auth/password', outsider, { currentPassword: 'wrong', newPassword: 'newpass1' })).status, 400);
  assert.equal((await call('PUT', '/api/auth/password', outsider, { currentPassword: 'secret123', newPassword: '123' })).status, 400);
  assert.equal((await call('PUT', '/api/auth/password', outsider, { currentPassword: 'secret123', newPassword: 'newpass1' })).status, 200);
  assert.equal((await call('POST', '/api/auth/login', undefined, { email: 'outsider@test.dev', password: 'newpass1' })).status, 200);
  assert.equal((await call('PUT', '/api/auth/me', undefined, { name: 'x' })).status, 401);
});

test('assignments: create, submit, grade', async () => {
  const a = await call('POST', '/api/assignments', lecturer, { classId, title: 'HW 1', dueDate: '2030-01-01', points: 50 });
  assert.equal(a.status, 201);
  const id = a.body.assignmentId;

  const pending = await call('GET', '/api/assignments/my/pending', student);
  assert.equal(pending.body.assignments.length, 1);
  assert.equal(pending.body.assignments[0].submittedAt, null);

  assert.equal((await call('POST', `/api/assignments/${id}/submit`, student, new FormData())).status, 201);
  assert.equal((await call('POST', `/api/assignments/${id}/submit`, student, new FormData())).status, 200);
  assert.equal((await call('POST', `/api/assignments/${id}/submit`, outsider, new FormData())).status, 403);

  const subs = await call('GET', `/api/assignments/${id}/submissions`, lecturer);
  assert.equal(subs.body.submissions.length, 1);
  const g = await call('PUT', `/api/assignments/submissions/${subs.body.submissions[0].id}/grade`, lecturer, { grade: '45/50', feedback: 'Nice' });
  assert.equal(g.status, 200);

  const after = await call('GET', '/api/assignments/my/pending', student);
  assert.equal(after.body.assignments.length, 0, 'graded work drops off the pending list');
});

test('evaluations: enrolled students rate, lecturer sees them anonymously', async () => {
  assert.equal((await call('POST', `/api/evaluations/class/${classId}`, student, { rating: 4 })).status, 201);
  assert.equal((await call('POST', `/api/evaluations/class/${classId}`, student, { rating: 5, feedback: 'Great' })).status, 200);
  assert.equal((await call('POST', `/api/evaluations/class/${classId}`, outsider, { rating: 1 })).status, 403);

  const mine = await call('GET', `/api/evaluations/class/${classId}`, student);
  assert.equal(mine.body.evaluations[0].rating, 5);

  const all = await call('GET', `/api/evaluations/class/${classId}`, lecturer);
  assert.equal(all.body.evaluations.length, 1);
  assert.equal(all.body.evaluations[0].studentId, undefined);
});

test('todos: create, complete, delete', async () => {
  const t = await call('POST', '/api/todos', student, { text: 'Read chapter 3', priority: 'high' });
  assert.equal(t.status, 201);
  assert.equal((await call('PUT', `/api/todos/${t.body.todoId}/complete`, student)).status, 200);
  assert.equal((await call('PUT', `/api/todos/${t.body.todoId}/complete`, outsider)).status, 404);
  assert.equal((await call('GET', '/api/todos', student)).body.todos[0].completed, 1);
  assert.equal((await call('DELETE', `/api/todos/${t.body.todoId}`, student)).status, 200);
});

test('dropping and deleting report success (regression)', async () => {
  assert.equal((await call('DELETE', `/api/students/${classId}`, student)).status, 200);
  assert.equal((await call('DELETE', `/api/students/${classId}`, student)).status, 404);
  assert.equal((await call('DELETE', `/api/lecturers/${classId}`, lecturer)).status, 200);
});

test('repeated wrong passwords are slowed down', async () => {
  let last = 0;
  for (let i = 0; i < 12; i++) {
    last = (await call('POST', '/api/auth/login', undefined, { email: 'nobody@test.com', password: 'wrong' })).status;
  }
  assert.equal(last, 429);
});
