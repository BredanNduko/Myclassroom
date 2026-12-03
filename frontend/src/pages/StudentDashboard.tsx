import { useState, useEffect } from 'react';
import AccountSettings from '../components/AccountSettings';
import { useAuth } from '../context/AuthContext';
import { Class } from '../types';
import { apiService } from '../services/api';
import ClassCard from '../components/ClassCard';
import NotesBrowser from '../components/NotesBrowser';
import AssignmentsList from '../components/AssignmentsList';
import TodoList from '../components/TodoList';
import ClassUpdates from '../components/ClassUpdates';
import GradesView from '../components/GradesView';
import { BookOpen, ClipboardList, CheckSquare, Users, Clock, MapPin, Bell, FileText, Award } from 'lucide-react';

type Tab = 'classes' | 'available' | 'updates' | 'notes' | 'assignments' | 'grades' | 'todos';

function AvailableClasses({ classes, onEnroll }: { classes: Class[], onEnroll: () => void }) {
  const [enrollingId, setEnrollingId] = useState<string | null>(null);

  const handleEnroll = async (classId: string) => {
    setEnrollingId(classId);
    try { await apiService.Classes.enroll(classId); onEnroll(); }
    catch (error) { console.error('Enrollment failed:', error); alert('Failed to enroll'); }
    finally { setEnrollingId(null); }
  };

  if (classes.length === 0) {
    return (
      <div className="text-center py-12">
        <Users className="mx-auto h-16 w-16 text-gray-300 mb-4" />
        <h3 className="text-xl font-semibold text-gray-600 mb-2">No available classes</h3>
        <p className="text-gray-500">All classes have been enrolled or none have been created yet.</p>
      </div>
    );
  }

  return (
    <div className="grid gap-4 md:grid-cols-2">
      {classes.map((cls) => (
        <div key={cls.id} className="bg-white rounded-xl shadow-sm border p-6 hover:shadow-md transition">
          <div className="flex justify-between items-start mb-3">
            <div>
              <h3 className="text-lg font-semibold text-gray-800">{cls.name}</h3>
              <p className="text-sm text-primary-600 font-medium">{cls.code}</p>
            </div>
            <button 
              onClick={() => handleEnroll(cls.id)} 
              disabled={enrollingId === cls.id}
              className="px-4 py-2 bg-primary-600 hover:bg-primary-700 text-white text-sm font-medium rounded-lg transition disabled:opacity-50"
            >
              {enrollingId === cls.id ? 'Enrolling...' : 'Enroll'}
            </button>
          </div>
          <div className="space-y-2 text-sm text-gray-600">
            {cls.schedule && <div className="flex items-center gap-2"><Clock size={16} /><span>{cls.schedule}</span></div>}
            {cls.location && <div className="flex items-center gap-2"><MapPin size={16} /><span>{cls.location}</span></div>}
            {cls.lecturerName && <div className="flex items-center gap-2"><Users size={16} /><span>Lecturer: {cls.lecturerName}</span></div>}
          </div>
        </div>
      ))}
    </div>
  );
}

export default function StudentDashboard() {
  const { user, logout } = useAuth();
  const [showAccount, setShowAccount] = useState(false);
  const [activeTab, setActiveTab] = useState<Tab>('classes');
  const [classes, setClasses] = useState<Class[]>([]);
  const [availableClasses, setAvailableClasses] = useState<Class[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => { fetchClasses(); fetchAvailableClasses(); }, []);

  const fetchClasses = async () => {
    try { const data = await apiService.Classes.getMyClasses(); setClasses(data); }
    catch (error) { console.error('Failed to fetch classes:', error); }
    finally { setLoading(false); }
  };

  const fetchAvailableClasses = async () => {
    try { const data = await apiService.Classes.getAvailable(); setAvailableClasses(data); }
    catch (error) { console.error('Failed to fetch available classes:', error); }
  };

   const tabs = [
     { id: 'classes', label: 'My Classes', icon: BookOpen },
     { id: 'available', label: 'Browse Classes', icon: BookOpen },
     { id: 'updates', label: 'Updates', icon: Bell },
     { id: 'notes', label: 'Notes', icon: FileText },
     { id: 'assignments', label: 'Assignments', icon: ClipboardList },
     { id: 'grades', label: 'Grades', icon: Award },
     { id: 'todos', label: 'To-Do', icon: CheckSquare },
   ] as const;

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 py-4 flex justify-between items-center">
          <div>
            <h1 className="text-2xl font-bold text-primary-700">MyClassroom</h1>
            <p className="text-sm text-gray-500 mt-1">Welcome, {user?.name}</p>
          </div>
          <div className="flex items-center gap-1">
            <button onClick={() => setShowAccount(true)} className="whitespace-nowrap px-4 py-2 text-sm text-gray-600 hover:text-gray-900 font-medium">Account</button>
            <button onClick={logout} className="whitespace-nowrap px-4 py-2 text-sm text-gray-600 hover:text-gray-900 font-medium">Sign Out</button>
          </div>
          {showAccount && <AccountSettings onClose={() => setShowAccount(false)} />}
        </div>
      </header>
      <div className="max-w-7xl mx-auto px-4 py-6">
        <div className="flex flex-col md:flex-row gap-6">
          <aside className="w-full md:w-64 flex-shrink-0">
            <nav className="bg-white rounded-xl shadow-sm border p-2 flex md:block gap-1 overflow-x-auto">
              {tabs.map((tab) => {
                const Icon = tab.icon;
                return (
                  <button key={tab.id} onClick={() => setActiveTab(tab.id)} className={`md:w-full shrink-0 whitespace-nowrap flex items-center gap-2 md:gap-3 px-3 md:px-4 py-2 md:py-3 rounded-lg font-medium transition ${activeTab === tab.id ? 'bg-primary-50 text-primary-700' : 'text-gray-600 hover:bg-gray-50'}`}>
                    <Icon size={20} />
                    {tab.label}
                  </button>
                );
              })}
            </nav>
          </aside>
           <main className="flex-1">
             {loading ? <div className="flex items-center justify-center h-64"><div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div></div> : (
               <>
                 {activeTab === 'classes' && <ClassCard classes={classes} onRefresh={fetchClasses} />}
                 {activeTab === 'available' && (
                   <div className="bg-white rounded-xl shadow-sm border p-6">
                     <h2 className="text-2xl font-bold text-gray-800 mb-4">Available Classes</h2>
                     <AvailableClasses classes={availableClasses} onEnroll={() => { fetchAvailableClasses(); fetchClasses(); }} />
                   </div>
                 )}
                 {activeTab === 'updates' && <ClassUpdates classes={classes} />}
                 {activeTab === 'grades' && <GradesView />}
                 {activeTab === 'notes' && <NotesBrowser classes={classes} />}
                 {activeTab === 'assignments' && <AssignmentsList />}
                 {activeTab === 'todos' && <TodoList />}
               </>
             )}
           </main>
        </div>
      </div>
    </div>
  );
}
