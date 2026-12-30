// A small copy of the API that runs in the browser and keeps its data in
// localStorage. Only the demo build loads it. The rules match backend/src/routes.
import { AxiosError, type AxiosResponse, type InternalAxiosRequestConfig } from 'axios';
import { DEMO_KEY } from './storage';

type Role = 'student' | 'lecturer';
interface StoredFile { name: string; size: number; type: string; data: string }
interface User { id: string; name: string; email: string; role: Role }
interface Class { id: string; lecturerId: string; name: string; code: string; schedule?: string; location?: string; semester?: string; createdAt: string }
interface Enrollment { classId: string; studentId: string; enrolledAt: string }
interface Note { id: string; classId: string; title: string; description: string; file?: StoredFile; createdAt: string }
interface Announcement { id: string; classId: string; title: string; content: string; priority: string; createdAt: string }
interface Assignment { id: string; classId: string; title: string; description: string; dueDate: string | null; points: number; createdAt: string }
interface Submission { id: string; assignmentId: string; studentId: string; file?: StoredFile; submittedAt: string; grade: string | null; feedback: string | null }
interface Todo { id: string; studentId: string; text: string; completed: number; dueDate: string | null; priority: string; createdAt: string }
interface Evaluation { id: string; classId: string; studentId: string; rating: number; feedback: string; submittedAt: string }
interface Db {
  users: User[]; classes: Class[]; enrollments: Enrollment[]; notes: Note[]; announcements: Announcement[];
  assignments: Assignment[]; submissions: Submission[]; todos: Todo[]; evaluations: Evaluation[];
}

class ApiError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

const MAX_FILE = 1024 * 1024;
const newId = () => crypto.randomUUID();
const day = (offset: number) => new Date(Date.now() + offset * 86_400_000).toISOString();
const textFile = (name: string, text: string): StoredFile => ({ name, size: text.length, type: 'text/plain', data: `data:text/plain;base64,${btoa(text)}` });

function createDb(): Db {
  const classes: Class[] = [
    { id: 'c1', lecturerId: 'l1', name: 'Data Structures', code: 'CS201', schedule: 'Mon and Wed, 10:00', location: 'Lab 2', semester: 'Semester 1', createdAt: day(-40) },
    { id: 'c2', lecturerId: 'l1', name: 'Web Development', code: 'CS215', schedule: 'Tue, 14:00', location: 'Room 14', semester: 'Semester 1', createdAt: day(-38) },
    { id: 'c3', lecturerId: 'l2', name: 'Business Statistics', code: 'BS110', schedule: 'Fri, 08:00', location: 'Hall B', semester: 'Semester 1', createdAt: day(-36) },
  ];
  return {
    users: [
      { id: 's1', name: 'Demo Student', email: 'student@demo.myclassroom', role: 'student' },
      { id: 'l1', name: 'Demo Lecturer', email: 'lecturer@demo.myclassroom', role: 'lecturer' },
      { id: 'l2', name: 'Sample Lecturer', email: 'lecturer2@demo.myclassroom', role: 'lecturer' },
      { id: 's2', name: 'Sample Student', email: 'student2@demo.myclassroom', role: 'student' },
    ],
    classes,
    enrollments: [
      { classId: 'c1', studentId: 's1', enrolledAt: day(-30) },
      { classId: 'c2', studentId: 's1', enrolledAt: day(-29) },
      { classId: 'c1', studentId: 's2', enrolledAt: day(-28) },
    ],
    notes: [
      { id: 'n1', classId: 'c1', title: 'Week 3: Stacks and queues', description: 'What each one is for, with a worked example.', file: textFile('week-3-stacks-and-queues.txt', 'Stack: last in, first out.\nQueue: first in, first out.\n'), createdAt: day(-6) },
      { id: 'n2', classId: 'c2', title: 'Week 2: Forms that explain themselves', description: 'Labels, errors and why placeholders are not labels.', createdAt: day(-9) },
    ],
    announcements: [
      { id: 'a1', classId: 'c1', title: 'Exam moved to Friday', content: 'Same room, same time. Bring your student card.', priority: 'high', createdAt: day(-1) },
      { id: 'a2', classId: 'c2', title: 'Group list is up', content: 'Check your group before Tuesday and tell me if something is wrong.', priority: 'normal', createdAt: day(-4) },
    ],
    assignments: [
      { id: 'w1', classId: 'c1', title: 'Linked list in the language you like', description: 'Insert, delete and reverse. Add a short note on the cost of each.', dueDate: day(4), points: 20, createdAt: day(-5) },
      { id: 'w2', classId: 'c2', title: 'Build a sign-up form', description: 'It should work with the keyboard alone.', dueDate: day(9), points: 30, createdAt: day(-3) },
      { id: 'w3', classId: 'c1', title: 'Essay: arrays or lists?', description: 'One page.', dueDate: day(-10), points: 20, createdAt: day(-20) },
    ],
    submissions: [
      { id: 'b1', assignmentId: 'w3', studentId: 's1', file: textFile('arrays-or-lists.txt', 'Arrays when I know the size. Lists when I do not.\n'), submittedAt: day(-12), grade: '18', feedback: 'Strong argument. Cite more sources.' },
      { id: 'b2', assignmentId: 'w1', studentId: 's2', submittedAt: day(-1), grade: null, feedback: null },
    ],
    todos: [
      { id: 't1', studentId: 's1', text: 'Read chapter 4 before Monday', completed: 0, dueDate: day(2), priority: 'high', createdAt: day(-2) },
      { id: 't2', studentId: 's1', text: 'Return the library book', completed: 1, dueDate: null, priority: 'low', createdAt: day(-5) },
    ],
    evaluations: [{ id: 'e1', classId: 'c1', studentId: 's2', rating: 4, feedback: 'The worked examples help a lot.', submittedAt: day(-3) }],
  };
}

function load(): Db {
  try {
    const saved = localStorage.getItem(DEMO_KEY);
    if (saved) return JSON.parse(saved) as Db;
  } catch {
    // Fall through and start with fresh data.
  }
  return createDb();
}

/* eslint-disable @typescript-eslint/no-explicit-any -- request bodies are checked by the forms */
function handle(db: Db, method: string, path: string, body: any, token: string | undefined): unknown {
  const parts = path.split('/').filter(Boolean);
  const [area, a, b, c] = parts;
  const user = db.users.find((u) => u.id === token);

  if (area === 'auth' && a === 'login') {
    const found = db.users.find((u) => u.email === String(body.email).trim().toLowerCase());
    if (!found) throw new ApiError(401, 'The demo has no account with that email. Sign up, or pick a role below.');
    return { user: found, token: found.id };
  }
  if (area === 'auth' && a === 'register') {
    const email = String(body.email).trim().toLowerCase();
    if (db.users.some((u) => u.email === email)) throw new ApiError(400, 'Email already registered');
    const created: User = { id: newId(), name: body.name, email, role: body.role }; // the password isn't kept
    db.users.push(created);
    return { user: created, token: created.id };
  }
  if (!user) throw new ApiError(401, 'Unauthorized');

  const need = <T>(item: T | undefined | false | null, message = 'Not found'): T => {
    if (!item) throw new ApiError(404, message);
    return item;
  };
  const name = (id: string) => db.users.find((u) => u.id === id)?.name ?? '';
  const find = (id: string) => need(db.classes.find((x) => x.id === id), 'Class not found');
  const enrolled = (classId: string) => db.enrollments.some((e) => e.classId === classId && e.studentId === user.id);
  const member = (classId: string) => {
    const allowed = user.role === 'lecturer' ? find(classId).lecturerId === user.id : enrolled(classId);
    if (!allowed) throw new ApiError(403, 'You do not have access to this class');
    return find(classId);
  };
  const teaches = (classId: string) => {
    if (user.role !== 'lecturer') throw new ApiError(403, 'Insufficient permissions');
    return member(classId);
  };
  const classCard = (x: Class) => ({ ...x, lecturerName: name(x.lecturerId) });
  const removeClass = (id: string) => {
    const work = db.assignments.filter((w) => w.classId === id).map((w) => w.id);
    db.submissions = db.submissions.filter((s) => !work.includes(s.assignmentId));
    db.classes = db.classes.filter((x) => x.id !== id);
    db.enrollments = db.enrollments.filter((x) => x.classId !== id);
    db.notes = db.notes.filter((x) => x.classId !== id);
    db.announcements = db.announcements.filter((x) => x.classId !== id);
    db.assignments = db.assignments.filter((x) => x.classId !== id);
    db.evaluations = db.evaluations.filter((x) => x.classId !== id);
  };
  const base = { id: newId(), createdAt: day(0) };

  switch (area) {
    case 'auth':
      if (a === 'password') throw new ApiError(400, 'The demo has no passwords to change.');
      if (method === 'PUT') user.name = body.name;
      return { user };

    case 'classes': {
      const mine = a === 'my';
      return { classes: db.classes.filter((x) => enrolled(x.id) === mine).sort((x, y) => x.name.localeCompare(y.name)).map(classCard) };
    }

    case 'students':
      if (method === 'POST') db.enrollments.push({ classId: find(body.classId).id, studentId: user.id, enrolledAt: day(0) });
      else db.enrollments = db.enrollments.filter((e) => !(e.classId === a && e.studentId === user.id));
      return {};

    case 'lecturers':
      if (b === 'students') {
        const work = db.assignments.filter((w) => w.classId === teaches(a).id).map((w) => w.id);
        const students = db.enrollments.filter((e) => e.classId === a).map((e) => {
          const student = need(db.users.find((u) => u.id === e.studentId));
          return { ...student, enrolledAt: e.enrolledAt, submissions: db.submissions.filter((s) => s.studentId === student.id && work.includes(s.assignmentId)).length };
        });
        return { students: students.sort((x, y) => x.name.localeCompare(y.name)), assignmentCount: work.length };
      }
      if (method === 'GET') return { classes: db.classes.filter((x) => x.lecturerId === user.id).reverse() };
      if (method === 'POST') db.classes.push({ ...base, ...body, lecturerId: user.id });
      if (method === 'PUT') Object.assign(teaches(a), body);
      if (method === 'DELETE') removeClass(teaches(a).id);
      return {};

    case 'notes':
      if (a === 'class') {
        return { notes: db.notes.filter((n) => n.classId === member(b).id).reverse().map(({ file, ...n }) => ({ ...n, fileName: file?.name, fileSize: file?.size, hasFile: file ? 1 : 0, lecturerName: name(find(n.classId).lecturerId) })) };
      }
      if (method === 'POST') {
        teaches(body.classId);
        db.notes.push({ ...base, classId: body.classId, title: body.title, description: body.description ?? '', file: body.file });
        return {};
      }
      {
        const note = need(db.notes.find((n) => n.id === a));
        if (b === 'download') {
          member(note.classId);
          return need(note.file, 'File not found');
        }
        teaches(note.classId);
        db.notes = db.notes.filter((n) => n !== note);
        return {};
      }

    case 'announcements':
      if (a === 'class') return { announcements: db.announcements.filter((x) => x.classId === member(b).id).reverse().map((x) => ({ ...x, lecturerName: name(find(x.classId).lecturerId) })) };
      if (method === 'POST') {
        teaches(body.classId);
        if (!body.content?.trim()) throw new ApiError(400, 'Announcement content is required');
        db.announcements.push({ ...base, priority: 'normal', ...body });
      } else {
        teaches(need(db.announcements.find((x) => x.id === a)).classId);
        db.announcements = db.announcements.filter((x) => x.id !== a);
      }
      return {};

    case 'assignments': {
      const describe = (s: Submission) => {
        const work = need(db.assignments.find((w) => w.id === s.assignmentId));
        return { work, course: find(work.classId) };
      };
      const mine = (assignmentId: string) => db.submissions.find((s) => s.assignmentId === assignmentId && s.studentId === user.id);
      const byDue = (x: Assignment, y: Assignment) => (x.dueDate ?? '9').localeCompare(y.dueDate ?? '9');

      if (a === 'class') {
        return { assignments: db.assignments.filter((w) => w.classId === member(b).id).sort(byDue).map((w) => ({ ...w, submissionCount: db.submissions.filter((s) => s.assignmentId === w.id).length })) };
      }
      if (a === 'my' && b === 'pending') {
        return {
          assignments: db.assignments.filter((w) => enrolled(w.classId) && !mine(w.id)?.grade).sort(byDue).map((w) => ({
            ...w, className: find(w.classId).name, submittedAt: mine(w.id)?.submittedAt, isOverdue: w.dueDate && w.dueDate < day(0) ? 1 : 0,
          })),
        };
      }
      if (a === 'my') {
        return {
          submissions: db.submissions.filter((s) => s.studentId === user.id && s.grade).map((s) => {
            const { work, course } = describe(s);
            return { submissionId: s.id, assignmentId: work.id, title: work.title, points: work.points, dueDate: work.dueDate, grade: s.grade, feedback: s.feedback, submittedAt: s.submittedAt, fileName: s.file?.name, className: course.name, classCode: course.code };
          }).reverse(),
        };
      }
      if (a === 'submissions') {
        const submission = need(db.submissions.find((s) => s.id === b));
        const { course } = describe(submission);
        if (c === 'download') {
          if (submission.studentId !== user.id) teaches(course.id);
          return need(submission.file, 'File not found');
        }
        teaches(course.id);
        Object.assign(submission, { grade: body.grade, feedback: body.feedback || null });
        return {};
      }
      if (method === 'POST' && !a) {
        teaches(body.classId);
        db.assignments.push({ ...base, classId: body.classId, title: body.title, description: body.description ?? '', dueDate: body.dueDate ?? null, points: Number(body.points) || 100 });
        return {};
      }
      const work = need(db.assignments.find((w) => w.id === a), 'Assignment not found');
      if (b === 'submissions') {
        teaches(work.classId);
        return {
          submissions: db.submissions.filter((s) => s.assignmentId === work.id).map(({ file, ...s }) => {
            const student = need(db.users.find((u) => u.id === s.studentId));
            return { ...s, studentName: student.name, studentEmail: student.email, hasFile: file ? 1 : 0, fileName: file?.name };
          }),
        };
      }
      if (b === 'submit') {
        member(work.classId);
        const previous = mine(work.id);
        if (previous?.grade) throw new ApiError(409, 'This assignment has already been graded');
        if (previous) Object.assign(previous, { submittedAt: day(0), file: body.file ?? previous.file });
        else db.submissions.push({ id: base.id, assignmentId: work.id, studentId: user.id, file: body.file, submittedAt: day(0), grade: null, feedback: null });
        return {};
      }
      teaches(work.classId);
      db.assignments = db.assignments.filter((w) => w !== work);
      db.submissions = db.submissions.filter((s) => s.assignmentId !== work.id);
      return {};
    }

    case 'todos':
      if (method === 'GET') return { todos: db.todos.filter((t) => t.studentId === user.id).sort((x, y) => (x.dueDate ?? '').localeCompare(y.dueDate ?? '')) };
      if (method === 'POST') db.todos.push({ ...base, studentId: user.id, text: body.text, completed: 0, dueDate: body.dueDate ?? null, priority: body.priority ?? 'medium' });
      if (method === 'PUT') need(db.todos.find((t) => t.id === a)).completed = 1;
      if (method === 'DELETE') db.todos = db.todos.filter((t) => t.id !== a);
      return {};

    case 'evaluations': {
      member(b);
      const own = db.evaluations.find((e) => e.classId === b && e.studentId === user.id);
      if (method === 'GET') {
        // Lecturers see ratings without names.
        const list = user.role === 'student' ? (own ? [own] : []) : db.evaluations.filter((e) => e.classId === b);
        return { evaluations: list.map((e) => ({ ...e, studentId: undefined })).reverse() };
      }
      const values = { rating: body.rating, feedback: body.feedback ?? '', submittedAt: day(0) };
      if (own) Object.assign(own, values);
      else db.evaluations.push({ id: base.id, classId: b, studentId: user.id, ...values });
      return {};
    }
  }
  throw new ApiError(404, 'Not found');
}

/** Turns a form with a file into plain values that can be saved. */
async function readBody(data: unknown): Promise<unknown> {
  if (typeof data === 'string') return JSON.parse(data);
  if (!(data instanceof FormData)) return data;
  const values: Record<string, unknown> = {};
  for (const [key, value] of data) {
    if (!(value instanceof File)) {
      values[key] = value;
      continue;
    }
    if (value.size > MAX_FILE) throw new ApiError(413, 'The demo keeps files in your browser, so they can be 1 MB at most.');
    const reader = new FileReader();
    const dataUrl = await new Promise<string>((resolve, reject) => {
      reader.onload = () => resolve(reader.result as string);
      reader.onerror = () => reject(reader.error);
      reader.readAsDataURL(value);
    });
    values[key] = { name: value.name, size: value.size, type: value.type, data: dataUrl } satisfies StoredFile;
  }
  return values;
}

export async function demoAdapter(config: InternalAxiosRequestConfig): Promise<AxiosResponse> {
  await new Promise((resolve) => setTimeout(resolve, 120)); // long enough to see loading states
  const respond = (status: number, data: unknown, headers = {}): AxiosResponse => ({ status, statusText: '', headers, config, data });

  try {
    const db = load();
    const token = String(config.headers.Authorization ?? '').replace('Bearer ', '') || undefined;
    const result = handle(db, config.method!.toUpperCase(), config.url!, await readBody(config.data), token);
    if (config.responseType === 'blob') {
      const file = result as StoredFile;
      const blob = await (await fetch(file.data)).blob();
      return respond(200, blob, { 'content-disposition': `attachment; filename="${encodeURIComponent(file.name)}"` });
    }
    const data = structuredClone(result);
    try {
      localStorage.setItem(DEMO_KEY, JSON.stringify(db));
    } catch {
      throw new ApiError(507, 'This browser has no room left for the demo. Use a smaller file, or start over.');
    }
    return respond(200, data);
  } catch (err) {
    if (!(err instanceof ApiError)) throw err;
    throw new AxiosError(err.message, 'ERR_BAD_REQUEST', config, null, respond(err.status, { error: err.message }));
  }
}
