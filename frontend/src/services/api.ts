import axios, { type AxiosResponse } from 'axios';

const api = axios.create({
  baseURL: 'http://localhost:3001/api',
  headers: { 'Content-Type': 'application/json' },
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

export const apiService = {
  Auth: {
    login: (email: string, password: string, role?: 'student' | 'lecturer') => api.post('/auth/login', { email, password, role }).then((r: AxiosResponse) => r.data),
    register: (email: string, password: string, name: string, role: string) => api.post('/auth/register', { email, password, name, role }).then((r: AxiosResponse) => r.data),
    getUser: () => api.get('/auth/me').then((r: AxiosResponse) => r.data.user),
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
   },
   Notes: {
     getByClass: (classId: string) => api.get(`/notes/class/${classId}`).then((r: AxiosResponse) => r.data.notes),
     create: (data: FormData) => api.post('/notes', data, { headers: { 'Content-Type': 'multipart/form-data' } }),
     delete: (id: string) => api.delete(`/notes/${id}`),
     download: (id: string) => window.open(`/api/notes/${id}/download`, '_blank'),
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
