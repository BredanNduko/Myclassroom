import { errorMessage } from '../services/api';
import { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { Link, Navigate } from 'react-router-dom';

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<'student' | 'lecturer'>('student');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { login, user } = useAuth();

  if (user) return <Navigate to={user.role === 'student' ? '/student' : '/lecturer'} replace />;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try { await login(email, password, role); }
    catch (err) { setError(errorMessage(err, 'Login failed')); }
    finally { setLoading(false); }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-primary-50 via-white to-primary-100 px-4">
      <div className="max-w-md w-full">
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold text-primary-700 mb-2">MyClassroom</h1>
          <p className="text-gray-600">Your campus study companion</p>
        </div>
        <div className="bg-white rounded-2xl shadow-xl p-8 border border-gray-100">
          <h2 className="text-2xl font-semibold text-gray-800 mb-6">Welcome back</h2>
          {error && <div className="mb-4 p-3 rounded-lg bg-red-50 text-red-700 text-sm border border-red-200">{error}</div>}
           <form onSubmit={handleSubmit} className="space-y-4">
             <div>
               <label className="block text-sm font-medium text-gray-700 mb-1">I am a...</label>
               <div className="grid grid-cols-2 gap-3">
                 <button type="button" onClick={() => setRole('student')} className={`py-3 px-4 rounded-lg border-2 font-medium transition ${role === 'student' ? 'border-primary-500 bg-primary-50 text-primary-700' : 'border-gray-200 text-gray-600 hover:border-primary-300'}`}>Student</button>
                 <button type="button" onClick={() => setRole('lecturer')} className={`py-3 px-4 rounded-lg border-2 font-medium transition ${role === 'lecturer' ? 'border-primary-500 bg-primary-50 text-primary-700' : 'border-gray-200 text-gray-600 hover:border-primary-300'}`}>Lecturer</button>
               </div>
             </div>
             <div>
               <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
               <input type="email" value={email} onChange={e => setEmail(e.target.value)} className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-none transition" placeholder="you@university.edu" required />
             </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Password</label>
              <input type="password" value={password} onChange={e => setPassword(e.target.value)} className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-none transition" placeholder="••••••••" required />
            </div>
            <button type="submit" disabled={loading} className="w-full py-3 bg-primary-600 hover:bg-primary-700 text-white font-medium rounded-lg transition disabled:opacity-50">{loading ? 'Signing in...' : 'Sign In'}</button>
          </form>
          {__DEMO__ && (
            <div className="mt-6 pt-6 border-t border-gray-200">
              <p className="text-gray-600 text-center mb-3">Look around the demo as</p>
              <div className="grid grid-cols-2 gap-3">
                <button type="button" onClick={() => login('student@demo.myclassroom', 'demo')} className="py-3 border-2 border-primary-200 text-primary-700 font-medium rounded-lg hover:border-primary-500 transition">A student</button>
                <button type="button" onClick={() => login('lecturer@demo.myclassroom', 'demo')} className="py-3 border-2 border-primary-200 text-primary-700 font-medium rounded-lg hover:border-primary-500 transition">A lecturer</button>
              </div>
            </div>
          )}
          <div className="mt-6 text-center">
            <p className="text-gray-600">Don't have an account? <Link to="/register" className="text-primary-600 hover:underline font-medium">Sign up</Link></p>
          </div>
        </div>
      </div>
    </div>
  );
}
