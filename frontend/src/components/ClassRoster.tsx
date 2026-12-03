import { useEffect, useState } from 'react';
import { X, Users } from 'lucide-react';
import { apiService, errorMessage } from '../services/api';
import type { Class, RosterStudent } from '../types';

/** Modal listing the students enrolled in one class. */
export default function ClassRoster({ cls, onClose }: { cls: Class; onClose: () => void }) {
  const [students, setStudents] = useState<RosterStudent[] | null>(null);
  const [assignmentCount, setAssignmentCount] = useState(0);
  const [error, setError] = useState('');

  useEffect(() => {
    apiService.Classes.getRoster(cls.id)
      .then((r) => { setStudents(r.students); setAssignmentCount(r.assignmentCount); })
      .catch((e) => setError(errorMessage(e, 'Could not load students')));
  }, [cls.id]);

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50" role="dialog" aria-modal="true" onClick={onClose}>
      <div className="bg-white rounded-xl max-w-lg w-full p-6 max-h-[90vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between mb-1">
          <h3 className="text-xl font-semibold text-gray-800 flex items-center gap-2"><Users size={20} /> {cls.name}</h3>
          <button onClick={onClose} className="p-1 text-gray-400 hover:text-gray-600" aria-label="Close"><X size={20} /></button>
        </div>
        <p className="text-sm text-primary-600 mb-4">{cls.code}</p>

        {error && <p className="text-sm text-red-600">{error}</p>}
        {!students && !error && <div className="flex justify-center py-8"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600"></div></div>}
        {students && students.length === 0 && <p className="text-gray-500 text-sm">No students enrolled yet.</p>}
        {students && students.length > 0 && (
          <>
            <p className="text-sm text-gray-500 mb-2">{students.length} enrolled · {assignmentCount} assignment{assignmentCount === 1 ? '' : 's'}</p>
            <ul className="divide-y border rounded-lg">
              {students.map((s) => (
                <li key={s.id} className="flex items-center justify-between px-4 py-3">
                  <div>
                    <p className="font-medium text-gray-800">{s.name}</p>
                    <p className="text-xs text-gray-500">{s.email} · joined {new Date(s.enrolledAt).toLocaleDateString()}</p>
                  </div>
                  <span className="text-xs text-gray-600">{s.submissions}/{assignmentCount} submitted</span>
                </li>
              ))}
            </ul>
          </>
        )}
      </div>
    </div>
  );
}
