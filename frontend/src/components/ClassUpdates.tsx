import { useState, useEffect } from 'react';
import { Announcement, Class } from '../types';
import { apiService, errorMessage } from '../services/api';
import { Bell, Megaphone, Calendar, AlertCircle, Star } from 'lucide-react';

interface Props { classes: Class[]; }

/** Student view: announcements for an enrolled class, plus a form to rate the class. */
export default function ClassUpdates({ classes }: Props) {
  const [selectedClassId, setSelectedClassId] = useState(classes[0]?.id ?? '');
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!selectedClassId) { setAnnouncements([]); return; }
    setLoading(true);
    apiService.Announcements.getByClass(selectedClassId)
      .then(setAnnouncements)
      .catch((e) => console.error('Failed to load announcements:', e))
      .finally(() => setLoading(false));
  }, [selectedClassId]);

  if (classes.length === 0) {
    return (
      <div className="bg-white rounded-xl shadow-sm border p-12 text-center">
        <Bell className="mx-auto h-16 w-16 text-gray-300 mb-4" />
        <p className="text-gray-500">Enroll in a class to see its announcements</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-xl shadow-sm border p-6">
        <div className="flex items-center gap-2 mb-4"><Bell className="text-primary-600" size={24} /><h2 className="text-2xl font-bold text-gray-800">Class Updates</h2></div>
        <div className="flex flex-wrap gap-2">
          {classes.map((cls) => (
            <button key={cls.id} onClick={() => setSelectedClassId(cls.id)} className={`px-4 py-2 rounded-lg font-medium transition ${selectedClassId === cls.id ? 'bg-primary-600 text-white' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'}`}>{cls.name}</button>
          ))}
        </div>
      </div>

      {selectedClassId && (
        <>
          <div className="bg-white rounded-xl shadow-sm border p-6">
            <h3 className="text-lg font-semibold text-gray-800 mb-4">Announcements</h3>
            {loading ? (
              <div className="flex justify-center py-8"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600"></div></div>
            ) : announcements.length === 0 ? (
              <p className="text-gray-500 text-sm">No announcements yet.</p>
            ) : (
              <div className="space-y-3">
                {announcements.map((ann) => (
                  <div key={ann.id} className={`border rounded-lg p-4 ${ann.priority === 'high' ? 'border-red-200 bg-red-50' : ann.priority === 'low' ? 'border-green-200 bg-green-50' : 'border-blue-200 bg-blue-50'}`}>
                    <div className="flex items-center gap-2 mb-1"><Megaphone size={16} className="text-primary-600" /><h4 className="font-semibold text-gray-800">{ann.title}</h4></div>
                    <p className="text-gray-700 mb-2 whitespace-pre-line">{ann.content}</p>
                    <div className="flex items-center gap-3 text-xs text-gray-500">
                      <span className="flex items-center gap-1"><Calendar size={12} />{new Date(ann.createdAt).toLocaleString()}</span>
                      {ann.lecturerName && <span>by {ann.lecturerName}</span>}
                      {ann.priority === 'high' && <span className="flex items-center gap-1 text-red-600"><AlertCircle size={12} /> High priority</span>}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
          <RateClass key={selectedClassId} classId={selectedClassId} />
        </>
      )}
    </div>
  );
}

function RateClass({ classId }: { classId: string }) {
  const [rating, setRating] = useState(0);
  const [hover, setHover] = useState(0);
  const [feedback, setFeedback] = useState('');
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    apiService.Evaluations.getByClass(classId).then((mine) => {
      if (mine[0]) { setRating(mine[0].rating); setFeedback(mine[0].feedback ?? ''); setSaved(true); }
    }).catch(() => undefined);
  }, [classId]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rating) return;
    setSaving(true);
    try { await apiService.Evaluations.submit(classId, rating, feedback); setSaved(true); }
    catch (error) { alert(errorMessage(error, 'Failed to submit evaluation')); }
    finally { setSaving(false); }
  };

  return (
    <form onSubmit={submit} className="bg-white rounded-xl shadow-sm border p-6 space-y-4">
      <div>
        <h3 className="text-lg font-semibold text-gray-800">Rate this class</h3>
        <p className="text-sm text-gray-500">Your lecturer sees ratings anonymously.</p>
      </div>
      <div className="flex gap-1" onMouseLeave={() => setHover(0)}>
        {[1, 2, 3, 4, 5].map((n) => (
          <button key={n} type="button" aria-label={`${n} star${n > 1 ? 's' : ''}`} onMouseEnter={() => setHover(n)} onClick={() => { setRating(n); setSaved(false); }}>
            <Star size={28} className={(hover || rating) >= n ? 'fill-yellow-400 text-yellow-400' : 'text-gray-300'} />
          </button>
        ))}
      </div>
      <textarea value={feedback} onChange={(e) => { setFeedback(e.target.value); setSaved(false); }} rows={3} placeholder="What's working? What could be better? (optional)" className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 outline-none resize-none" />
      <div className="flex items-center gap-3">
        <button type="submit" disabled={!rating || saving} className="px-4 py-2 bg-primary-600 hover:bg-primary-700 text-white rounded-lg font-medium disabled:opacity-50">{saving ? 'Saving…' : saved ? 'Update rating' : 'Submit rating'}</button>
        {saved && <span className="text-sm text-green-600">Saved</span>}
      </div>
    </form>
  );
}
