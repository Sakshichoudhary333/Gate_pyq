import {
  AlertTriangle,
  BarChart3,
  CheckCircle2,
  Play,
  Target,
  TrendingUp,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  Legend,
} from 'recharts';
import { formatMarks } from '../utils/scoring';
import { formatDurationLabel } from '../utils/testBuilder';

export default function AnalyticsView({
  metadata,
  aggregates,
  onStartWeakDrill,
  onNavigate,
}) {
  if (aggregates.totalTests === 0) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center sm:px-6">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-blue-50 text-blue-700">
          <BarChart3 className="h-8 w-8" />
        </div>
        <h1 className="mt-4 text-2xl font-bold text-slate-900">No Analytics Yet</h1>
        <p className="mt-2 text-sm text-slate-600">
          Complete at least one year-wise, subject-wise, or topic-wise test to unlock score trends, subject-wise performance charts, and weak-topic detection.
        </p>
        <button
          onClick={() => onNavigate('tests', 'year')}
          className="mt-6 inline-flex items-center gap-2 rounded-xl bg-[#0B2D5C] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#103d7a]"
        >
          <Play className="h-4 w-4" />
          Take Your First Test
        </button>
      </div>
    );
  }

  const subjectChart = aggregates.subjectStats.map((s) => ({
    name: s.subject.length > 16 ? `${s.subject.slice(0, 16)}…` : s.subject,
    fullName: s.subject,
    accuracy: s.accuracy !== null ? Math.round(s.accuracy) : 0,
    attempted: s.attempted,
    correct: s.correct,
    incorrect: s.incorrect,
    negativeLost: Math.round(s.negativeLost * 100) / 100,
  }));

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">
            Performance &amp; Progress Analytics
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Cumulative metrics across all {aggregates.totalTests} completed test
            {aggregates.totalTests === 1 ? '' : 's'}.
          </p>
        </div>
        {aggregates.weakTopics.length > 0 && (
          <button
            onClick={onStartWeakDrill}
            className="inline-flex items-center gap-2 rounded-lg bg-amber-600 px-4 py-2 text-xs font-bold text-white shadow-xs hover:bg-amber-700"
          >
            <Play className="h-3.5 w-3.5" />
            Drill Weak Topics ({aggregates.weakTopics.length})
          </button>
        )}
      </div>

      {/* KPI Row */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            Overall Accuracy
          </div>
          <div className="mt-1.5 flex items-baseline gap-2">
            <span className="text-3xl font-extrabold text-slate-900 tabular-nums">
              {aggregates.overallAccuracy.toFixed(1)}%
            </span>
            <Target className="h-4 w-4 text-emerald-600" />
          </div>
          <p className="mt-1 text-xs text-slate-500">
            {aggregates.totalCorrect} correct of {aggregates.totalAttempted} attempted
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            Marks Earned vs Lost
          </div>
          <div className="mt-1.5 text-2xl font-extrabold tabular-nums">
            <span className="text-emerald-700">+{formatMarks(aggregates.totalPositive)}</span>
            <span className="mx-1.5 text-slate-300">/</span>
            <span className="text-rose-600">−{formatMarks(aggregates.totalNegative)}</span>
          </div>
          <p className="mt-1 text-xs text-slate-500">
            Net negative penalty from MCQs
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            Full Papers Covered
          </div>
          <div className="mt-1.5 text-3xl font-extrabold text-slate-900 tabular-nums">
            {aggregates.attemptedPaperIds.length}
            <span className="text-lg font-medium text-slate-400"> / {metadata.totalPapers}</span>
          </div>
          <p className="mt-1 text-xs text-slate-500">2010–2026 official sets</p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            Total Study Time
          </div>
          <div className="mt-1.5 text-3xl font-extrabold text-slate-900 tabular-nums">
            {formatDurationLabel(aggregates.totalTimeSeconds)}
          </div>
          <p className="mt-1 text-xs text-slate-500">
            {aggregates.totalQuestionsSeen} questions reviewed
          </p>
        </div>
      </div>

      {/* Score & Accuracy Trend */}
      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
        <div className="mb-4 flex items-center gap-2">
          <TrendingUp className="h-5 w-5 text-blue-700" />
          <div>
            <h2 className="text-base font-bold text-slate-900">Progress Over Time</h2>
            <p className="text-xs text-slate-500">Score % and Accuracy % across completed tests</p>
          </div>
        </div>
        <div className="h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={aggregates.trend} margin={{ top: 8, right: 20, left: 0, bottom: 4 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis dataKey="date" tick={{ fontSize: 11 }} />
              <YAxis domain={[0, 100]} unit="%" tick={{ fontSize: 11 }} />
              <Tooltip
                contentStyle={{ borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '12px' }}
                formatter={(val, name) => [`${val}%`, name === 'percentage' ? 'Score %' : 'Accuracy %']}
                labelFormatter={(_l, items) => items?.[0]?.payload?.fullTitle || ''}
              />
              <Legend wrapperStyle={{ fontSize: '12px' }} />
              <Line
                type="monotone"
                dataKey="percentage"
                name="Score %"
                stroke="#0B2D5C"
                strokeWidth={2.5}
                dot={{ r: 4 }}
              />
              <Line
                type="monotone"
                dataKey="accuracy"
                name="Accuracy %"
                stroke="#10b981"
                strokeWidth={2.5}
                dot={{ r: 4 }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </section>

      {/* Subject Mastery + Weak Topics */}
      <div className="grid gap-6 lg:grid-cols-12">
        <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs lg:col-span-7">
          <h2 className="text-base font-bold text-slate-900">Subject-wise Accuracy</h2>
          <p className="mb-4 text-xs text-slate-500">Sorted from weakest to strongest subject</p>
          <div className="h-80 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={subjectChart}
                layout="vertical"
                margin={{ top: 4, right: 20, left: 10, bottom: 4 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" horizontal={false} />
                <XAxis type="number" domain={[0, 100]} unit="%" tick={{ fontSize: 11 }} />
                <YAxis type="category" dataKey="name" width={125} tick={{ fontSize: 11 }} />
                <Tooltip
                  formatter={(v, _n, item) => [
                    `${v}% (${item.payload.correct}C / ${item.payload.incorrect}W)`,
                    item.payload.fullName,
                  ]}
                  contentStyle={{ borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '12px' }}
                />
                <Bar dataKey="accuracy" radius={[0, 6, 6, 0]} barSize={20}>
                  {subjectChart.map((e, i) => (
                    <Cell
                      key={i}
                      fill={
                        e.accuracy >= 70
                          ? '#10b981'
                          : e.accuracy >= 45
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

        <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs lg:col-span-5">
          <h2 className="flex items-center gap-1.5 text-base font-bold text-slate-900">
            <AlertTriangle className="h-4 w-4 text-amber-500" />
            Lifetime Weak Topics
          </h2>
          <p className="mb-3 text-xs text-slate-500">Topics needing revision across all attempts</p>
          {aggregates.weakTopics.length === 0 ? (
            <div className="py-10 text-center">
              <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-400" />
              <p className="mt-2 text-sm font-semibold text-slate-800">Strong across the board!</p>
            </div>
          ) : (
            <div className="space-y-2 max-h-80 overflow-y-auto pr-1 thin-scroll">
              {aggregates.weakTopics.slice(0, 12).map((t) => (
                <div
                  key={t.key}
                  className="flex items-center justify-between gap-2 rounded-lg border border-amber-200 bg-amber-50/50 px-3.5 py-2.5 text-xs"
                >
                  <div className="min-w-0">
                    <div className="truncate font-bold text-slate-900">{t.topic}</div>
                    <div className="text-[11px] text-slate-600">{t.subject}</div>
                  </div>
                  <div className="shrink-0 text-right tabular-nums">
                    <div className="font-bold text-rose-700">
                      {t.accuracy !== null ? `${t.accuracy.toFixed(0)}%` : '0%'}
                    </div>
                    <div className="text-[10px] text-slate-500">
                      {t.correct}C · {t.incorrect}W
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Type-wise mastery */}
      <section className="grid gap-4 md:grid-cols-3">
        {aggregates.typeStats.map((t) => {
          const att = t.correct + t.incorrect;
          const acc = att > 0 ? (t.correct / att) * 100 : null;
          return (
            <div key={t.type} className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
              <div className="flex items-center justify-between">
                <span className="rounded-md bg-blue-50 px-2.5 py-0.5 text-xs font-bold text-blue-800">
                  {t.type}
                </span>
                <span className="text-lg font-extrabold text-slate-900 tabular-nums">
                  {acc !== null ? `${acc.toFixed(1)}%` : '—'}
                </span>
              </div>
              <div className="mt-2 flex gap-3 text-xs text-slate-600">
                <span className="text-emerald-700 font-semibold">{t.correct} Correct</span>
                <span className="text-rose-600 font-semibold">{t.incorrect} Wrong</span>
                <span>{t.unattempted} Skipped</span>
              </div>
            </div>
          );
        })}
      </section>

      {/* 2010-2026 Coverage Grid */}
      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
        <h2 className="mb-1 text-base font-bold text-slate-900">2010–2026 Paper Coverage</h2>
        <p className="mb-4 text-xs text-slate-500">
          Green indicates you have attempted that official paper at least once.
        </p>
        <div className="grid grid-cols-3 gap-2 sm:grid-cols-5 md:grid-cols-7 lg:grid-cols-9">
          {[...metadata.papers].reverse().map((p) => {
            const done = aggregates.attemptedPaperIds.includes(p.paperId);
            return (
              <div
                key={p.paperId}
                className={`rounded-lg border px-2 py-2 text-center text-[11px] font-bold ${
                  done
                    ? 'border-emerald-300 bg-emerald-50 text-emerald-800'
                    : 'border-slate-200 bg-slate-50 text-slate-500'
                }`}
              >
                {p.shortLabel}
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
