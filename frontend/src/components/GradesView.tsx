import { useEffect, useMemo, useState } from 'react';
import { Award, Download, MessageSquare } from 'lucide-react';
import { apiService, errorMessage } from '../services/api';
import type { GradedSubmission } from '../types';

/** "18/20" or "18" against 20 points → 90. Returns null for letter grades etc. */
function percentOf(grade: string, points: number): number | null {
  const match = /^\s*([\d.]+)\s*(?:\/\s*([\d.]+))?\s*%?\s*$/.exec(grade);
  if (!match) return null;
  const got = Number(match[1]);
  const outOf = match[2] ? Number(match[2]) : grade.includes('%') ? 100 : points;
  if (!outOf || Number.isNaN(got)) return null;
  return Math.round((got / outOf) * 100);
}

function badgeColor(pct: number | null) {
  if (pct === null) return 'bg-gray-100 text-gray-700';
  if (pct >= 70) return 'bg-green-100 text-green-700';
  if (pct >= 50) return 'bg-yellow-100 text-yellow-800';
  return 'bg-red-100 text-red-700';
}

/** Student view: every graded assignment with marks and the lecturer's feedback. */
export default function GradesView() {
  const [items, setItems] = useState<GradedSubmission[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiService.Assignments.getGraded()
      .then(setItems)
      .catch((e) => console.error('Failed to load grades:', e))
      .finally(() => setLoading(false));
  }, []);

  const average = useMemo(() => {
    const pcts = items.map((i) => percentOf(i.grade, i.points)).filter((p): p is number => p !== null);
    return pcts.length ? Math.round(pcts.reduce((a, b) => a + b, 0) / pcts.length) : null;
  }, [items]);

  if (loading) {
    return <div className="flex justify-center py-12"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600"></div></div>;
  }

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-xl shadow-sm border p-6 flex flex-wrap items-center gap-6">
        <div className="flex items-center gap-2"><Award className="text-primary-600" size={24} /><h2 className="text-2xl font-bold text-gray-800">My Grades</h2></div>
        <div className="flex gap-6 ml-auto text-sm">
          <div><p className="text-gray-500">Graded</p><p className="text-xl font-bold text-gray-800">{items.length}</p></div>
          <div><p className="text-gray-500">Average</p><p className="text-xl font-bold text-gray-800">{average === null ? '–' : `${average}%`}</p></div>
        </div>
      </div>

      {items.length === 0 ? (
        <div className="bg-white rounded-xl shadow-sm border p-12 text-center">
          <Award className="mx-auto h-16 w-16 text-gray-300 mb-4" />
          <p className="text-gray-500">No graded work yet. Grades appear here once your lecturer marks a submission.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {items.map((item) => {
            const pct = percentOf(item.grade, item.points);
            return (
              <div key={item.submissionId} className="bg-white rounded-xl shadow-sm border p-5">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <h3 className="font-semibold text-gray-800">{item.title}</h3>
                    <p className="text-sm text-primary-600">{item.className} · {item.classCode}</p>
                    <p className="text-xs text-gray-500 mt-1">Submitted {new Date(item.submittedAt).toLocaleString()}</p>
                  </div>
                  <div className="text-right">
                    <span className={`inline-block px-3 py-1 rounded-full text-sm font-semibold ${badgeColor(pct)}`}>{item.grade}</span>
                    {pct !== null && <p className="text-xs text-gray-500 mt-1">{pct}%</p>}
                  </div>
                </div>
                {item.feedback && (
                  <div className="mt-3 flex gap-2 rounded-lg bg-gray-50 p-3 text-sm text-gray-700">
                    <MessageSquare size={16} className="text-gray-400 shrink-0 mt-0.5" />
                    <p className="whitespace-pre-line">{item.feedback}</p>
                  </div>
                )}
                {item.fileName && (
                  <button
                    onClick={() => apiService.Assignments.downloadSubmission(item.submissionId, item.fileName ?? undefined).catch((e) => alert(errorMessage(e, 'Download failed')))}
                    className="mt-3 flex items-center gap-1 text-sm text-primary-600 hover:underline"
                  >
                    <Download size={14} /> {item.fileName}
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
