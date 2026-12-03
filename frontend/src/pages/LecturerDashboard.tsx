import { useState, useEffect } from 'react';
import AccountSettings from '../components/AccountSettings';
import { useAuth } from '../context/AuthContext';
import { Class } from '../types';
import { apiService } from '../services/api';
import ClassManagement from '../components/ClassManagement';
import AnnouncementSection from '../components/AnnouncementSection';
import NotesManager from '../components/NotesManager';
import EvaluationsView from '../components/EvaluationsView';
import AssignmentsManager from '../components/AssignmentsManager';
import { BookOpen, Bell, FileText, Star, ClipboardList } from 'lucide-react';

type Tab = 'classes' | 'announcements' | 'notes' | 'assignments' | 'evaluations';

export default function LecturerDashboard() {
  const { user, logout } = useAuth();
  const [showAccount, setShowAccount] = useState(false);
  const [activeTab, setActiveTab] = useState<Tab>('classes');
  const [classes, setClasses] = useState<Class[]>([]);
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => { fetchClasses(); }, []);

   const fetchClasses = async () => { try { const data = await apiService.Classes.getMyClassesAsLecturer(); setClasses(data); } catch (error) { console.error('Failed to fetch classes:', error); } };

  const tabs = [
    { id: 'classes', label: 'My Classes', icon: BookOpen },
    { id: 'announcements', label: 'Announcements', icon: Bell },
    { id: 'notes', label: 'Notes', icon: FileText },
    { id: 'assignments', label: 'Assignments', icon: ClipboardList },
    { id: 'evaluations', label: 'Evaluations', icon: Star },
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
            {activeTab === 'classes' && <ClassManagement classes={classes} onRefresh={fetchClasses} />}
            {activeTab === 'announcements' && <AnnouncementSection classes={classes} onClassUpdate={() => setRefreshKey(k => k+1)} />}
            {activeTab === 'notes' && <NotesManager classes={classes} onRefresh={() => setRefreshKey(k => k+1)} />}
            {activeTab === 'assignments' && <AssignmentsManager classes={classes} />}
            {activeTab === 'evaluations' && <EvaluationsView classes={classes} refreshKey={refreshKey} />}
          </main>
        </div>
      </div>
    </div>
  );
}
