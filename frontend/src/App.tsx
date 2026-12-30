import { BrowserRouter, HashRouter, Routes, Route, Navigate } from 'react-router-dom';
import Login from './pages/Login';
import Landing from './pages/Landing';
import Register from './pages/Register';
import StudentDashboard from './pages/StudentDashboard';
import LecturerDashboard from './pages/LecturerDashboard';
import { AuthProvider, useAuth } from './context/AuthContext';
import DemoBar from './demo/DemoBar';

// The demo can be hosted in any folder, so it keeps its pages after a # in the address.
const Router = __DEMO__ ? HashRouter : BrowserRouter;

function ProtectedRoute({ children, allowedRoles }: { children: React.ReactNode, allowedRoles: string[] }) {
  const { user, loading } = useAuth();
  if (loading) return <div className="min-h-screen flex items-center justify-center"><div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div></div>;
  if (!user) return <Navigate to="/login" replace />;
  if (!allowedRoles.includes(user.role)) return <Navigate to={user.role === 'student' ? '/student' : '/lecturer'} replace />;
  return <>{children}</>;
}

function AppRoutes() {
  const { user, loading } = useAuth();
  if (loading) return <div className="min-h-screen flex items-center justify-center"><div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div></div>;
  return (
    <Routes>
      <Route path="/login" element={user ? <Navigate to={user.role === 'student' ? '/student' : '/lecturer'} replace /> : <Login />} />
      <Route path="/register" element={user ? <Navigate to={user.role === 'student' ? '/student' : '/lecturer'} replace /> : <Register />} />
      <Route path="/student" element={<ProtectedRoute allowedRoles={['student']}><StudentDashboard /></ProtectedRoute>} />
      <Route path="/lecturer" element={<ProtectedRoute allowedRoles={['lecturer']}><LecturerDashboard /></ProtectedRoute>} />
      <Route path="/" element={user ? <Navigate to={user.role === 'student' ? '/student' : '/lecturer'} replace /> : <Landing />} />
      <Route path="*" element={<Navigate to={user ? (user.role === 'student' ? '/student' : '/lecturer') : '/'} replace />} />
    </Routes>
  );
}

export default function App() {
  return (
    <Router>
      <AuthProvider>
        <AppRoutes />
        {__DEMO__ && <DemoBar />}
      </AuthProvider>
    </Router>
  );
}
