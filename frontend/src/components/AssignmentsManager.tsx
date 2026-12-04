import { useState, useEffect } from 'react';
import { Assignment, Class, Submission } from '../types';
import { apiService, errorMessage } from '../services/api';
import { ClipboardList, PlusCircle, Trash2, Calendar, Users, ChevronDown, ChevronUp, CheckCircle, Download } from 'lucide-react';

interface Props { classes: Class[]; }

const emptyForm = { title: '', description: '', dueDate: '', points: '100' };

/** Lecturer view: create assignments per class, see who submitted, and grade. */
export default function AssignmentsManager({ classes }: Props) {
  const [selectedClassId, setSelectedClassId] = useState('');
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [openId, setOpenId] = useState<string | null>(null);

  useEffect(() => { if (selectedClassId) fetchAssignments(selectedClassId); else setAssignments([]); }, [selectedClassId]);

  const fetchAssignments = async (classId: string) => {
    try { setAssignments(await apiService.Assignments.getByClass(classId)); }
    catch (error) { console.error('Failed to load assignments:', error); }
  };

  const create = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await apiService.Assignments.create({
        classId: selectedClassId,
        title: form.title,
        description: form.description,
        dueDate: form.dueDate ? new Date(form.dueDate).toISOString() : undefined,
        points: Number(form.points) || 100,
      });
      setForm(emptyForm); setShowForm(false);
      fetchAssignments(selectedClassId);
    } catch (error) { alert(errorMessage(error, 'Failed to create assignment')); }
    finally { setSaving(false); }
  };

  const remove = async (id: string) => {
    if (!window.confirm('Delete this assignment and all its submissions?')) return;
    try { await apiService.Assignments.delete(id); fetchAssignments(selectedClassId); }
    catch (error) { alert(errorMessage(error, 'Failed to delete assignment')); }
  };

  return (
    <div className="bg-white rounded-xl shadow-sm border p-6">
      <div className="flex items-center gap-2 mb-6"><ClipboardList className="text-primary-600" size={24} /><h2 className="text-2xl font-bold text-gray-800">Assignments</h2></div>
      {classes.length === 0 ? (
        <div className="text-center py-12"><ClipboardList className="mx-auto h-16 w-16 text-gray-300 mb-4" /><p className="text-gray-500">Create a class first to set assignments</p></div>
      ) : (
        <>
          <div className="flex flex-wrap gap-2 mb-6">
            {classes.map((cls) => (
              <button key={cls.id} onClick={() => { setSelectedClassId(cls.id); setOpenId(null); }} className={`px-4 py-2 rounded-lg font-medium transition ${selectedClassId === cls.id ? 'bg-primary-600 text-white' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'}`}>{cls.name}</button>
            ))}
          </div>
          {selectedClassId && (
            <div className="space-y-4">
              {!showForm ? (
                <button onClick={() => setShowForm(true)} className="flex items-center gap-2 px-4 py-2 bg-primary-600 hover:bg-primary-700 text-white rounded-lg font-medium"><PlusCircle size={20} /> New Assignment</button>
              ) : (
                <form onSubmit={create} className="border rounded-lg p-6 bg-gray-50 space-y-4">
                  <h3 className="text-lg font-semibold text-gray-800">New Assignment</h3>
                  <input type="text" required placeholder="Title" value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 outline-none" />
                  <textarea placeholder="Instructions (optional)" rows={3} value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 outline-none resize-none" />
                  <div className="grid grid-cols-2 gap-4">
                    <label className="text-sm text-gray-700">Due
                      <input type="datetime-local" value={form.dueDate} onChange={e => setForm({ ...form, dueDate: e.target.value })} className="mt-1 w-full px-3 py-2 border border-gray-300 rounded-lg outline-none focus:ring-2 focus:ring-primary-500" />
                    </label>
                    <label className="text-sm text-gray-700">Points
                      <input type="number" min={1} value={form.points} onChange={e => setForm({ ...form, points: e.target.value })} className="mt-1 w-full px-3 py-2 border border-gray-300 rounded-lg outline-none focus:ring-2 focus:ring-primary-500" />
                    </label>
                  </div>
                  <div className="flex gap-2">
                    <button type="submit" disabled={saving} className="px-4 py-2 bg-primary-600 hover:bg-primary-700 text-white rounded-lg font-medium disabled:opacity-50">{saving ? 'Saving...' : 'Create'}</button>
                    <button type="button" onClick={() => { setShowForm(false); setForm(emptyForm); }} className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg font-medium hover:bg-gray-50">Cancel</button>
                  </div>
                </form>
              )}

              {assignments.length === 0 && !showForm && <p className="text-gray-500 text-sm">No assignments for this class yet.</p>}

              {assignments.map((a) => (
                <div key={a.id} className="border rounded-lg">
                  <div className="p-4 flex items-start justify-between">
                    <div className="flex-1">
                      <h4 className="font-semibold text-gray-800">{a.title}</h4>
                      {a.description && <p className="text-sm text-gray-600 mt-1">{a.description}</p>}
                      <div className="flex flex-wrap items-center gap-4 text-sm text-gray-500 mt-2">
                        <span className="flex items-center gap-1"><Calendar size={14} />{a.dueDate ? new Date(a.dueDate).toLocaleString() : 'No due date'}</span>
                        <span>{a.points} pts</span>
                        <span className="flex items-center gap-1"><Users size={14} />{a.submissionCount ?? 0} submitted</span>
                      </div>
                    </div>
                    <div className="flex items-center gap-1">
                      <button onClick={() => setOpenId(openId === a.id ? null : a.id)} className="p-2 text-primary-600 hover:bg-primary-50 rounded-lg" title="Submissions">{openId === a.id ? <ChevronUp size={18} /> : <ChevronDown size={18} />}</button>
                      <button onClick={() => remove(a.id)} className="p-2 text-gray-400 hover:text-red-500 rounded-lg" title="Delete"><Trash2 size={16} /></button>
                    </div>
                  </div>
                  {openId === a.id && <SubmissionsPanel assignment={a} />}
                </div>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}

function SubmissionsPanel({ assignment }: { assignment: Assignment }) {
  const [subs, setSubs] = useState<Submission[] | null>(null);

  const load = () => apiService.Assignments.getSubmissions(assignment.id).then(setSubs).catch((e) => alert(errorMessage(e)));
  useEffect(() => { load(); }, [assignment.id]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!subs) return <div className="px-4 pb-4 text-sm text-gray-500">Loading submissions…</div>;
  if (subs.length === 0) return <div className="px-4 pb-4 text-sm text-gray-500">No submissions yet.</div>;

  return (
    <div className="border-t bg-gray-50 divide-y">
      {subs.map((s) => <GradeRow key={s.id} submission={s} points={assignment.points} onSaved={load} />)}
    </div>
  );
}

function GradeRow({ submission, points, onSaved }: { submission: Submission; points: number; onSaved: () => void }) {
  const [grade, setGrade] = useState(submission.grade ?? '');
  const [feedback, setFeedback] = useState(submission.feedback ?? '');
  const [saving, setSaving] = useState(false);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try { await apiService.Assignments.grade(submission.id, grade, feedback); onSaved(); }
    catch (error) { alert(errorMessage(error, 'Failed to save grade')); }
    finally { setSaving(false); }
  };

  return (
    <form onSubmit={save} className="p-4 flex flex-col md:flex-row md:items-center gap-3">
      <div className="flex-1">
        <p className="font-medium text-gray-800 flex items-center gap-2">{submission.studentName}{submission.grade && <CheckCircle size={14} className="text-green-500" />}</p>
        <p className="text-xs text-gray-500">{submission.studentEmail} · {new Date(submission.submittedAt).toLocaleString()}</p>
        {!!submission.hasFile && (
          <button type="button" onClick={() => apiService.Assignments.downloadSubmission(submission.id, submission.fileName ?? undefined).catch((e) => alert(errorMessage(e, 'Download failed')))} className="mt-1 flex items-center gap-1 text-xs text-primary-600 hover:underline">
            <Download size={12} /> {submission.fileName || 'Download file'}
          </button>
        )}
      </div>
      <input required value={grade} onChange={e => setGrade(e.target.value)} placeholder={`Grade / ${points}`} className="w-28 px-3 py-1.5 border border-gray-300 rounded-lg text-sm outline-none focus:ring-2 focus:ring-primary-500" />
      <input value={feedback} onChange={e => setFeedback(e.target.value)} placeholder="Feedback" className="md:w-56 px-3 py-1.5 border border-gray-300 rounded-lg text-sm outline-none focus:ring-2 focus:ring-primary-500" />
      <button type="submit" disabled={saving} className="px-3 py-1.5 bg-primary-600 hover:bg-primary-700 text-white rounded-lg text-sm font-medium disabled:opacity-50">{saving ? 'Saving…' : 'Save'}</button>
    </form>
  );
}
