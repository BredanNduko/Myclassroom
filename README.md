# MyClassroom - Campus Study Management System

A full-stack application for managing campus studies. Students can enroll in classes, access notes, track assignments, and manage todo lists. Lecturers can create classes, upload notes, make announcements, and view teaching evaluations.

**[Open the demo](https://bredan-nduko.vercel.app/demo/myclassroom/)**. It runs in your browser, so you can try both the student and the lecturer side.

## Project Structure

```
myclassroom/
├── backend/          # Node.js + Express + TypeScript + SQLite
│   ├── src/
│   │   ├── models/      # Database models
│   │   ├── routes/      # API routes
│   │   ├── middleware/  # Auth middleware
│   │   ├── utils/       # Auth utilities
│   │   └── index.ts     # Entry point
│   └── package.json
├── frontend/         # React + Vite + TypeScript + Tailwind CSS
│   ├── src/
│   │   ├── components/  # Reusable UI components
│   │   ├── pages/       # App pages
│   │   ├── services/    # API & Auth services
│   │   ├── context/     # React context providers
│   │   ├── types/       # TypeScript interfaces
│   │   └── main.tsx     # Entry point
│   ├── index.html
│   └── package.json
└── README.md
```

## Features

### For Students
- Browse and enroll in available classes
- View enrolled classes with schedule/location info
- Access class notes organized by class
- Track pending assignments with due dates and submit work (with or without a file)
- Read class announcements and rate each class anonymously
- See grades and lecturer feedback for every marked assignment, with an average
- Change display name and password under **Account**
- Personal todo list with priorities
- Clean, intuitive Material Design UI

### For Lecturers
- Create and manage multiple classes
- Set class schedule, location, and semester
- Upload notes (title, description, files)
- Post announcements with priority levels
- Set assignments, see who submitted, download their files, and grade with feedback
- View each class roster with how many assignments each student has handed in
- View teaching evaluation statistics
- Dashboard organized by tabs

## Running locally

**1. Backend** (http://localhost:3001)

```bash
cd backend
cp .env.example .env
npm install
npm run seed     # optional: demo accounts student@demo.com / lecturer@demo.com, password demo123
npm run dev
```

**2. Frontend** (http://localhost:5173)

```bash
cd frontend
cp .env.example .env   # VITE_API_URL=http://localhost:3001/api
npm install
npm run dev
```

For a phone or emulator, point `VITE_API_URL` at your machine instead
(Android emulator: `http://10.0.2.2:3001/api`; real device: `http://<your-LAN-IP>:3001/api`)
and add that origin to the backend's `FRONTEND_URL`.

### Demo version

`npm run dev:demo` in `frontend/` starts a version that needs no backend and keeps its data in the browser. `npm run build:demo` writes it to `frontend/dist-demo` for any static host.

### Environment variables

| Where | Variable | Default | Notes |
|---|---|---|---|
| backend | `PORT` | `3001` | |
| backend | `JWT_SECRET` | random in development | **Required** when `NODE_ENV=production` |
| backend | `FRONTEND_URL` | `http://localhost:5173,http://localhost:5174` | Comma-separated CORS allow-list |
| backend | `DB_PATH` | `./data/myclassroom.db` | `:memory:` for throwaway runs |
| backend | `UPLOAD_DIR` | `./uploads` | Note and assignment files (max 20 MB each) |
| frontend | `VITE_API_URL` | `http://localhost:3001/api` | Must include `/api` |

### Tests

```bash
cd backend && npm test        # API tests on an in-memory database
cd frontend && npm run lint && npm run build
```

CI (`.github/workflows/ci.yml`) runs both on every push and pull request.

## Deploying

- **Frontend → Vercel.** Import the repo, set **Root Directory** to `frontend`, and add
  `VITE_API_URL=https://<your-api-host>/api`. `frontend/vercel.json` handles SPA routing.
- **Backend → Render** (or any host with a persistent disk). The API keeps SQLite on disk,
  so it does not suit Vercel's serverless functions. `render.yaml` is a ready Blueprint:
  it provisions a 1 GB disk for the database and uploads and generates `JWT_SECRET`.
  Set `FRONTEND_URL` to your Vercel URL.

## API

All routes are under `/api`. Everything except register/login/health needs `Authorization: Bearer <token>`.

| Method | Route | Who |
|---|---|---|
| POST | `/auth/register`, `/auth/login` | anyone |
| GET / PUT | `/auth/me` | any user (PUT updates `name`) |
| PUT | `/auth/password` | any user (`currentPassword`, `newPassword`) |
| GET / POST / PUT / DELETE | `/lecturers[/:id]` | lecturer: own classes |
| GET | `/lecturers/:id/students` | lecturer: class roster |
| GET | `/classes/available`, `/classes/my` | student |
| POST / DELETE | `/students[/:classId]` | student: enroll / drop |
| GET | `/notes/class/:classId`, `/notes/:id/download` | class members |
| POST / DELETE | `/notes[/:id]` | lecturer (multipart, field `file`) |
| GET | `/announcements/class/:classId` | class members |
| POST / DELETE | `/announcements[/:id]` | lecturer (`title`, `content`, `priority`) |
| GET | `/assignments/class/:classId` | class members |
| POST / DELETE | `/assignments[/:id]` | lecturer |
| POST | `/assignments/:id/submit` | enrolled student (optional `file`) |
| GET | `/assignments/my/pending`, `/assignments/my/graded` | student |
| GET | `/assignments/submissions/:id/download` | the submitting student or the lecturer |
| GET | `/assignments/:id/submissions` | lecturer |
| PUT | `/assignments/submissions/:id/grade` | lecturer (`grade`, `feedback`) |
| GET / POST | `/todos`, PUT `/todos/:id/complete`, DELETE `/todos/:id` | student |
| GET / POST | `/evaluations/class/:classId` | student: own rating · lecturer: all, anonymous |

## Database

Uses SQLite (`backend/data/myclassroom.db`) with tables:
- `users` - Student and lecturer accounts
- `classes` - Class information
- `class_enrollments` - Student class enrollments
- `notes` - Lecture notes
- `assignments` - Assignment details
- `assignment_submissions` - Student submissions
- `announcements` - Class announcements
- `todos` - Student todo items
- `evaluations` - Student teaching evaluations

## Tech Stack

**Backend**
- Express.js + TypeScript
- SQLite via sql.js (pure WebAssembly, no native build step)
- JWT authentication
- Bcrypt password hashing
- Multer file uploads
- Express Validator

**Frontend**
- React 18 + Vite 7 + TypeScript
- Tailwind CSS 3
- React Router 7
- Axios for HTTP client
- Lucide React icons
- date-fns for date formatting

## Future Enhancements

- Audio note reading (text-to-speech) for students
- Push notifications for announcements
- GPA calculation
- Calendar view for schedule
- Dark mode
- Real-time chat/discussion

## Notes

Start the backend before the frontend. Default port: 3001.
Make sure CORS is configured for your frontend URL in production.
