import { useMemo, useState } from 'react';
import {
  Star,
  Trash2,
  Play,
  FileText,
  CheckCircle2,
  Circle,
  Filter,
  Search,
  BookOpen,
  StickyNote,
  X,
  Save,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  RefreshCw,
  AlertTriangle,
} from 'lucide-react';
import RichContent from './RichContent';
import { formatAnswerLabel } from '../utils/scoring';
import { saveImportantNote } from '../utils/storage';

export default function ImportantView({
  questions,
  important,
  importantNotes,
  revised,
  onToggleImportant,
  onRemoveImportant,
  onSetNotes,
  onMarkRevised,
  onUnmarkRevised,
  onStartRevisionTest,
  onNavigate,
}) {
  const [filterSubject, setFilterSubject] = useState('ALL');
  const [filterRevised, setFilterRevised] = useState('all'); // all | pending | done
  const [filterYear, setFilterYear] = useState('ALL');
  const [search, setSearch] = useState('');
  const [expandedId, setExpandedId] = useState(null);
  const [editingNoteId, setEditingNoteId] = useState(null);
  const [noteText, setNoteText] = useState('');
  const [sortBy, setSortBy] = useState('year-desc'); // year-desc | year-asc | subject | topic

  const importantSet = useMemo(() => new Set(important), [important]);
  const revisedSet = useMemo(() => new Set(revised), [revised]);

  // Build the list of important question objects
  const importantQuestions = useMemo(() => {
    const idSet = new Set(important);
    return questions.filter((q) => idSet.has(q.id));
  }, [questions, important]);

  // Gather unique subjects and years for filters
  const subjects = useMemo(
    () => [...new Set(importantQuestions.map((q) => q.subject))].sort(),
    [importantQuestions]
  );
  const years = useMemo(
    () => [...new Set(importantQuestions.map((q) => q.year))].sort((a, b) => b - a),
    [importantQuestions]
  );

  const pendingCount = useMemo(
    () => importantQuestions.filter((q) => !revisedSet.has(q.id)).length,
    [importantQuestions, revisedSet]
  );
  const revisedCount = importantQuestions.length - pendingCount;

  // Sort + filter
  const filtered = useMemo(() => {
    let list = [...importantQuestions];

    if (filterSubject !== 'ALL') list = list.filter((q) => q.subject === filterSubject);
    if (filterYear !== 'ALL') list = list.filter((q) => q.year === Number(filterYear));
    if (filterRevised === 'pending') list = list.filter((q) => !revisedSet.has(q.id));
    if (filterRevised === 'done') list = list.filter((q) => revisedSet.has(q.id));
    if (search.trim()) {
      const s = search.trim().toLowerCase();
      list = list.filter(
        (q) =>
          q.subject.toLowerCase().includes(s) ||
          q.topic.toLowerCase().includes(s) ||
          String(q.year).includes(s)
      );
    }

    list.sort((a, b) => {
      if (sortBy === 'year-desc') return b.year - a.year || a.originalNumber - b.originalNumber;
      if (sortBy === 'year-asc') return a.year - b.year || a.originalNumber - b.originalNumber;
      if (sortBy === 'subject') return a.subject.localeCompare(b.subject) || b.year - a.year;
      if (sortBy === 'topic') return a.topic.localeCompare(b.topic) || b.year - a.year;
      return 0;
    });

    return list;
  }, [importantQuestions, filterSubject, filterYear, filterRevised, search, sortBy, revisedSet]);

  // Group by subject for the subject-overview panel
  const bySubject = useMemo(() => {
    const map = {};
    for (const q of importantQuestions) {
      if (!map[q.subject]) map[q.subject] = { total: 0, revised: 0 };
      map[q.subject].total++;
      if (revisedSet.has(q.id)) map[q.subject].revised++;
    }
    return Object.entries(map)
      .sort((a, b) => b[1].total - a[1].total)
      .map(([subject, counts]) => ({ subject, ...counts }));
  }, [importantQuestions, revisedSet]);

  const handleSaveNote = (qid) => {
    const updated = saveImportantNote(qid, noteText);
    onSetNotes(updated);
    setEditingNoteId(null);
    setNoteText('');
  };

  const handleStartNote = (qid) => {
    setEditingNoteId(qid);
    setNoteText(importantNotes[qid] || '');
  };

  if (importantQuestions.length === 0) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-16 sm:px-6 lg:px-8 text-center space-y-6">
        <div className="flex justify-center">
          <div className="flex h-20 w-20 items-center justify-center rounded-full bg-amber-100">
            <Star className="h-10 w-10 text-amber-500" />
          </div>
        </div>
        <div>
          <h2 className="text-2xl font-extrabold text-slate-900">No Important Questions Yet</h2>
          <p className="mt-2 text-sm text-slate-500 max-w-md mx-auto">
            Mark questions as important during a test or from the test report using the ⭐ button.
            They will all appear here, organized by subject and topic.
          </p>
        </div>
        <div className="flex flex-wrap justify-center gap-3">
          <button
            onClick={() => onNavigate('tests', 'year')}
            className="inline-flex items-center gap-2 rounded-xl bg-[#0B2D5C] px-5 py-3 text-sm font-bold text-white shadow-sm hover:bg-[#103d7a]"
          >
            <BookOpen className="h-4 w-4" />
            Start a Test
          </button>
          <button
            onClick={() => onNavigate('history')}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-5 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            <FileText className="h-4 w-4" />
            View Past Reports
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      {/* Page Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-extrabold text-slate-900">
            <Star className="h-6 w-6 fill-amber-400 text-amber-400" />
            Important Questions
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            {importantQuestions.length} saved · {revisedCount} revised · {pendingCount} pending
          </p>
        </div>
        <button
          onClick={() => onStartRevisionTest(important)}
          disabled={importantQuestions.length === 0}
          className="inline-flex items-center gap-2 rounded-xl bg-amber-600 px-5 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-amber-700 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <Play className="h-4 w-4" />
          Start Revision Test ({importantQuestions.length} Qs)
        </button>
      </div>

      {/* Stats Row */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-4">
          <div className="text-2xl font-extrabold text-amber-900 tabular-nums">
            {importantQuestions.length}
          </div>
          <div className="mt-0.5 text-xs font-semibold text-amber-700">Total Important</div>
        </div>
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4">
          <div className="text-2xl font-extrabold text-emerald-900 tabular-nums">{revisedCount}</div>
          <div className="mt-0.5 text-xs font-semibold text-emerald-700">Revised</div>
        </div>
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-4">
          <div className="text-2xl font-extrabold text-rose-900 tabular-nums">{pendingCount}</div>
          <div className="mt-0.5 text-xs font-semibold text-rose-700">Pending Revision</div>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <div className="text-2xl font-extrabold text-slate-900 tabular-nums">
            {importantQuestions.length > 0
              ? Math.round((revisedCount / importantQuestions.length) * 100)
              : 0}
            %
          </div>
          <div className="mt-0.5 text-xs font-semibold text-slate-600">Revision Progress</div>
          <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-200">
            <div
              className="h-full rounded-full bg-emerald-500 transition-all"
              style={{
                width: `${importantQuestions.length > 0 ? (revisedCount / importantQuestions.length) * 100 : 0}%`,
              }}
            />
          </div>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Subject Overview Sidebar */}
        <aside className="lg:col-span-3">
          <div className="sticky top-20 space-y-3">
            <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
              <h3 className="mb-3 text-sm font-bold text-slate-900">By Subject</h3>
              <div className="space-y-2">
                {bySubject.map(({ subject, total, revised: rev }) => (
                  <button
                    key={subject}
                    onClick={() =>
                      setFilterSubject((s) => (s === subject ? 'ALL' : subject))
                    }
                    className={`w-full rounded-lg px-3 py-2.5 text-left text-xs transition ${
                      filterSubject === subject
                        ? 'bg-amber-100 border border-amber-300'
                        : 'hover:bg-slate-50 border border-transparent'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-slate-900 truncate">{subject}</span>
                      <span className="shrink-0 font-bold text-slate-700 tabular-nums ml-2">
                        {total}
                      </span>
                    </div>
                    <div className="mt-1.5 h-1 w-full overflow-hidden rounded-full bg-slate-200">
                      <div
                        className="h-full rounded-full bg-emerald-500"
                        style={{ width: `${total > 0 ? (rev / total) * 100 : 0}%` }}
                      />
                    </div>
                    <div className="mt-0.5 text-[10px] text-slate-500 tabular-nums">
                      {rev}/{total} revised
                    </div>
                  </button>
                ))}
              </div>
            </div>

            {pendingCount > 0 && (
              <button
                onClick={() => onStartRevisionTest(important.filter((id) => !revisedSet.has(id)))}
                className="w-full inline-flex items-center justify-center gap-2 rounded-xl border border-rose-300 bg-rose-50 px-4 py-2.5 text-xs font-bold text-rose-800 transition hover:bg-rose-100"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                Revise Pending ({pendingCount})
              </button>
            )}
          </div>
        </aside>

        {/* Main Question List */}
        <div className="lg:col-span-9 space-y-4">
          {/* Filters */}
          <div className="flex flex-wrap items-center gap-2 rounded-xl border border-slate-200 bg-white p-3 shadow-xs">
            <div className="relative">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search subject or topic…"
                className="rounded-lg border border-slate-200 bg-slate-50 py-1.5 pl-7 pr-3 text-xs text-slate-700 w-44 focus:outline-none focus:border-blue-400"
              />
            </div>

            <select
              value={filterSubject}
              onChange={(e) => setFilterSubject(e.target.value)}
              className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700"
            >
              <option value="ALL">All Subjects</option>
              {subjects.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>

            <select
              value={filterYear}
              onChange={(e) => setFilterYear(e.target.value)}
              className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700"
            >
              <option value="ALL">All Years</option>
              {years.map((y) => (
                <option key={y} value={y}>{y}</option>
              ))}
            </select>

            <div className="flex items-center gap-1">
              {[
                { id: 'all', label: 'All' },
                { id: 'pending', label: 'Pending' },
                { id: 'done', label: 'Revised' },
              ].map((f) => (
                <button
                  key={f.id}
                  onClick={() => setFilterRevised(f.id)}
                  className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold transition ${
                    filterRevised === f.id
                      ? 'bg-[#0B2D5C] text-white'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>

            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="ml-auto rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700"
            >
              <option value="year-desc">Year (Newest)</option>
              <option value="year-asc">Year (Oldest)</option>
              <option value="subject">Subject A–Z</option>
              <option value="topic">Topic A–Z</option>
            </select>
          </div>

          <div className="text-xs text-slate-500 px-1">
            Showing {filtered.length} of {importantQuestions.length} questions
          </div>

          {filtered.length === 0 && (
            <div className="rounded-xl border border-slate-200 bg-white p-10 text-center shadow-xs">
              <AlertTriangle className="mx-auto h-8 w-8 text-slate-300" />
              <p className="mt-2 text-sm font-semibold text-slate-600">No questions match the current filters.</p>
            </div>
          )}

          <div className="space-y-3">
            {filtered.map((q, listIdx) => {
              const isRevised = revisedSet.has(q.id);
              const note = importantNotes[q.id];
              const isExpanded = expandedId === q.id;
              const isEditingNote = editingNoteId === q.id;

              return (
                <article
                  key={q.id}
                  className={`overflow-hidden rounded-xl border bg-white shadow-xs transition ${
                    isRevised ? 'border-emerald-200' : 'border-slate-200'
                  }`}
                >
                  {/* Card Header */}
                  <div
                    className={`flex flex-wrap items-center justify-between gap-2 px-4 py-3 ${
                      isRevised ? 'bg-emerald-50/60' : 'bg-slate-50'
                    }`}
                  >
                    <div className="flex flex-wrap items-center gap-2 text-xs min-w-0">
                      {/* Revised indicator */}
                      <button
                        onClick={() => isRevised ? onUnmarkRevised(q.id) : onMarkRevised(q.id)}
                        className={`flex items-center gap-1 rounded-full px-2.5 py-1 font-bold transition ${
                          isRevised
                            ? 'bg-emerald-100 text-emerald-800 hover:bg-emerald-200'
                            : 'bg-slate-200 text-slate-600 hover:bg-slate-300'
                        }`}
                        title={isRevised ? 'Mark as pending' : 'Mark as revised'}
                      >
                        {isRevised ? (
                          <CheckCircle2 className="h-3.5 w-3.5" />
                        ) : (
                          <Circle className="h-3.5 w-3.5" />
                        )}
                        {isRevised ? 'Revised' : 'Pending'}
                      </button>

                      <span className="font-extrabold text-slate-500">#{listIdx + 1}</span>
                      <span className="rounded bg-blue-100 px-2 py-0.5 font-bold text-blue-900">
                        {q.type} · {q.marks}M
                      </span>
                      <span className="rounded bg-white px-2 py-0.5 font-semibold text-slate-700 border border-slate-200">
                        GATE {q.year}{q.set ? ` Set ${q.set}` : ''} · Q.{q.originalNumber}
                      </span>
                      <span className="text-slate-600 truncate">
                        {q.subject} ›{' '}
                        <span className="font-medium text-slate-800">{q.topic}</span>
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      {/* Note button */}
                      <button
                        onClick={() => handleStartNote(q.id)}
                        className={`inline-flex items-center gap-1 rounded-md border px-2 py-1 text-xs font-semibold transition ${
                          note
                            ? 'border-indigo-300 bg-indigo-50 text-indigo-700 hover:bg-indigo-100'
                            : 'border-slate-200 bg-white text-slate-500 hover:bg-slate-100'
                        }`}
                        title="Add / edit note"
                      >
                        <StickyNote className="h-3.5 w-3.5" />
                        <span className="hidden sm:inline">{note ? 'Edit Note' : 'Add Note'}</span>
                      </button>

                      {/* Expand button */}
                      <button
                        onClick={() => setExpandedId(isExpanded ? null : q.id)}
                        className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2 py-1 text-xs font-semibold text-slate-600 hover:bg-slate-100 transition"
                        title={isExpanded ? 'Collapse' : 'View question'}
                      >
                        {isExpanded ? (
                          <ChevronUp className="h-3.5 w-3.5" />
                        ) : (
                          <ChevronDown className="h-3.5 w-3.5" />
                        )}
                        <span className="hidden sm:inline">{isExpanded ? 'Collapse' : 'View'}</span>
                      </button>

                      {/* Star / remove */}
                      <button
                        onClick={() => onRemoveImportant(q.id)}
                        className="inline-flex items-center gap-1 rounded-md border border-rose-200 bg-rose-50 px-2 py-1 text-xs font-semibold text-rose-700 hover:bg-rose-100 transition"
                        title="Remove from important"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        <span className="hidden sm:inline">Remove</span>
                      </button>
                    </div>
                  </div>

                  {/* Inline Note Editor */}
                  {isEditingNote && (
                    <div className="border-b border-indigo-100 bg-indigo-50/60 px-4 py-3 space-y-2">
                      <label className="text-xs font-bold text-indigo-900">Personal Note</label>
                      <textarea
                        value={noteText}
                        onChange={(e) => setNoteText(e.target.value)}
                        placeholder="Add your revision notes, mnemonics, formulas…"
                        rows={3}
                        className="w-full rounded-lg border border-indigo-300 bg-white px-3 py-2 text-xs text-slate-800 focus:outline-none focus:border-indigo-500 resize-none"
                      />
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => handleSaveNote(q.id)}
                          className="inline-flex items-center gap-1 rounded-md bg-indigo-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-indigo-700"
                        >
                          <Save className="h-3 w-3" />
                          Save Note
                        </button>
                        <button
                          onClick={() => {
                            setEditingNoteId(null);
                            setNoteText('');
                          }}
                          className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-100"
                        >
                          <X className="h-3 w-3" />
                          Cancel
                        </button>
                        {note && (
                          <button
                            onClick={() => {
                              handleSaveNote(q.id); // saving empty will delete
                              setNoteText('');
                            }}
                            className="ml-auto inline-flex items-center gap-1 text-xs font-semibold text-rose-600 hover:underline"
                          >
                            <Trash2 className="h-3 w-3" />
                            Delete note
                          </button>
                        )}
                      </div>
                    </div>
                  )}

                  {/* Saved Note Display */}
                  {note && !isEditingNote && (
                    <div className="border-b border-indigo-100 bg-indigo-50/40 px-4 py-2.5">
                      <div className="flex items-start gap-2">
                        <StickyNote className="mt-0.5 h-3.5 w-3.5 shrink-0 text-indigo-500" />
                        <p className="text-xs text-indigo-900 leading-relaxed whitespace-pre-wrap break-words">
                          {note}
                        </p>
                      </div>
                    </div>
                  )}

                  {/* Expanded Question Body */}
                  {isExpanded && (
                    <div className="space-y-4 p-4 sm:p-5">
                      <div className="text-sm text-slate-900 sm:text-[15px]">
                        <RichContent content={q.text} />
                      </div>

                      {q.options && (
                        <div className="grid gap-2 sm:grid-cols-2">
                          {q.options.map((opt) => {
                            const isCorrect = Array.isArray(q.answer)
                              ? q.answer.includes(opt.key)
                              : String(q.answer).trim().toUpperCase() === opt.key;
                            return (
                              <div
                                key={opt.key}
                                className={`flex items-start gap-2.5 rounded-lg border px-3.5 py-2.5 text-xs sm:text-sm ${
                                  isCorrect
                                    ? 'border-emerald-400 bg-emerald-50 text-emerald-950'
                                    : 'border-slate-200 bg-white text-slate-800'
                                }`}
                              >
                                <span className="mt-0.5 font-bold">{opt.key}.</span>
                                <div className="min-w-0 flex-1">
                                  <RichContent content={opt.text} />
                                </div>
                                {isCorrect && (
                                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                                )}
                              </div>
                            );
                          })}
                        </div>
                      )}

                      <div className="flex flex-wrap items-center gap-4 rounded-lg bg-slate-50 px-4 py-2.5 text-xs sm:text-sm">
                        <div>
                          <span className="text-slate-500">Official Answer: </span>
                          <span className="font-bold text-emerald-700">{formatAnswerLabel(q)}</span>
                        </div>
                        {q.sourceUrl && (
                          <a
                            href={q.sourceUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-xs font-semibold text-blue-700 hover:underline"
                          >
                            GATE Overflow Discussion
                            <ExternalLink className="h-3 w-3" />
                          </a>
                        )}
                      </div>

                      {q.explanation && (
                        <div className="rounded-lg border border-blue-100 bg-blue-50/60 p-4 text-xs sm:text-sm text-slate-800">
                          <div className="mb-1.5 font-bold text-blue-950">Explanation</div>
                          <RichContent content={q.explanation} />
                        </div>
                      )}
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
