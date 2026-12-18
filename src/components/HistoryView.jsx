import {
  Download,
  Eye,
  History,
  Play,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import { formatMarks } from '../utils/scoring';
import { formatDurationLabel } from '../utils/testBuilder';

export default function HistoryView({
  history,
  onOpenReport,
  onReattempt,
  onDeleteAttempt,
  onClearAll,
  onNavigate,
}) {
  const handleExport = () => {
    const blob = new Blob([JSON.stringify(history, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `gate-cse-pyq-history-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (history.length === 0) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center sm:px-6">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-slate-100 text-slate-500">
          <History className="h-8 w-8" />
        </div>
        <h1 className="mt-4 text-2xl font-bold text-slate-900">No Test History Yet</h1>
        <p className="mt-2 text-sm text-slate-600">
          All your completed tests, scores, accuracy stats, and question-by-question answers are saved automatically in your browser.
        </p>
        <button
          onClick={() => onNavigate('tests', 'year')}
          className="mt-6 inline-flex items-center gap-2 rounded-xl bg-[#0B2D5C] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#103d7a]"
        >
          <Play className="h-4 w-4" />
          Browse Tests
        </button>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">Test History</h1>
          <p className="mt-1 text-sm text-slate-600">
            {history.length} saved attempt{history.length === 1 ? '' : 's'} stored locally in your browser.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={handleExport}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <Download className="h-3.5 w-3.5" />
            Export JSON
          </button>
          <button
            onClick={() => {
              if (window.confirm('Clear all saved test history? This cannot be undone.')) {
                onClearAll();
              }
            }}
            className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-100"
          >
            <Trash2 className="h-3.5 w-3.5" />
            Clear All
          </button>
        </div>
      </div>

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs sm:text-sm">
            <thead className="bg-slate-50 text-slate-600">
              <tr>
                <th className="px-5 py-3 font-semibold">Test</th>
                <th className="px-3 py-3 font-semibold">Date</th>
                <th className="px-3 py-3 text-right font-semibold">Score</th>
                <th className="px-3 py-3 text-center font-semibold">C / W / U</th>
                <th className="px-3 py-3 text-right font-semibold">Accuracy</th>
                <th className="px-3 py-3 text-right font-semibold">Time</th>
                <th className="px-5 py-3 text-right font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 tabular-nums">
              {history.map((h) => (
                <tr key={h.id} className="hover:bg-slate-50">
                  <td className="px-5 py-3.5">
                    <div className="font-bold text-slate-900">{h.title}</div>
                    <div className="text-[11px] uppercase tracking-wide text-slate-500">
                      {h.meta?.mode || 'test'} · {h.summary.totalQuestions} Qs
                    </div>
                  </td>
                  <td className="px-3 py-3.5 text-slate-600 whitespace-nowrap">
                    {new Date(h.completedAt).toLocaleDateString('en-IN', {
                      day: 'numeric',
                      month: 'short',
                      year: 'numeric',
                    })}
                  </td>
                  <td className="px-3 py-3.5 text-right font-bold text-slate-900 whitespace-nowrap">
                    {formatMarks(h.summary.totalMarks)} / {h.summary.maxMarks}
                  </td>
                  <td className="px-3 py-3.5 text-center whitespace-nowrap">
                    <span className="font-semibold text-emerald-700">{h.summary.correctCount}</span>
                    {' / '}
                    <span className="font-semibold text-rose-600">{h.summary.incorrectCount}</span>
                    {' / '}
                    <span className="text-slate-500">{h.summary.unattemptedCount}</span>
                  </td>
                  <td className="px-3 py-3.5 text-right">
                    <span className="rounded-full bg-blue-50 px-2 py-0.5 text-xs font-bold text-blue-800">
                      {h.summary.accuracy.toFixed(1)}%
                    </span>
                  </td>
                  <td className="px-3 py-3.5 text-right text-slate-600 whitespace-nowrap">
                    {formatDurationLabel(h.summary.totalTimeSeconds)}
                  </td>
                  <td className="px-5 py-3.5 text-right whitespace-nowrap">
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        onClick={() => onOpenReport(h)}
                        className="inline-flex items-center gap-1 rounded-md border border-blue-200 bg-blue-50 px-2.5 py-1 text-xs font-semibold text-blue-800 hover:bg-blue-100"
                      >
                        <Eye className="h-3.5 w-3.5" />
                        Report
                      </button>
                      <button
                        onClick={() => onReattempt(h)}
                        className="inline-flex items-center rounded-md border border-slate-200 bg-white p-1.5 text-slate-600 hover:bg-slate-100"
                        title="Re-attempt test"
                      >
                        <RotateCcw className="h-3.5 w-3.5" />
                      </button>
                      <button
                        onClick={() => onDeleteAttempt(h.id)}
                        className="inline-flex items-center rounded-md border border-rose-200 bg-white p-1.5 text-rose-600 hover:bg-rose-50"
                        title="Delete attempt"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
