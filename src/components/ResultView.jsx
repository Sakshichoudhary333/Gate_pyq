import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Bookmark,
  CheckCircle2,
  Clock,
  ExternalLink,
  MessageCircle,
  MinusCircle,
  Play,
  RotateCcw,
  Star,
  Target,
  TrendingDown,
  TrendingUp,
  XCircle,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  Cell,
} from 'recharts';
import RichContent from './RichContent';
import AnswerUpload from './AnswerUpload';
import {
  formatAnswerLabel,
  formatMarks,
  formatUserResponseLabel,
} from '../utils/scoring';
import { formatDurationLabel } from '../utils/testBuilder';

export default function ResultView({
  attempt,
  questionsById,
  bookmarks,
  onToggleBookmark,
  important,
  onToggleImportant,
  onBack,
  onReattempt,
  onDrillWeakTopics,
  onSaveAnswerUpload,
  onReorderAnswerUploads,
  onDeleteAnswerUpload,
}) {
  const answerUploads = attempt?.answerUploads || {};
  // Ensure each question has an array
  const normalizedUploads = {};
  for (const [qid, value] of Object.entries(answerUploads)) {
    normalizedUploads[qid] = Array.isArray(value) ? value : value ? [value] : [];
  }

  const handleSaveUpload = (questionId, dataUrl, fileName, fileType) => {
    if (onSaveAnswerUpload) {
      onSaveAnswerUpload(attempt.id, questionId, dataUrl, fileName, fileType);
    }
  };

  const handleReorderUploads = (questionId, newOrder) => {
    if (onReorderAnswerUploads) {
      onReorderAnswerUploads(attempt.id, questionId, newOrder);
    }
  };

  const handleDeleteUpload = (questionId, index) => {
    if (onDeleteAnswerUpload) {
      onDeleteAnswerUpload(attempt.id, questionId, index);
    }
  };
  const [filterStatus, setFilterStatus] = useState('all');
  const [filterSubject, setFilterSubject] = useState('ALL');
  const [filterType, setFilterType] = useState('ALL');

  const summary = attempt?.summary;

  // ── ChatGPT URL builder ──────────────────────────────────────────────────────
  const buildChatGPTUrl = (q, res) => {
    const stripHtml = (html) =>
      String(html || '').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();

    const qText = stripHtml(q.text);
    const optionsText =
      q.options
        ? q.options.map((o) => `  ${o.key}. ${stripHtml(o.text)}`).join('\n')
        : '';

    const myAnswer =
      res && res.attempted
        ? formatUserResponseLabel(q, res.userResponse)
        : 'Not attempted';
    const correctAnswer = formatAnswerLabel(q);
    const explanation = q.explanation ? stripHtml(q.explanation) : '';

    const resultLine =
      res?.status === 'correct'
        ? '✅ I got this correct.'
        : res?.status === 'incorrect'
        ? `❌ I got this wrong. My answer was: ${myAnswer}`
        : '⬜ I did not attempt this question.';

    const prompt = [
      `I am reviewing GATE CSE ${q.year}${q.set ? ` Set ${q.set}` : ''} — ${q.subject} (${q.topic}).`,
      ``,
      `Question (${q.type}, ${q.marks} mark${q.marks > 1 ? 's' : ''}):`,
      qText,
      optionsText ? `\nOptions:\n${optionsText}` : '',
      ``,
      `Official correct answer: ${correctAnswer}`,
      resultLine,
      explanation ? `\nOfficial explanation: ${explanation}` : '',
      ``,
      `Please explain the complete solution step by step, including why the correct answer is right and why the wrong options are incorrect.`,
    ]
      .filter((l) => l !== undefined)
      .join('\n')
      .trim();

    return `https://chatgpt.com/?q=${encodeURIComponent(prompt)}`;
  };

  const subjectChartData = useMemo(() => {
    if (!summary) return [];
    return summary.subjectStats.map((s) => ({
      name: s.subject.length > 14 ? `${s.subject.slice(0, 14)}…` : s.subject,
      fullName: s.subject,
      accuracy: s.accuracy !== null ? Math.round(s.accuracy) : 0,
      scorePct: Math.max(0, Math.round(s.scorePct)),
      correct: s.correct,
      incorrect: s.incorrect,
      unattempted: s.unattempted,
      marks: Math.round(s.marks * 100) / 100,
      maxMarks: s.maxMarks,
    }));
  }, [summary]);

  const subjectsInTest = useMemo(() => {
    if (!summary) return [];
    return summary.subjectStats.map((s) => s.subject);
  }, [summary]);

  const filteredQuestions = useMemo(() => {
    if (!summary) return [];
    return summary.questionResults
      .map((res, idx) => ({ res, idx, q: questionsById[res.questionId] }))
      .filter(({ res, q }) => {
        if (!q) return false;
        if (filterStatus === 'correct' && res.status !== 'correct') return false;
        if (filterStatus === 'incorrect' && res.status !== 'incorrect') return false;
        if (filterStatus === 'unattempted' && res.status !== 'unattempted') return false;
        if (filterStatus === 'marked' && !res.isMarked) return false;
        if (filterSubject !== 'ALL' && q.subject !== filterSubject) return false;
        if (filterType !== 'ALL' && q.type !== filterType) return false;
        return true;
      });
  }, [summary, questionsById, filterStatus, filterSubject, filterType]);

  if (!attempt || !summary) return null;

  const scorePct = Math.max(0, summary.percentage);

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      {/* Top Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          onClick={onBack}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Tests
        </button>
        <div className="flex flex-wrap items-center gap-2">
          {summary.weakTopics.length > 0 && (
            <button
              onClick={() => onDrillWeakTopics(summary.weakTopics.map((t) => t.key))}
              className="inline-flex items-center gap-1.5 rounded-lg border border-amber-300 bg-amber-50 px-3.5 py-2 text-xs font-bold text-amber-900 hover:bg-amber-100"
            >
              <Play className="h-3.5 w-3.5" />
              Practice Weak Topics ({summary.weakTopics.length})
            </button>
          )}
          <button
            onClick={() => onReattempt(attempt)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#0B2D5C] px-4 py-2 text-xs font-bold text-white hover:bg-[#103d7a]"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Re-attempt Test
          </button>
        </div>
      </div>

      {/* Scorecard Hero */}
      <section className="overflow-hidden rounded-2xl bg-[#0B2D5C] text-white shadow-lg">
        <div className="grid gap-6 p-6 sm:p-8 lg:grid-cols-12 lg:items-center">
          <div className="space-y-2 lg:col-span-5">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-[11px] font-semibold text-blue-100">
              {attempt.autoSubmitted ? 'Auto-Submitted (Time Up)' : 'Submitted Report'}
              {' · '}
              {new Date(attempt.completedAt).toLocaleDateString('en-IN', {
                day: 'numeric',
                month: 'short',
                year: 'numeric',
              })}
            </div>
            <h1 className="text-2xl font-extrabold tracking-tight">{attempt.title}</h1>
            <p className="text-xs text-blue-200">{attempt.subtitle}</p>
            <div className="flex items-baseline gap-2 pt-3">
              <span className="text-5xl font-extrabold tabular-nums">
                {formatMarks(summary.totalMarks)}
              </span>
              <span className="text-xl font-semibold text-blue-200 tabular-nums">
                / {summary.maxMarks}
              </span>
            </div>
            <div className="h-2.5 w-full overflow-hidden rounded-full bg-white/15">
              <div
                className="h-full rounded-full bg-gradient-to-r from-sky-400 to-emerald-400"
                style={{ width: `${Math.min(100, scorePct)}%` }}
              />
            </div>
            <div className="text-xs text-blue-100 tabular-nums">
              Score: {summary.percentage.toFixed(1)}% · Time Taken:{' '}
              {formatDurationLabel(summary.totalTimeSeconds)}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:col-span-7">
            <div className="rounded-xl bg-white/10 p-4">
              <div className="flex items-center gap-1.5 text-xs text-sky-200">
                <Target className="h-4 w-4" /> Accuracy
              </div>
              <div className="mt-1 text-2xl font-bold tabular-nums">
                {summary.attemptedCount > 0 ? `${summary.accuracy.toFixed(1)}%` : '—'}
              </div>
              <div className="text-[11px] text-blue-200">
                {summary.attemptedCount}/{summary.totalQuestions} attempted
              </div>
            </div>
            <div className="rounded-xl bg-emerald-500/20 p-4 border border-emerald-400/25">
              <div className="flex items-center gap-1.5 text-xs text-emerald-200">
                <CheckCircle2 className="h-4 w-4" /> Correct
              </div>
              <div className="mt-1 text-2xl font-bold text-emerald-100 tabular-nums">
                {summary.correctCount}
              </div>
              <div className="text-[11px] text-emerald-200 tabular-nums">
                +{formatMarks(summary.positiveMarks)} marks
              </div>
            </div>
            <div className="rounded-xl bg-rose-500/20 p-4 border border-rose-400/25">
              <div className="flex items-center gap-1.5 text-xs text-rose-200">
                <XCircle className="h-4 w-4" /> Incorrect
              </div>
              <div className="mt-1 text-2xl font-bold text-rose-100 tabular-nums">
                {summary.incorrectCount}
              </div>
              <div className="text-[11px] text-rose-200 tabular-nums">
                −{formatMarks(summary.negativeMarks)} penalty
              </div>
            </div>
            <div className="rounded-xl bg-white/10 p-4">
              <div className="flex items-center gap-1.5 text-xs text-slate-200">
                <MinusCircle className="h-4 w-4" /> Unattempted
              </div>
              <div className="mt-1 text-2xl font-bold tabular-nums">
                {summary.unattemptedCount}
              </div>
              <div className="text-[11px] text-blue-200">0 marks</div>
            </div>
            <div className="rounded-xl bg-white/10 p-4">
              <div className="flex items-center gap-1.5 text-xs text-emerald-200">
                <TrendingUp className="h-4 w-4" /> Positive Marks
              </div>
              <div className="mt-1 text-2xl font-bold tabular-nums">
                +{formatMarks(summary.positiveMarks)}
              </div>
              <div className="text-[11px] text-blue-200">Gross earned</div>
            </div>
            <div className="rounded-xl bg-white/10 p-4">
              <div className="flex items-center gap-1.5 text-xs text-rose-200">
                <TrendingDown className="h-4 w-4" /> Neg. Deduction
              </div>
              <div className="mt-1 text-2xl font-bold tabular-nums">
                −{formatMarks(summary.negativeMarks)}
              </div>
              <div className="text-[11px] text-blue-200">MCQ penalty only</div>
            </div>
          </div>
        </div>
      </section>

      {/* Type-wise Breakdown */}
      <section className="grid gap-4 md:grid-cols-3">
        {summary.typeStats.map((ts) => {
          const att = ts.correct + ts.incorrect;
          const acc = att > 0 ? (ts.correct / att) * 100 : null;
          return (
            <div
              key={ts.type}
              className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs"
            >
              <div className="flex items-center justify-between">
                <span className="rounded-md bg-slate-100 px-2.5 py-0.5 text-xs font-bold text-slate-900">
                  {ts.type}
                </span>
                <span className="text-sm font-bold text-slate-900 tabular-nums">
                  {formatMarks(ts.marks)} / {ts.maxMarks}
                </span>
              </div>
              <div className="mt-3 flex items-center gap-4 text-xs">
                <span className="text-emerald-700 font-semibold">{ts.correct} correct</span>
                <span className="text-rose-600 font-semibold">{ts.incorrect} wrong</span>
                <span className="text-slate-500">{ts.unattempted} skipped</span>
              </div>
              <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                <div
                  className="h-full rounded-full bg-blue-600"
                  style={{ width: `${acc !== null ? Math.min(100, acc) : 0}%` }}
                />
              </div>
              <div className="mt-1.5 text-[11px] text-slate-500">
                {acc !== null ? `${acc.toFixed(1)}% accuracy` : 'No questions attempted'}
                {ts.type === 'MCQ' ? ' · Negative marking applied' : ' · No negative marking'}
              </div>
            </div>
          );
        })}
      </section>

      {/* Subject Performance Chart + Weak Topics */}
      <div className="grid gap-6 lg:grid-cols-12">
        <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs lg:col-span-7">
          <h2 className="mb-1 text-base font-bold text-slate-900">Subject-wise Performance</h2>
          <p className="mb-4 text-xs text-slate-500">Accuracy percentage per subject</p>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={subjectChartData}
                layout="vertical"
                margin={{ top: 4, right: 20, left: 10, bottom: 4 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" horizontal={false} />
                <XAxis type="number" domain={[0, 100]} tick={{ fontSize: 11 }} unit="%" />
                <YAxis type="category" dataKey="name" width={115} tick={{ fontSize: 11 }} />
                <Tooltip
                  formatter={(v, _name, item) => [
                    `${v}% (${item.payload.correct}C / ${item.payload.incorrect}W / ${item.payload.unattempted}U · ${item.payload.marks}/${item.payload.maxMarks}M)`,
                    item.payload.fullName,
                  ]}
                  contentStyle={{ borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '12px' }}
                />
                <Bar dataKey="accuracy" radius={[0, 6, 6, 0]} barSize={20}>
                  {subjectChartData.map((entry, idx) => (
                    <Cell
                      key={idx}
                      fill={
                        entry.accuracy >= 70
                          ? '#10b981'
                          : entry.accuracy >= 45
                          ? '#f59e0b'
                          : '#ef4444'
                      }
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="flex flex-col rounded-xl border border-slate-200 bg-white p-5 shadow-xs lg:col-span-5">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="flex items-center gap-1.5 text-base font-bold text-slate-900">
                <AlertTriangle className="h-4 w-4 text-amber-500" />
                Weak Topics Identified
              </h2>
              <p className="text-xs text-slate-500">Ranked by mistakes &amp; negative marks lost</p>
            </div>
          </div>

          {summary.weakTopics.length === 0 ? (
            <div className="my-auto py-8 text-center">
              <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-400" />
              <p className="mt-2 text-sm font-semibold text-slate-800">No weak topics detected!</p>
              <p className="mt-0.5 text-xs text-slate-500">
                Every attempted topic achieved ≥65% accuracy with zero mistakes.
              </p>
            </div>
          ) : (
            <div className="mt-4 flex-1 space-y-2.5 overflow-y-auto max-h-64 pr-1 thin-scroll">
              {summary.weakTopics.slice(0, 10).map((t) => (
                <div
                  key={t.key}
                  className="flex items-center justify-between gap-3 rounded-lg border border-amber-200 bg-amber-50/60 px-3.5 py-2.5 text-xs"
                >
                  <div className="min-w-0">
                    <div className="truncate font-bold text-slate-900">{t.topic}</div>
                    <div className="text-[11px] text-slate-600">{t.subject}</div>
                  </div>
                  <div className="shrink-0 text-right tabular-nums">
                    <div className="font-bold text-rose-700">
                      {t.accuracy !== null ? `${t.accuracy.toFixed(0)}%` : '0%'} Acc
                    </div>
                    <div className="text-[10px] text-slate-500">
                      {t.incorrect} wrong · {formatMarks(t.marks)}/{t.maxMarks}M
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {summary.weakTopics.length > 0 && (
            <button
              onClick={() => onDrillWeakTopics(summary.weakTopics.map((t) => t.key))}
              className="mt-4 inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-amber-600 py-2.5 text-xs font-bold text-white transition hover:bg-amber-700"
            >
              <Play className="h-3.5 w-3.5" />
              Launch Targeted Weak-Topic Drill
            </button>
          )}
        </section>
      </div>

      {/* Subject-wise Detailed Table */}
      <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
        <div className="border-b border-slate-200 px-5 py-3.5">
          <h2 className="text-base font-bold text-slate-900">Subject-wise Scorecard</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs sm:text-sm">
            <thead className="bg-slate-50 text-slate-600">
              <tr>
                <th className="px-5 py-3 font-semibold">Subject</th>
                <th className="px-3 py-3 text-center font-semibold">Qs</th>
                <th className="px-3 py-3 text-center font-semibold">Correct</th>
                <th className="px-3 py-3 text-center font-semibold">Wrong</th>
                <th className="px-3 py-3 text-center font-semibold">Skipped</th>
                <th className="px-3 py-3 text-right font-semibold">Score</th>
                <th className="px-5 py-3 text-right font-semibold">Accuracy</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 tabular-nums">
              {summary.subjectStats.map((s) => (
                <tr key={s.subject} className="hover:bg-slate-50">
                  <td className="px-5 py-3 font-semibold text-slate-900">{s.subject}</td>
                  <td className="px-3 py-3 text-center text-slate-600">{s.total}</td>
                  <td className="px-3 py-3 text-center font-semibold text-emerald-700">{s.correct}</td>
                  <td className="px-3 py-3 text-center font-semibold text-rose-600">{s.incorrect}</td>
                  <td className="px-3 py-3 text-center text-slate-500">{s.unattempted}</td>
                  <td className="px-3 py-3 text-right font-bold text-slate-900">
                    {formatMarks(s.marks)} / {s.maxMarks}
                  </td>
                  <td className="px-5 py-3 text-right">
                    {s.accuracy !== null ? (
                      <span
                        className={`rounded-full px-2 py-0.5 text-xs font-bold ${
                          s.accuracy >= 70
                            ? 'bg-emerald-50 text-emerald-700'
                            : s.accuracy >= 45
                            ? 'bg-amber-50 text-amber-800'
                            : 'bg-rose-50 text-rose-700'
                        }`}
                      >
                        {s.accuracy.toFixed(0)}%
                      </span>
                    ) : (
                      <span className="text-slate-400">—</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Detailed Solutions & Explanations */}
      <section className="space-y-4">
        <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-xs lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h2 className="text-lg font-bold text-slate-900">Answer Key &amp; Detailed Explanations</h2>
            <p className="text-xs text-slate-500">
              Showing {filteredQuestions.length} of {summary.totalQuestions} questions
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {[
              { id: 'all', label: `All (${summary.totalQuestions})` },
              { id: 'correct', label: `Correct (${summary.correctCount})` },
              { id: 'incorrect', label: `Wrong (${summary.incorrectCount})` },
              { id: 'unattempted', label: `Skipped (${summary.unattemptedCount})` },
              { id: 'marked', label: `Marked (${summary.markedCount})` },
            ].map((f) => (
              <button
                key={f.id}
                onClick={() => setFilterStatus(f.id)}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                  filterStatus === f.id
                    ? 'bg-[#0B2D5C] text-white'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                {f.label}
              </button>
            ))}

            <select
              value={filterSubject}
              onChange={(e) => setFilterSubject(e.target.value)}
              className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700"
            >
              <option value="ALL">All Subjects</option>
              {subjectsInTest.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>

            <select
              value={filterType}
              onChange={(e) => setFilterType(e.target.value)}
              className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700"
            >
              <option value="ALL">All Types</option>
              <option value="MCQ">MCQ</option>
              <option value="MSQ">MSQ</option>
              <option value="NAT">NAT</option>
            </select>
          </div>
        </div>

        <div className="space-y-4">
          {filteredQuestions.map(({ res, idx, q }) => {
            const isBookmarked = bookmarks.includes(q.id);
            const borderColor =
              res.status === 'correct'
                ? 'border-l-emerald-500'
                : res.status === 'incorrect'
                ? 'border-l-rose-500'
                : 'border-l-slate-300';

            const userList =
              q.type === 'MSQ' && Array.isArray(res.userResponse)
                ? res.userResponse
                : typeof res.userResponse === 'string'
                ? [res.userResponse]
                : [];
            const correctList =
              q.type === 'MSQ' && Array.isArray(q.answer)
                ? q.answer
                : q.type === 'MCQ'
                ? [String(q.answer)]
                : [];

            return (
              <article
                key={q.id}
                className={`overflow-hidden rounded-xl border border-slate-200 border-l-4 ${borderColor} bg-white shadow-xs`}
              >
                {/* Header */}
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 bg-slate-50 px-5 py-3">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="font-extrabold text-slate-900">Q.{idx + 1}</span>
                    <span className="rounded bg-blue-100 px-2 py-0.5 font-bold text-blue-900">
                      {q.type} · {q.marks}M
                    </span>
                    <span className="rounded bg-white px-2 py-0.5 font-semibold text-slate-700 border border-slate-200">
                      GATE {q.year}{q.set ? ` Set ${q.set}` : ''} · Q.{q.originalNumber}
                    </span>
                    <span className="text-slate-600">
                      {q.subject} › <span className="font-medium text-slate-800">{q.topic}</span>
                    </span>
                  </div>
                  <div className="flex items-center gap-3 text-xs tabular-nums">
                    <span className="inline-flex items-center gap-1 text-slate-500">
                      <Clock className="h-3.5 w-3.5" /> {res.timeSpent}s
                    </span>
                    <span
                      className={`rounded-full px-2.5 py-0.5 font-bold ${
                        res.status === 'correct'
                          ? 'bg-emerald-100 text-emerald-800'
                          : res.status === 'incorrect'
                          ? 'bg-rose-100 text-rose-800'
                          : 'bg-slate-200 text-slate-700'
                      }`}
                    >
                      {formatMarks(res.marksAwarded, true)} M
                    </span>
                    <button
                      onClick={() => onToggleBookmark(q.id)}
                      className={`rounded p-1 transition ${
                        isBookmarked ? 'text-purple-600' : 'text-slate-400 hover:text-slate-700'
                      }`}
                      title="Bookmark question"
                    >
                      <Bookmark className={`h-4 w-4 ${isBookmarked ? 'fill-purple-600' : ''}`} />
                    </button>
                    {onToggleImportant && (() => {
                      const isImp = important ? important.includes(q.id) : false;
                      return (
                        <button
                          onClick={() => onToggleImportant(q.id)}
                          className={`rounded p-1 transition ${
                            isImp ? 'text-amber-500' : 'text-slate-400 hover:text-amber-500'
                          }`}
                          title={isImp ? 'Remove from Important' : 'Mark as Important'}
                        >
                          <Star className={`h-4 w-4 ${isImp ? 'fill-amber-500' : ''}`} />
                        </button>
                      );
                    })()}
                    <a
                      href={buildChatGPTUrl(q, res)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 rounded-md border border-emerald-300 bg-emerald-50 px-2 py-1 text-[11px] font-semibold text-emerald-800 hover:bg-emerald-100 transition"
                      title="Ask ChatGPT to explain this question"
                    >
                      <MessageCircle className="h-3.5 w-3.5" />
                      <span>Ask ChatGPT</span>
                    </a>
                  </div>
                </div>

                {/* Body */}
                <div className="space-y-4 p-5">
                  <div className="text-sm text-slate-900 sm:text-[15px]">
                    <RichContent content={q.text} />
                  </div>

                  {/* Options with right/wrong highlights */}
                  {q.options && (
                    <div className="grid gap-2 sm:grid-cols-2">
                      {q.options.map((opt) => {
                        const isCorrectOpt = correctList.includes(opt.key);
                        const isUserOpt = userList.includes(opt.key);
                        let style = 'border-slate-200 bg-white text-slate-800';
                        if (isCorrectOpt) {
                          style = 'border-emerald-400 bg-emerald-50 text-emerald-950';
                        } else if (isUserOpt && !isCorrectOpt) {
                          style = 'border-rose-400 bg-rose-50 text-rose-950';
                        }
                        return (
                          <div
                            key={opt.key}
                            className={`flex items-start gap-2.5 rounded-lg border px-3.5 py-2.5 text-xs sm:text-sm ${style}`}
                          >
                            <span className="mt-0.5 font-bold">{opt.key}.</span>
                            <div className="min-w-0 flex-1">
                              <RichContent content={opt.text} />
                            </div>
                            {isCorrectOpt && (
                              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                            )}
                            {isUserOpt && !isCorrectOpt && (
                              <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {/* Answer Comparison Strip */}
                  <div className="flex flex-wrap items-center gap-4 rounded-lg bg-slate-50 px-4 py-2.5 text-xs sm:text-sm">
                    <div>
                      <span className="text-slate-500">Your Answer: </span>
                      <span
                        className={`font-bold ${
                          res.status === 'correct'
                            ? 'text-emerald-700'
                            : res.status === 'incorrect'
                            ? 'text-rose-700'
                            : 'text-slate-600'
                        }`}
                      >
                        {formatUserResponseLabel(q, res.userResponse)}
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-500">Verified Official Answer: </span>
                      <span className="font-bold text-emerald-700">{formatAnswerLabel(q)}</span>
                    </div>
                  </div>

                  {/* Explanation */}
                  <div className="rounded-lg border border-blue-100 bg-blue-50/60 p-4 text-xs sm:text-sm text-slate-800">
                    <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
                      <span className="font-bold text-blue-950">Explanation &amp; Solution</span>
                      <div className="flex items-center gap-2">
                        <a
                          href={buildChatGPTUrl(q, res)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 rounded-md bg-emerald-600 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-emerald-700 transition"
                          title="Ask ChatGPT to explain this question"
                        >
                          <MessageCircle className="h-3 w-3" />
                          Ask ChatGPT
                        </a>
                        {q.sourceUrl && (
                          <a
                            href={q.sourceUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 rounded-md bg-white px-2.5 py-1 text-[11px] font-semibold text-blue-700 border border-blue-200 hover:bg-blue-100"
                          >
                            GATE Overflow Discussion
                            <ExternalLink className="h-3 w-3" />
                          </a>
                        )}
                      </div>
                    </div>
                    {q.explanation ? (
                      <RichContent content={q.explanation} className="text-slate-800" />
                    ) : (
                      <p className="text-slate-600">
                        Verified official answer key: <strong>{formatAnswerLabel(q)}</strong>.{' '}
                        {q.sourceUrl ? (
                          <span>
                            View step-by-step community solutions and proofs on{' '}
                            <a
                              href={q.sourceUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="font-semibold text-blue-700 underline"
                            >
                              GATE Overflow
                            </a>
                            .
                          </span>
                        ) : null}
                      </p>
                    )}
                  </div>

                  {/* Uploaded Answer (editable after submission) */}
                  {normalizedUploads[q.id] && normalizedUploads[q.id].length > 0 && (
                    <AnswerUpload
                      questionId={q.id}
                      uploads={normalizedUploads[q.id]}
                      onSave={handleSaveUpload}
                      onReorder={handleReorderUploads}
                      onDelete={handleDeleteUpload}
                      disabled={false}
                    />
                  )}

                  {/* Upload section for questions without uploads yet */}
                  {(!normalizedUploads[q.id] || normalizedUploads[q.id].length === 0) && (
                    <AnswerUpload
                      questionId={q.id}
                      uploads={[]}
                      onSave={handleSaveUpload}
                      onReorder={handleReorderUploads}
                      onDelete={handleDeleteUpload}
                      disabled={false}
                    />
                  )}
                </div>
              </article>
            );
          })}
        </div>
      </section>
    </div>
  );
}
