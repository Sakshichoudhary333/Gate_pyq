import { useState } from 'react';
import { X, Clock, ShieldCheck, AlertCircle, CheckCircle2 } from 'lucide-react';
import { formatDurationLabel } from '../utils/testBuilder';

export default function InstructionsModal({ test, onStart, onClose, inExam = false }) {
  const [agreed, setAgreed] = useState(inExam);

  if (!test) return null;

  const totalMarks = test.questions.reduce((acc, q) => acc + (q.marks || 1), 0);
  const mcqCount = test.questions.filter((q) => q.type === 'MCQ').length;
  const msqCount = test.questions.filter((q) => q.type === 'MSQ').length;
  const natCount = test.questions.filter((q) => q.type === 'NAT').length;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs">
      <div className="flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between bg-[#0B2D5C] px-6 py-4 text-white">
          <div>
            <h2 className="text-lg font-bold">{test.title}</h2>
            <p className="text-xs text-blue-100">{test.subtitle}</p>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-1.5 text-white/80 hover:bg-white/10 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 space-y-5 overflow-y-auto p-6 text-sm text-slate-700 thin-scroll">
          {/* Quick stats */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
              <div className="text-[11px] font-medium uppercase tracking-wide text-slate-500">Questions</div>
              <div className="mt-0.5 text-xl font-bold text-slate-900">{test.questions.length}</div>
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
              <div className="text-[11px] font-medium uppercase tracking-wide text-slate-500">Total Marks</div>
              <div className="mt-0.5 text-xl font-bold text-slate-900">{totalMarks}</div>
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
              <div className="text-[11px] font-medium uppercase tracking-wide text-slate-500">Duration</div>
              <div className="mt-0.5 flex items-center gap-1.5 text-xl font-bold text-slate-900">
                <Clock className="h-4 w-4 text-blue-600" />
                {test.untimed ? 'Untimed' : formatDurationLabel(test.durationSeconds)}
              </div>
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
              <div className="text-[11px] font-medium uppercase tracking-wide text-slate-500">Breakdown</div>
              <div className="mt-1 text-xs font-semibold text-slate-800">
                {mcqCount} MCQ · {msqCount} MSQ · {natCount} NAT
              </div>
            </div>
          </div>

          {/* Marking Scheme Table */}
          <div>
            <h3 className="mb-2 flex items-center gap-2 font-bold text-slate-900">
              <ShieldCheck className="h-4 w-4 text-blue-700" />
              Official GATE Marking Scheme
            </h3>
            <div className="overflow-x-auto rounded-lg border border-slate-200">
              <table className="w-full text-left text-xs sm:text-sm">
                <thead className="bg-slate-100 text-slate-700">
                  <tr>
                    <th className="px-4 py-2.5 font-semibold">Question Type</th>
                    <th className="px-4 py-2.5 font-semibold">1-Mark Question</th>
                    <th className="px-4 py-2.5 font-semibold">2-Mark Question</th>
                    <th className="px-4 py-2.5 font-semibold">Notes</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 bg-white">
                  <tr>
                    <td className="px-4 py-2.5 font-semibold text-slate-900">MCQ</td>
                    <td className="px-4 py-2.5">
                      <span className="text-emerald-700 font-semibold">+1</span> /{' '}
                      <span className="text-rose-600 font-semibold">−⅓</span>
                    </td>
                    <td className="px-4 py-2.5">
                      <span className="text-emerald-700 font-semibold">+2</span> /{' '}
                      <span className="text-rose-600 font-semibold">−⅔</span>
                    </td>
                    <td className="px-4 py-2.5 text-slate-600">Single correct option. Negative marking applies.</td>
                  </tr>
                  <tr>
                    <td className="px-4 py-2.5 font-semibold text-slate-900">MSQ</td>
                    <td className="px-4 py-2.5">
                      <span className="text-emerald-700 font-semibold">+1</span> / 0
                    </td>
                    <td className="px-4 py-2.5">
                      <span className="text-emerald-700 font-semibold">+2</span> / 0
                    </td>
                    <td className="px-4 py-2.5 text-slate-600">One or more correct. No partial or negative marks.</td>
                  </tr>
                  <tr>
                    <td className="px-4 py-2.5 font-semibold text-slate-900">NAT</td>
                    <td className="px-4 py-2.5">
                      <span className="text-emerald-700 font-semibold">+1</span> / 0
                    </td>
                    <td className="px-4 py-2.5">
                      <span className="text-emerald-700 font-semibold">+2</span> / 0
                    </td>
                    <td className="px-4 py-2.5 text-slate-600">Enter numeric value via keypad. No negative marks.</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          {/* Question Palette Legend */}
          <div>
            <h3 className="mb-2.5 font-bold text-slate-900">Question Palette Symbols</h3>
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              <div className="flex items-center gap-3">
                <span className="gate-shape-not-visited inline-flex h-8 w-8 shrink-0 items-center justify-center text-xs font-bold">1</span>
                <span>You have <strong>not visited</strong> the question yet.</span>
              </div>
              <div className="flex items-center gap-3">
                <span className="gate-shape-not-answered inline-flex h-8 w-8 shrink-0 items-center justify-center text-xs font-bold">2</span>
                <span>You have <strong>not answered</strong> the question.</span>
              </div>
              <div className="flex items-center gap-3">
                <span className="gate-shape-answered inline-flex h-8 w-8 shrink-0 items-center justify-center text-xs font-bold">3</span>
                <span>You have <strong>answered</strong> the question.</span>
              </div>
              <div className="flex items-center gap-3">
                <span className="gate-shape-marked inline-flex h-8 w-8 shrink-0 items-center justify-center text-xs font-bold">4</span>
                <span>Marked for review (<strong>not answered</strong>).</span>
              </div>
              <div className="flex items-center gap-3 sm:col-span-2">
                <span className="gate-shape-marked-answered inline-flex h-8 w-8 shrink-0 items-center justify-center text-xs font-bold">5</span>
                <span>
                  Answered &amp; marked for review — <strong>will be considered for evaluation</strong> (official GATE rule).
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-start gap-2.5 rounded-lg border border-blue-200 bg-blue-50 p-3 text-xs text-blue-900">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-blue-600" />
            <div>
              <strong>Real-time auto-save &amp; scientific calculator:</strong> Your progress is saved automatically to your browser. Use the built-in <strong>Calculator</strong> button during the exam, just like TCS iON GATE.
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="border-t border-slate-200 bg-slate-50 px-6 py-4">
          {!inExam ? (
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <label className="flex cursor-pointer items-center gap-2.5 text-xs text-slate-700">
                <input
                  type="checkbox"
                  checked={agreed}
                  onChange={(e) => setAgreed(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 text-blue-700 focus:ring-blue-600"
                />
                <span>I have read and understood the exam instructions &amp; marking scheme.</span>
              </label>
              <div className="flex items-center justify-end gap-2">
                <button
                  onClick={onClose}
                  className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100"
                >
                  Cancel
                </button>
                <button
                  disabled={!agreed}
                  onClick={onStart}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#0B2D5C] px-5 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-[#103d7a] disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <CheckCircle2 className="h-4 w-4" />
                  I am Ready to Begin
                </button>
              </div>
            </div>
          ) : (
            <div className="flex justify-end">
              <button
                onClick={onClose}
                className="rounded-lg bg-[#0B2D5C] px-5 py-2 text-sm font-semibold text-white hover:bg-[#103d7a]"
              >
                Back to Exam
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
