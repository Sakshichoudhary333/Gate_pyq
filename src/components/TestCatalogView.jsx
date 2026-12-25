import { useMemo, useState } from 'react';
import {
  Bookmark,
  BookOpen,
  CalendarDays,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Layers,
  Play,
  Search,
  Clock,
  AlertTriangle,
} from 'lucide-react';
import { formatMarks } from '../utils/scoring';

export default function TestCatalogView({
  initialTab = 'year',
  metadata,
  questions,
  bookmarks,
  history,
  aggregates,
  onStartPaper,
  onStartSubject,
  onStartTopic,
  onStartBookmarks,
  onStartWeakDrill,
}) {
  const [tab, setTab] = useState(initialTab);
  const [search, setSearch] = useState('');
  const [expandedSubject, setExpandedSubject] = useState(metadata.subjects[0]?.name || '');
  const [subjectSize, setSubjectSize] = useState(30);
  const [subjectUntimed, setSubjectUntimed] = useState(false);
  const [topicSize, setTopicSize] = useState(0);
  const [topicUntimed, setTopicUntimed] = useState(false);
  const [topicShuffle, setTopicShuffle] = useState(true);
  const [topicYears, setTopicYears] = useState([]);

  const paperBestMap = useMemo(() => {
    const map = {};
    for (const h of history) {
      const pid = h.meta?.paperId;
      if (!pid) continue;
      if (!map[pid] || h.summary.totalMarks > map[pid].totalMarks) {
        map[pid] = {
          totalMarks: h.summary.totalMarks,
          maxMarks: h.summary.maxMarks,
          accuracy: h.summary.accuracy,
        };
      }
    }
    return map;
  }, [history]);

  const subjectPerfMap = useMemo(() => {
    const map = {};
    for (const s of aggregates.subjectStats) map[s.subject] = s;
    return map;
  }, [aggregates.subjectStats]);

  const weakTopicSet = useMemo(
    () => new Set(aggregates.weakTopics.map((t) => t.key)),
    [aggregates.weakTopics]
  );

  const filteredPapers = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return metadata.papers;
    return metadata.papers.filter(
      (p) =>
        p.label.toLowerCase().includes(q) ||
        p.institute.toLowerCase().includes(q) ||
        String(p.year).includes(q)
    );
  }, [metadata.papers, search]);

  const filteredSubjects = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return metadata.subjects;
    return metadata.subjects
      .map((s) => {
        if (s.name.toLowerCase().includes(q) || s.code.toLowerCase().includes(q)) return s;
        const matchedTopics = s.topics.filter((t) => t.name.toLowerCase().includes(q));
        if (matchedTopics.length > 0) return { ...s, topics: matchedTopics };
        return null;
      })
      .filter(Boolean);
  }, [metadata.subjects, search]);

  const bookmarkedQuestions = useMemo(() => {
    const set = new Set(bookmarks);
    return questions.filter((q) => set.has(q.id));
  }, [questions, bookmarks]);

  const tabs = [
    { id: 'year', label: `Year-wise Papers (${metadata.totalPapers})`, icon: CalendarDays },
    { id: 'subject', label: `Subject-wise (${metadata.subjects.length})`, icon: BookOpen },
    { id: 'topic', label: 'Topic-wise Drills', icon: Layers },
    { id: 'bookmarks', label: `Bookmarks (${bookmarks.length})`, icon: Bookmark },
  ];

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">
            Test Library
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Choose an official full-length paper (3h timer), subject test, or granular topic drill.
          </p>
        </div>
        {aggregates.weakTopics.length > 0 && (
          <button
            onClick={onStartWeakDrill}
            className="inline-flex items-center gap-2 rounded-lg border border-amber-300 bg-amber-50 px-4 py-2 text-xs font-bold text-amber-900 shadow-xs transition hover:bg-amber-100"
          >
            <AlertTriangle className="h-4 w-4 text-amber-600" />
            Drill {aggregates.weakTopics.length} Weak Topic{aggregates.weakTopics.length === 1 ? '' : 's'}
          </button>
        )}
      </div>

      {/* Tabs + Search */}
      <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-3 shadow-xs lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap gap-1.5">
          {tabs.map((t) => {
            const Icon = t.icon;
            const active = tab === t.id;
            return (
              <button
                key={t.id}
                onClick={() => {
                  setTab(t.id);
                  setSearch('');
                }}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition sm:text-sm ${
                  active
                    ? 'bg-[#0B2D5C] text-white shadow-sm'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                <Icon className="h-4 w-4" />
                {t.label}
              </button>
            );
          })}
        </div>

        {tab !== 'bookmarks' && (
          <div className="relative w-full lg:w-72">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={
                tab === 'year'
                  ? 'Search year or IIT...'
                  : 'Search subject or topic...'
              }
              className="w-full rounded-lg border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:bg-white focus:outline-none"
            />
          </div>
        )}
      </div>

      {/* TAB 1: YEAR-WISE */}
      {tab === 'year' && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filteredPapers.map((p) => {
            const best = paperBestMap[p.paperId];
            return (
              <div
                key={p.paperId}
                className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 shadow-xs transition hover:border-blue-300 hover:shadow-md"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="inline-block rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-bold text-slate-700">
                        {p.year}{p.set ? ` · Set ${p.set}` : ''}
                      </span>
                      <h3 className="mt-2 text-base font-bold text-slate-900">{p.label}</h3>
                      <p className="text-xs text-slate-500">{p.institute}</p>
                    </div>
                    {best && (
                      <div className="text-right">
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
                          <CheckCircle2 className="h-3 w-3" /> Best
                        </span>
                        <div className="mt-0.5 text-sm font-bold text-slate-900 tabular-nums">
                          {formatMarks(best.totalMarks)}/{best.maxMarks}
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="mt-3.5 grid grid-cols-3 gap-2 rounded-lg bg-slate-50 p-2.5 text-center text-xs">
                    <div>
                      <div className="font-bold text-slate-900 tabular-nums">{p.types?.MCQ || 0}</div>
                      <div className="text-[10px] text-slate-500">MCQ</div>
                    </div>
                    <div>
                      <div className="font-bold text-slate-900 tabular-nums">{p.types?.MSQ || 0}</div>
                      <div className="text-[10px] text-slate-500">MSQ</div>
                    </div>
                    <div>
                      <div className="font-bold text-slate-900 tabular-nums">{p.types?.NAT || 0}</div>
                      <div className="text-[10px] text-slate-500">NAT</div>
                    </div>
                  </div>

                  <div className="mt-3 flex items-center justify-between text-[11px] text-slate-500">
                    <span className="inline-flex items-center gap-1">
                      <Clock className="h-3.5 w-3.5" /> 180 min · 100 Marks
                    </span>
                    <span>{p.gaCount} GA + {p.csCount} CS</span>
                  </div>
                </div>

                <button
                  onClick={() => onStartPaper(p)}
                  className="mt-4 inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-[#0B2D5C] py-2.5 text-xs font-semibold text-white transition hover:bg-[#103d7a]"
                >
                  <Play className="h-3.5 w-3.5" />
                  {best ? 'Re-attempt Full Mock' : 'Start 3-Hour Mock'}
                </button>
              </div>
            );
          })}
        </div>
      )}

      {/* TAB 2: SUBJECT-WISE */}
      {tab === 'subject' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-xs">
            <div className="flex flex-wrap items-center gap-3">
              <span className="font-semibold text-slate-700">Questions per test:</span>
              {[15, 25, 30, 50, 0].map((n) => (
                <button
                  key={n}
                  onClick={() => setSubjectSize(n)}
                  className={`rounded-md px-2.5 py-1 font-semibold transition ${
                    subjectSize === n
                      ? 'bg-[#0B2D5C] text-white'
                      : 'border border-slate-300 bg-white text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  {n === 0 ? 'All' : n}
                </button>
              ))}
            </div>
            <label className="flex cursor-pointer items-center gap-2 font-medium text-slate-700">
              <input
                type="checkbox"
                checked={subjectUntimed}
                onChange={(e) => setSubjectUntimed(e.target.checked)}
                className="h-3.5 w-3.5 rounded border-slate-300 text-blue-700"
              />
              Untimed practice mode
            </label>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {filteredSubjects.map((s) => {
              const perf = subjectPerfMap[s.name];
              const qCount = subjectSize === 0 ? s.questionCount : Math.min(subjectSize, s.questionCount);
              return (
                <div
                  key={s.name}
                  className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 shadow-xs transition hover:border-blue-300 hover:shadow-md"
                >
                  <div>
                    <div className="flex items-center justify-between">
                      <span className="rounded-md bg-blue-50 px-2 py-0.5 text-[11px] font-bold text-blue-800">
                        {s.code}
                      </span>
                      <span className="text-xs font-medium text-slate-500">
                        {s.questionCount} PYQs · {s.topicCount} topics
                      </span>
                    </div>
                    <h3 className="mt-2.5 text-base font-bold text-slate-900">{s.name}</h3>
                    {perf && perf.attempted > 0 ? (
                      <div className="mt-3">
                        <div className="flex items-center justify-between text-[11px]">
                          <span className="text-slate-500">Past Accuracy ({perf.attempted} attempted)</span>
                          <span
                            className={`font-bold tabular-nums ${
                              perf.accuracy >= 70
                                ? 'text-emerald-700'
                                : perf.accuracy >= 45
                                ? 'text-amber-700'
                                : 'text-rose-600'
                            }`}
                          >
                            {perf.accuracy.toFixed(0)}%
                          </span>
                        </div>
                        <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                          <div
                            className={`h-full rounded-full ${
                              perf.accuracy >= 70
                                ? 'bg-emerald-500'
                                : perf.accuracy >= 45
                                ? 'bg-amber-500'
                                : 'bg-rose-500'
                            }`}
                            style={{ width: `${Math.min(100, perf.accuracy)}%` }}
                          />
                        </div>
                      </div>
                    ) : (
                      <p className="mt-2 text-xs text-slate-500">Not attempted yet</p>
                    )}
                  </div>
                  <div className="mt-4 flex gap-2">
                    <button
                      onClick={() =>
                        onStartSubject(s.name, { maxQuestions: subjectSize, shuffle: true, untimed: subjectUntimed })
                      }
                      className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-[#0B2D5C] py-2 text-xs font-semibold text-white hover:bg-[#103d7a]"
                    >
                      <Play className="h-3.5 w-3.5" />
                      Start ({qCount} Qs)
                    </button>
                    <button
                      onClick={() => {
                        setTab('topic');
                        setExpandedSubject(s.name);
                      }}
                      className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      Topics
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 3: TOPIC-WISE */}
      {tab === 'topic' && (
        <div className="space-y-4">
          {/* Topic-wise configuration */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-xs">
            <div className="flex flex-wrap items-center gap-3">
              <span className="font-semibold text-slate-700">Questions per topic:</span>
              {[5, 10, 15, 20, 0].map((n) => (
                <button
                  key={n}
                  onClick={() => setTopicSize(n)}
                  className={`rounded-md px-2.5 py-1 font-semibold transition ${
                    topicSize === n
                      ? 'bg-[#0B2D5C] text-white'
                      : 'border border-slate-300 bg-white text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  {n === 0 ? 'All' : n}
                </button>
              ))}
            </div>
            <div className="flex flex-wrap items-center gap-4">
              <label className="flex cursor-pointer items-center gap-2 font-medium text-slate-700">
                <input
                  type="checkbox"
                  checked={topicUntimed}
                  onChange={(e) => setTopicUntimed(e.target.checked)}
                  className="h-3.5 w-3.5 rounded border-slate-300 text-blue-700"
                />
                Untimed
              </label>
              <label className="flex cursor-pointer items-center gap-2 font-medium text-slate-700">
                <input
                  type="checkbox"
                  checked={topicShuffle}
                  onChange={(e) => setTopicShuffle(e.target.checked)}
                  className="h-3.5 w-3.5 rounded border-slate-300 text-blue-700"
                />
                Shuffle
              </label>
            </div>
          </div>

          <div className="space-y-3">
            {filteredSubjects.map((s) => {
              const isOpen = expandedSubject === s.name || search.trim().length > 0;
              return (
                <div
                  key={s.name}
                  className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs"
                >
                  <button
                    onClick={() => setExpandedSubject(isOpen ? '' : s.name)}
                    className="flex w-full items-center justify-between px-5 py-4 text-left transition hover:bg-slate-50"
                  >
                    <div className="flex items-center gap-3">
                      <span className="rounded-md bg-blue-50 px-2 py-0.5 text-xs font-bold text-blue-800">
                        {s.code}
                      </span>
                      <div>
                        <div className="font-bold text-slate-900">{s.name}</div>
                        <div className="text-xs text-slate-500">
                          {s.topics.length} topics · {s.questionCount} verified PYQs
                        </div>
                      </div>
                    </div>
                    {isOpen ? (
                      <ChevronDown className="h-5 w-5 text-slate-400" />
                    ) : (
                      <ChevronRight className="h-5 w-5 text-slate-400" />
                    )}
                  </button>
                  {isOpen && (
                    <div className="grid gap-2.5 border-t border-slate-100 bg-slate-50/70 p-4 sm:grid-cols-2 lg:grid-cols-3">
                      {s.topics.map((tp) => {
                        const isWeak = weakTopicSet.has(`${s.name}::${tp.name}`);
                        const qCount = topicSize === 0 ? tp.count : Math.min(topicSize, tp.count);
                        return (
                          <button
                            key={tp.name}
                            onClick={() => onStartTopic(s.name, tp.name, { maxQuestions: topicSize, shuffle: topicShuffle, untimed: topicUntimed })}
                            className={`flex items-center justify-between gap-2 rounded-lg border bg-white px-3.5 py-2.5 text-left text-xs transition hover:shadow-xs ${
                              isWeak
                                ? 'border-amber-300 hover:border-amber-400'
                                : 'border-slate-200 hover:border-blue-300'
                            }`}
                          >
                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5 font-semibold text-slate-900">
                                <span className="truncate">{tp.name}</span>
                                {isWeak && (
                                  <span className="shrink-0 rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold text-amber-800">
                                    Weak
                                  </span>
                                )}
                              </div>
                              <div className="text-[11px] text-slate-500">{tp.count} PYQ{tp.count === 1 ? '' : 's'}</div>
                            </div>
                            <Play className="h-3.5 w-3.5 shrink-0 text-blue-600" />
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 4: BOOKMARKS */}
      {tab === 'bookmarks' && (
        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs">
          {bookmarkedQuestions.length === 0 ? (
            <div className="py-12 text-center">
              <Bookmark className="mx-auto h-10 w-10 text-slate-300" />
              <h3 className="mt-3 text-base font-bold text-slate-900">No Bookmarked Questions Yet</h3>
              <p className="mt-1 text-sm text-slate-500">
                Bookmark tricky PYQs during an exam or post-test review to build your personal revision deck.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="text-base font-bold text-slate-900">
                    {bookmarkedQuestions.length} Saved PYQ{bookmarkedQuestions.length === 1 ? '' : 's'}
                  </h3>
                  <p className="text-xs text-slate-500">
                    Re-test yourself on your saved questions with official marking.
                  </p>
                </div>
                <button
                  onClick={onStartBookmarks}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#0B2D5C] px-4 py-2 text-xs font-semibold text-white hover:bg-[#103d7a]"
                >
                  <Play className="h-3.5 w-3.5" />
                  Practice All Bookmarked
                </button>
              </div>
              <div className="divide-y divide-slate-100">
                {bookmarkedQuestions.map((q) => (
                  <div key={q.id} className="flex items-center justify-between gap-3 py-3 text-sm">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded bg-blue-50 px-2 py-0.5 text-[11px] font-bold text-blue-800">
                          {q.year}{q.set ? ` Set ${q.set}` : ''} Q.{q.originalNumber}
                        </span>
                        <span className="rounded bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-700">
                          {q.subject}
                        </span>
                        <span className="text-[11px] text-slate-500">
                          {q.type} · {q.marks}M
                        </span>
                      </div>
                      <p className="mt-1 truncate text-xs text-slate-600">
                        {q.text.replace(/<[^>]+>/g, ' ').replace(/\$/g, '')}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
