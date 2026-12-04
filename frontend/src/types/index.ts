export interface User {
  id: string;
  email: string;
  name: string;
  role: 'student' | 'lecturer';
  token: string;
}

export interface Class {
  id: string;
  name: string;
  code: string;
  schedule?: string;
  location?: string;
  semester?: string;
  lecturerName?: string;
}

export interface Note {
  id: string;
  classId: string;
  lecturerId: string;
  title: string;
  description?: string;
  fileName?: string;
  hasFile?: number;
  fileSize?: number;
  mimeType?: string;
  lecturerName?: string;
  createdAt: string;
}

export interface Assignment {
  id: string;
  classId: string;
  title: string;
  description?: string;
  dueDate?: string;
  points: number;
  lecturerName?: string;
  submissionCount?: number;
  submittedAt?: string;
  isOverdue?: number;
  grade?: string;
  className?: string;
}

export interface Submission {
  id: string;
  studentId: string;
  studentName: string;
  studentEmail: string;
  submittedAt: string;
  grade?: string | null;
  feedback?: string | null;
  hasFile: number;
  fileName?: string | null;
}

export interface GradedSubmission {
  submissionId: string;
  assignmentId: string;
  title: string;
  points: number;
  grade: string;
  feedback?: string | null;
  submittedAt: string;
  dueDate?: string | null;
  fileName?: string | null;
  className: string;
  classCode: string;
}

export interface RosterStudent {
  id: string;
  name: string;
  email: string;
  enrolledAt: string;
  submissions: number;
}

export interface Todo {
  id: string;
  studentId: string;
  text: string;
  completed: number;
  dueDate?: string;
  priority: string;
  createdAt: string;
}

export interface Announcement {
  id: string;
  classId: string;
  lecturerId: string;
  title: string;
  content: string;
  priority: string;
  createdAt: string;
  lecturerName?: string;
}

export interface Evaluation {
  id: string;
  classId: string;
  studentId?: string;
  rating: number;
  feedback?: string;
  submittedAt: string;
}
