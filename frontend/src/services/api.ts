import axios, { type AxiosResponse } from 'axios';
import type { GradedSubmission, RosterStudent } from '../types';

/**
 * Backend base URL. Set VITE_API_URL in frontend/.env (see .env.example) or in your
 * hosting provider's environment variables, e.g. https://myclassroom-api.onrender.com/api
 */
export const API_URL: string = (import.meta.env.VITE_API_URL as string | undefined)?.replace(/\/$/, '') || 'http://localhost:3001/api';

const api = axios.create({
  baseURL: API_URL,
  headers: { 'Content-Type': 'application/json' },
});

// The demo build answers requests in the browser, so it needs no server.
if (__DEMO__) api.defaults.adapter = async (config) => (await import('../demo/server')).demoAdapter(config);

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

/** Pull a readable message out of an API error for alerts/toasts. */
export function errorMessage(error: unknown, fallback = 'Something went wrong'): string {
  if (axios.isAxiosError(error)) {
    const data = error.response?.data as { error?: string; errors?: { msg: string; path?: string }[] } | undefined;
    if (data?.error) return data.error;
    if (data?.errors?.length) return data.errors.map((e) => (e.path ? `${e.path}: ${e.msg}` : e.msg)).join(', ');
    if (!error.response) return `Cannot reach the server at ${API_URL}`;
  }
  return fallback;
}

/** Download a protected file: fetch it with the auth header, then hand the blob to the browser. */
async function downloadFile(url: string, fallbackName: string) {
  const res = await api.get(url, { responseType: 'blob' });
  const disposition: string = res.headers['content-disposition'] || '';
  const match = /filename\*?=(?:UTF-8'')?"?([^";]+)"?/i.exec(disposition);
  const name = match ? decodeURIComponent(match[1]) : fallbackName;
  const href = URL.createObjectURL(res.data as Blob);
  const a = document.createElement('a');
  a.href = href;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(href);
}

export const apiService = {
  Auth: {
    login: (email: string, password: string, role?: 'student' | 'lecturer') => api.post('/auth/login', { email, password, role }).then((r: AxiosResponse) => r.data),
    register: (email: string, password: string, name: string, role: string) => api.post('/auth/register', { email, password, name, role }).then((r: AxiosResponse) => r.data),
    getUser: () => api.get('/auth/me').then((r: AxiosResponse) => r.data.user),
    updateProfile: (name: string) => api.put('/auth/me', { name }).then((r: AxiosResponse) => r.data.user),
    changePassword: (currentPassword: string, newPassword: string) => api.put('/auth/password', { currentPassword, newPassword }).then((r: AxiosResponse) => r.data),
  },
  Classes: {
    getAvailable: () => api.get('/classes/available').then((r: AxiosResponse) => r.data.classes),
    getMyClasses: () => api.get('/classes/my').then((r: AxiosResponse) => r.data.classes),
    getMyClassesAsLecturer: () => api.get('/lecturers').then((r: AxiosResponse) => r.data.classes),
    createClass: (data: Record<string, unknown>) => api.post('/lecturers', data),
    updateClass: (id: string, data: Record<string, unknown>) => api.put(`/lecturers/${id}`, data),
    deleteClass: (id: string) => api.delete(`/lecturers/${id}`),
    enroll: (classId: string) => api.post('/students', { classId }),
    drop: (classId: string) => api.delete(`/students/${classId}`),
    getRoster: (classId: string) => api.get(`/lecturers/${classId}/students`).then((r: AxiosResponse) => r.data as { students: RosterStudent[]; assignmentCount: number }),
  },
  Notes: {
    getByClass: (classId: string) => api.get(`/notes/class/${classId}`).then((r: AxiosResponse) => r.data.notes),
    create: (data: FormData) => api.post('/notes', data, { headers: { 'Content-Type': 'multipart/form-data' } }),
    delete: (id: string) => api.delete(`/notes/${id}`),
    download: (id: string, fileName = 'note') => downloadFile(`/notes/${id}/download`, fileName),
  },
  Announcements: {
    getByClass: (classId: string) => api.get(`/announcements/class/${classId}`).then((r: AxiosResponse) => r.data.announcements),
    create: (data: Record<string, unknown>) => api.post('/announcements', data),
    delete: (id: string) => api.delete(`/announcements/${id}`),
  },
  Assignments: {
    getByClass: (classId: string) => api.get(`/assignments/class/${classId}`).then((r: AxiosResponse) => r.data.assignments),
    create: (data: Record<string, unknown>) => api.post('/assignments', data),
    delete: (id: string) => api.delete(`/assignments/${id}`),
    getPending: () => api.get('/assignments/my/pending').then((r: AxiosResponse) => r.data.assignments),
    getGraded: () => api.get('/assignments/my/graded').then((r: AxiosResponse) => r.data.submissions as GradedSubmission[]),
    downloadSubmission: (submissionId: string, fileName = 'submission') => downloadFile(`/assignments/submissions/${submissionId}/download`, fileName),
    submit: (id: string, file?: File) => {
      const form = new FormData();
      if (file) form.append('file', file);
      return api.post(`/assignments/${id}/submit`, form, { headers: { 'Content-Type': 'multipart/form-data' } });
    },
    getSubmissions: (id: string) => api.get(`/assignments/${id}/submissions`).then((r: AxiosResponse) => r.data.submissions),
    grade: (submissionId: string, grade: string, feedback?: string) => api.put(`/assignments/submissions/${submissionId}/grade`, { grade, feedback }),
  },
  Todos: {
    getAll: () => api.get('/todos').then((r: AxiosResponse) => r.data.todos),
    create: (data: Record<string, unknown>) => api.post('/todos', data),
    complete: (id: string) => api.put(`/todos/${id}/complete`),
    delete: (id: string) => api.delete(`/todos/${id}`),
  },
  Evaluations: {
    getByClass: (classId: string) => api.get(`/evaluations/class/${classId}`).then((r: AxiosResponse) => r.data.evaluations),
    submit: (classId: string, rating: number, feedback?: string) => api.post(`/evaluations/class/${classId}`, { rating, feedback }),
  },
};

export default apiService;
