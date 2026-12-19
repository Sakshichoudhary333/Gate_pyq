import {
  ArrowRight,
  Award,
  BookOpen,
  CalendarDays,
  CheckCircle2,
  Clock,
  Layers,
  Play,
  SlidersHorizontal,
  Star,
  Target,
  TrendingUp,
  AlertTriangle,
  Bookmark,
} from 'lucide-react';
import { formatMarks } from '../utils/scoring';

export default function HomeView({
  metadata,
  history,
  aggregates,
  bookmarksCount,
  importantCount,
  inProgress,
  onResume,
  onDiscardInProgress,
  onNavigate,
  onQuickStartPaper,
  onStartWeakDrill,
}) {
  const latestPapers = metadata.papers.slice(0, 6);

  return (
    <div className="mx-auto max-w-7xl space-y-8 px-4 py-8 sm:px-6 lg:px-8">
      {/* Resume in-progress banner */}
      {inProgress && (
        <div className="flex flex-col gap-4 rounded-2xl border border-amber-300 bg-gradient-to-r from-amber-50 to-orange-50 p-5 shadow-sm sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-amber-500 text-white">
              <Clock className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="rounded-full bg-amber-200 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-amber-900">
                  In Progress
                </span>
                <h3 className="font-bold text-slate-900">{inProgress.title}</h3>
              </div>
              <p className="mt-0.5 text-sm text-amber-900/80">
                {Object.keys(inProgress.responses || {}).length} of {inProgress.questionIds?.length || 0} answered · Auto-saved locally
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={onDiscardInProgress}
              className="rounded-lg border border-amber-300 bg-white px-3.5 py-2 text-xs font-semibold text-amber-900 hover:bg-amber-100"
            >
              Discard
            </button>
            <button
              onClick={onResume}
              className="inline-flex items-center gap-1.5 rounded-lg bg-amber-600 px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-amber-700"
            >
              <Play className="h-3.5 w-3.5" />
              Resume Test
            </button>
          </div>
        </div>
      )}

      {/* Hero Section */}
      <section className="relative overflow-hidden rounded-2xl bg-[#0B2D5C] text-white shadow-xl">
        <div className="absolute inset-0 opacity-15">
          <div className="absolute -right-24 -top-24 h-80 w-80 rounded-full bg-blue-400 blur-3xl" />
          <div className="absolute -bottom-24 -left-24 h-80 w-80 rounded-full bg-cyan-400 blur-3xl" />
        </div>
        <div className="relative grid gap-8 p-7 sm:p-10 lg:grid-cols-12 lg:items-center">
          <div className="space-y-5 lg:col-span-7">
            <div className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1 text-xs font-medium text-blue-100">
              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-300" />
              Verified Official Papers · Zero AI-Generated Questions
            </div>
            <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl lg:text-[2.6rem] lg:leading-[1.12]">
              GATE CSE PYQ Test Platform{' '}
              <span className="text-sky-300">(2010–2026)</span>
            </h1>
            <p className="max-w-2xl text-sm leading-relaxed text-blue-100 sm:text-base">
              Practice every real GATE Computer Science paper from 2010 to 2026 in an authentic TCS iON-style exam interface—complete with official negative marking, MCQ/MSQ/NAT virtual keypad, 3-hour timer, scientific calculator, and weak-topic analytics.
            </p>
            <div className="flex flex-wrap gap-3 pt-1">
              <button
                onClick={() => onNavigate('tests', 'year')}
                className="inline-flex items-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-bold text-[#0B2D5C] shadow-md transition hover:bg-blue-50"
              >
                <CalendarDays className="h-4 w-4" />
                Attempt Full Mock (3h)
              </button>
              <button
                onClick={() => onNavigate('tests', 'subject')}
                className="inline-flex items-center gap-2 rounded-xl border border-white/25 bg-white/10 px-5 py-3 text-sm font-semibold text-white transition hover:bg-white/20"
              >
                <BookOpen className="h-4 w-4" />
                Subject-wise Practice
              </button>
              <button
                onClick={() => onNavigate('custom')}
                className="inline-flex items-center gap-2 rounded-xl border border-white/25 bg-transparent px-4 py-3 text-sm font-semibold text-blue-100 transition hover:bg-white/10 hover:text-white"
              >
                <SlidersHorizontal className="h-4 w-4" />
                Custom Test
              </button>
            </div>
          </div>

          {/* Dataset Audit Summary Card */}
          <div className="lg:col-span-5">
            <div className="grid grid-cols-2 gap-3 rounded-2xl border border-white/15 bg-white/10 p-4 backdrop-blur-sm">
              <div className="rounded-xl bg-white/10 p-4">
                <div className="text-3xl font-extrabold tabular-nums">{metadata.totalQuestions.toLocaleString()}</div>
                <div className="mt-1 text-xs font-medium text-blue-100">Verified PYQs</div>
              </div>
              <div className="rounded-xl bg-white/10 p-4">
                <div className="text-3xl font-extrabold tabular-nums">{metadata.totalPapers}</div>
                <div className="mt-1 text-xs font-medium text-blue-100">Complete 65-Q Papers</div>
              </div>
              <div className="rounded-xl bg-white/10 p-3.5">
                <div className="flex items-center justify-between text-xs font-semibold text-sky-200">
                  <span>MCQ</span>
                  <span className="tabular-nums">{metadata.types?.MCQ || 0}</span>
                </div>
                <div className="mt-1 flex items-center justify-between text-xs font-semibold text-purple-200">
                  <span>MSQ</span>
                  <span className="tabular-nums">{metadata.types?.MSQ || 0}</span>
                </div>
                <div className="mt-1 flex items-center justify-between text-xs font-semibold text-emerald-200">
                  <span>NAT</span>
                  <span className="tabular-nums">{metadata.types?.NAT || 0}</span>
                </div>
              </div>
              <div className="rounded-xl bg-white/10 p-3.5">
                <div className="text-xl font-bold tabular-nums">{metadata.subjects.length}</div>
                <div className="mt-0.5 text-xs font-medium text-blue-100">Core Subjects</div>
                <div className="mt-2 text-[11px] text-emerald-300">
                  {metadata.gateOverflowLinksCount.toLocaleString()} GO solution links
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Personal Progress Snapshot */}
      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">Tests Taken</span>
            <Award className="h-4 w-4 text-blue-600" />
          </div>
          <div className="mt-2 text-2xl font-bold text-slate-900 tabular-nums">{aggregates.totalTests}</div>
          <p className="mt-1 text-xs text-slate-500">
            {aggregates.attemptedPaperIds.length} of {metadata.totalPapers} full papers attempted
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">Overall Accuracy</span>
            <Target className="h-4 w-4 text-emerald-600" />
          </div>
          <div className="mt-2 text-2xl font-bold text-slate-900 tabular-nums">
            {aggregates.totalAttempted > 0 ? `${aggregates.overallAccuracy.toFixed(1)}%` : '—'}
          </div>
          <p className="mt-1 text-xs text-slate-500">
            {aggregates.totalCorrect} correct · {aggregates.totalIncorrect} wrong
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">Weak Topics</span>
            <AlertTriangle className="h-4 w-4 text-amber-500" />
          </div>
          <div className="mt-2 text-2xl font-bold text-slate-900 tabular-nums">
            {aggregates.weakTopics.length}
          </div>
          <p className="mt-1 text-xs text-slate-500">
            {aggregates.weakTopics.length > 0 ? (
              <button
                onClick={onStartWeakDrill}
                className="font-semibold text-blue-700 hover:underline"
              >
                Drill weak topics now →
              </button>
            ) : (
              'Take a test to detect weak areas'
            )}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">Saved Bookmarks</span>
            <Bookmark className="h-4 w-4 text-purple-600" />
          </div>
          <div className="mt-2 text-2xl font-bold text-slate-900 tabular-nums">{bookmarksCount}</div>
          <p className="mt-1 text-xs text-slate-500">
            <button
              onClick={() => onNavigate('tests', 'bookmarks')}
              className="font-semibold text-blue-700 hover:underline"
            >
              Review saved PYQs →
            </button>
          </p>
        </div>

        <div className="rounded-xl border border-amber-200 bg-amber-50 p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wide text-amber-800">Important Questions</span>
            <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
          </div>
          <div className="mt-2 text-2xl font-bold text-amber-900 tabular-nums">{importantCount}</div>
          <p className="mt-1 text-xs text-amber-800">
            <button
              onClick={() => onNavigate('important')}
              className="font-semibold hover:underline"
            >
              Revise important PYQs →
            </button>
          </p>
        </div>
      </section>

      {/* Latest Official Papers Grid */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-bold text-slate-900">Recent Official Papers</h2>
            <p className="text-xs text-slate-500 sm:text-sm">
              Full 65-question, 100-mark papers with 3-hour countdown timer and official negative marking
            </p>
          </div>
          <button
            onClick={() => onNavigate('tests', 'year')}
            className="inline-flex items-center gap-1 text-sm font-semibold text-blue-700 hover:text-blue-800"
          >
            All {metadata.totalPapers} Papers
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {latestPapers.map((p) => {
            const done = aggregates.attemptedPaperIds.includes(p.paperId);
            return (
              <div
                key={p.paperId}
                className="group flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 shadow-xs transition hover:border-blue-300 hover:shadow-md"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="rounded-md bg-blue-50 px-2.5 py-1 text-xs font-bold text-blue-800">
                      {p.year}{p.set ? ` · Set ${p.set}` : ''}
                    </span>
                    {done ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700">
                        <CheckCircle2 className="h-3 w-3" /> Attempted
                      </span>
                    ) : p.inlineSolutions >= 60 ? (
                      <span className="rounded-full bg-indigo-50 px-2 py-0.5 text-[11px] font-semibold text-indigo-700">
                        Detailed Solutions
                      </span>
                    ) : null}
                  </div>
                  <h3 className="mt-3 text-base font-bold text-slate-900">{p.label}</h3>
                  <p className="mt-0.5 text-xs text-slate-500">Organized by {p.institute}</p>
                  <div className="mt-3 flex flex-wrap gap-1.5 text-[11px] font-medium text-slate-600">
                    <span className="rounded bg-slate-100 px-2 py-0.5">{p.types?.MCQ || 0} MCQ</span>
                    <span className="rounded bg-slate-100 px-2 py-0.5">{p.types?.MSQ || 0} MSQ</span>
                    <span className="rounded bg-slate-100 px-2 py-0.5">{p.types?.NAT || 0} NAT</span>
                    <span className="rounded bg-slate-100 px-2 py-0.5">{p.totalMarks} Marks</span>
                  </div>
                </div>
                <button
                  onClick={() => onQuickStartPaper(p)}
                  className="mt-4 inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-blue-200 bg-blue-50/70 py-2 text-xs font-semibold text-blue-800 transition group-hover:bg-[#0B2D5C] group-hover:text-white group-hover:border-[#0B2D5C]"
                >
                  <Play className="h-3.5 w-3.5" />
                  Start 3-Hour Mock
                </button>
              </div>
            );
          })}
        </div>
      </section>

      {/* Practice Modes */}
      <section className="grid gap-4 md:grid-cols-3">
        <button
          onClick={() => onNavigate('tests', 'subject')}
          className="flex flex-col items-start rounded-xl border border-slate-200 bg-white p-5 text-left transition hover:border-blue-300 hover:shadow-md"
        >
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-100 text-blue-700">
            <BookOpen className="h-5 w-5" />
          </div>
          <h3 className="mt-3 font-bold text-slate-900">Subject-wise Tests</h3>
          <p className="mt-1 text-xs leading-relaxed text-slate-600">
            Master Operating Systems, Algorithms, CN, DBMS, TOC, COA, Digital Logic, Discrete Math &amp; more with focused tests.
          </p>
        </button>

        <button
          onClick={() => onNavigate('tests', 'topic')}
          className="flex flex-col items-start rounded-xl border border-slate-200 bg-white p-5 text-left transition hover:border-indigo-300 hover:shadow-md"
        >
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-indigo-100 text-indigo-700">
            <Layers className="h-5 w-5" />
          </div>
          <h3 className="mt-3 font-bold text-slate-900">Topic-wise Drills</h3>
          <p className="mt-1 text-xs leading-relaxed text-slate-600">
            Drill exact GATE concepts like Paging, SQL, Regular Languages, Shortest Paths, Pipelining, or Eigenvalues across 17 years.
          </p>
        </button>

        <button
          onClick={() => onNavigate('analytics')}
          className="flex flex-col items-start rounded-xl border border-slate-200 bg-white p-5 text-left transition hover:border-emerald-300 hover:shadow-md"
        >
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-emerald-100 text-emerald-700">
            <TrendingUp className="h-5 w-5" />
          </div>
          <h3 className="mt-3 font-bold text-slate-900">Weak Topic Analytics</h3>
          <p className="mt-1 text-xs leading-relaxed text-slate-600">
            Track score trends, MCQ negative marks lost, subject-wise mastery, and launch one-click drills for weak topics.
          </p>
        </button>
      </section>

      {/* Recent Attempts snippet if history exists */}
      {history.length > 0 && (
        <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-900">Recent Test Attempts</h2>
            <button
              onClick={() => onNavigate('history')}
              className="text-xs font-semibold text-blue-700 hover:underline"
            >
              View full history →
            </button>
          </div>
          <div className="divide-y divide-slate-100">
            {history.slice(0, 4).map((h) => (
              <div key={h.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-sm">
                <div>
                  <div className="font-semibold text-slate-900">{h.title}</div>
                  <div className="text-xs text-slate-500">
                    {new Date(h.completedAt).toLocaleString('en-IN', {
                      day: 'numeric',
                      month: 'short',
                      year: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </div>
                </div>
                <div className="flex items-center gap-4 text-xs tabular-nums">
                  <span className="font-bold text-slate-900">
                    {formatMarks(h.summary.totalMarks)} / {h.summary.maxMarks}
                  </span>
                  <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 font-semibold text-emerald-700">
                    {h.summary.accuracy.toFixed(1)}% Acc
                  </span>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
