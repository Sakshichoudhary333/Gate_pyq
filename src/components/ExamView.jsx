import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Bookmark,
  Calculator,
  ChevronLeft,
  ChevronRight,
  Clock,
  FileText,
  Info,
  LogOut,
  Menu,
  Send,
  Star,
  User,
  X,
  AlertTriangle,
  Delete,
} from 'lucide-react';
import RichContent from './RichContent';
import CalculatorModal from './CalculatorModal';
import InstructionsModal from './InstructionsModal';
import { isResponseAttempted } from '../utils/scoring';
import { formatTimerHMS } from '../utils/testBuilder';

const PALETTE_CLASS = {
  'not-visited': 'gate-shape-not-visited',
  'not-answered': 'gate-shape-not-answered',
  answered: 'gate-shape-answered',
  marked: 'gate-shape-marked',
  'marked-answered': 'gate-shape-marked-answered',
};

const SECTION_LABELS = {
  GA: 'General Aptitude (GA)',
  CS: 'Computer Science & IT (CS)',
};

export default function ExamView({
  session,
  bookmarks,
  onToggleBookmark,
  important,
  onToggleImportant,
  onUpdateSession,
  onSubmitExam,
  onExitExam,
}) {
  const { questions, responses, statuses, timeSpentMap, currentIndex, remainingSeconds, untimed } =
    session;

  const [showCalc, setShowCalc] = useState(false);
  const [showInstructions, setShowInstructions] = useState(false);
  const [showPaper, setShowPaper] = useState(false);
  const [showSubmitConfirm, setShowSubmitConfirm] = useState(false);
  const [showMobilePalette, setShowMobilePalette] = useState(false);
  const [activeSection, setActiveSection] = useState(
    questions[currentIndex]?.section || session.sections?.[0] || 'CS'
  );

  const sessionRef = useRef(session);
  sessionRef.current = session;
  const submittedRef = useRef(false);

  const currentQuestion = questions[currentIndex] || questions[0];

  // Keep activeSection aligned when navigating across sections
  useEffect(() => {
    if (currentQuestion?.section && currentQuestion.section !== activeSection) {
      setActiveSection(currentQuestion.section);
    }
  }, [currentQuestion?.section, activeSection]);

  // Mark initial question as visited if not-visited
  useEffect(() => {
    const q = questions[currentIndex];
    if (!q) return;
    if (!statuses[q.id] || statuses[q.id] === 'not-visited') {
      onUpdateSession({
        ...sessionRef.current,
        statuses: { ...sessionRef.current.statuses, [q.id]: 'not-answered' },
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentIndex]);

  // Countdown timer & per-question elapsed time tracker
  useEffect(() => {
    const interval = setInterval(() => {
      if (submittedRef.current) return;
      const cur = sessionRef.current;
      const q = cur.questions[cur.currentIndex];
      const nextTimeMap = {
        ...cur.timeSpentMap,
        ...(q ? { [q.id]: (cur.timeSpentMap?.[q.id] || 0) + 1 } : {}),
      };
      const nextElapsed = (cur.elapsedSeconds || 0) + 1;

      if (!cur.untimed) {
        const nextRem = Math.max(0, (cur.remainingSeconds ?? cur.durationSeconds) - 1);
        const updated = {
          ...cur,
          remainingSeconds: nextRem,
          elapsedSeconds: nextElapsed,
          timeSpentMap: nextTimeMap,
        };
        if (nextRem <= 0) {
          submittedRef.current = true;
          clearInterval(interval);
          onSubmitExam(updated, true);
          return;
        }
        onUpdateSession(updated);
      } else {
        onUpdateSession({
          ...cur,
          elapsedSeconds: nextElapsed,
          timeSpentMap: nextTimeMap,
        });
      }
    }, 1000);
    return () => clearInterval(interval);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Section groupings
  const sections = useMemo(() => {
    const uniq = [];
    for (const q of questions) {
      const s = q.section || 'CS';
      if (!uniq.includes(s)) uniq.push(s);
    }
    return uniq;
  }, [questions]);

  const sectionQuestionIndices = useMemo(() => {
    const map = {};
    sections.forEach((s) => (map[s] = []));
    questions.forEach((q, idx) => {
      const s = q.section || 'CS';
      if (!map[s]) map[s] = [];
      map[s].push(idx);
    });
    return map;
  }, [questions, sections]);

  const counts = useMemo(() => {
    const c = {
      'not-visited': 0,
      'not-answered': 0,
      answered: 0,
      marked: 0,
      'marked-answered': 0,
    };
    for (const q of questions) {
      const st = statuses[q.id] || 'not-visited';
      c[st] = (c[st] || 0) + 1;
    }
    return c;
  }, [questions, statuses]);

  const goToIndex = (targetIdx) => {
    if (targetIdx < 0 || targetIdx >= questions.length) return;
    const cur = sessionRef.current;
    const curQ = cur.questions[cur.currentIndex];
    const targetQ = cur.questions[targetIdx];
    const nextStatuses = { ...cur.statuses };
    // Ensure current question status accurately reflects response if previously not-visited
    if (curQ && (!nextStatuses[curQ.id] || nextStatuses[curQ.id] === 'not-visited')) {
      nextStatuses[curQ.id] = isResponseAttempted(curQ, cur.responses[curQ.id])
        ? 'answered'
        : 'not-answered';
    }
    if (targetQ && (!nextStatuses[targetQ.id] || nextStatuses[targetQ.id] === 'not-visited')) {
      nextStatuses[targetQ.id] = 'not-answered';
    }
    onUpdateSession({
      ...cur,
      currentIndex: targetIdx,
      statuses: nextStatuses,
    });
    setShowMobilePalette(false);
  };

  const setResponse = (question, value) => {
    const cur = sessionRef.current;
    const nextResponses = { ...cur.responses };
    const nextStatuses = { ...cur.statuses };

    if (
      value === null ||
      value === undefined ||
      (Array.isArray(value) && value.length === 0) ||
      String(value).trim() === ''
    ) {
      delete nextResponses[question.id];
      const prevSt = nextStatuses[question.id];
      nextStatuses[question.id] = prevSt === 'marked-answered' ? 'marked' : 'not-answered';
    } else {
      nextResponses[question.id] = value;
      const prevSt = nextStatuses[question.id];
      nextStatuses[question.id] =
        prevSt === 'marked' || prevSt === 'marked-answered' ? 'marked-answered' : 'answered';
    }

    onUpdateSession({
      ...cur,
      responses: nextResponses,
      statuses: nextStatuses,
    });
  };

  const handleMCQSelect = (key) => {
    setResponse(currentQuestion, key);
  };

  const handleMSQToggle = (key) => {
    const current = Array.isArray(responses[currentQuestion.id])
      ? responses[currentQuestion.id]
      : [];
    const next = current.includes(key)
      ? current.filter((k) => k !== key)
      : [...current, key].sort();
    setResponse(currentQuestion, next);
  };

  const handleNATInput = (val) => {
    // Allow digits, optional leading minus, optional single decimal point
    if (val === '' || /^-?\d*(?:\.\d*)?$/.test(val)) {
      setResponse(currentQuestion, val);
    }
  };

  const handleNATKeypad = (tok) => {
    const curVal = String(responses[currentQuestion.id] ?? '');
    if (tok === 'CLEAR') {
      handleNATInput('');
    } else if (tok === 'BKSP') {
      handleNATInput(curVal.slice(0, -1));
    } else if (tok === '-') {
      if (curVal.startsWith('-')) handleNATInput(curVal.slice(1));
      else handleNATInput('-' + curVal);
    } else if (tok === '.') {
      if (!curVal.includes('.')) handleNATInput((curVal || '0') + '.');
    } else {
      handleNATInput(curVal + tok);
    }
  };

  const handleClearResponse = () => {
    setResponse(currentQuestion, null);
  };

  const handleSaveAndNext = () => {
    const cur = sessionRef.current;
    const attempted = isResponseAttempted(currentQuestion, cur.responses[currentQuestion.id]);
    const nextStatuses = {
      ...cur.statuses,
      [currentQuestion.id]: attempted ? 'answered' : 'not-answered',
    };
    const nextIdx = cur.currentIndex < cur.questions.length - 1 ? cur.currentIndex + 1 : cur.currentIndex;
    const nextQ = cur.questions[nextIdx];
    if (nextQ && (!nextStatuses[nextQ.id] || nextStatuses[nextQ.id] === 'not-visited')) {
      nextStatuses[nextQ.id] = 'not-answered';
    }
    onUpdateSession({
      ...cur,
      currentIndex: nextIdx,
      statuses: nextStatuses,
    });
  };

  const handleMarkAndNext = () => {
    const cur = sessionRef.current;
    const attempted = isResponseAttempted(currentQuestion, cur.responses[currentQuestion.id]);
    const nextStatuses = {
      ...cur.statuses,
      [currentQuestion.id]: attempted ? 'marked-answered' : 'marked',
    };
    const nextIdx = cur.currentIndex < cur.questions.length - 1 ? cur.currentIndex + 1 : cur.currentIndex;
    const nextQ = cur.questions[nextIdx];
    if (nextQ && (!nextStatuses[nextQ.id] || nextStatuses[nextQ.id] === 'not-visited')) {
      nextStatuses[nextQ.id] = 'not-answered';
    }
    onUpdateSession({
      ...cur,
      currentIndex: nextIdx,
      statuses: nextStatuses,
    });
  };

  const handleConfirmSubmit = () => {
    submittedRef.current = true;
    setShowSubmitConfirm(false);
    onSubmitExam(sessionRef.current, false);
  };

  const isBookmarked = bookmarks.includes(currentQuestion.id);
  const isImportant = important ? important.includes(currentQuestion.id) : false;
  const currentResp = responses[currentQuestion.id];
  const isTimerDanger = !untimed && remainingSeconds <= 300;
  const isTimerWarn = !untimed && remainingSeconds > 300 && remainingSeconds <= 1800;

  const negLabel =
    currentQuestion.type === 'MCQ'
      ? currentQuestion.marks === 2
        ? '−⅔'
        : '−⅓'
      : '0';

  const paletteIndices = sectionQuestionIndices[activeSection] || questions.map((_, i) => i);

  const PaletteBody = (
    <div className="flex h-full flex-col bg-[#F1F5F9]">
      {/* Candidate header */}
      <div className="flex items-center gap-3 border-b border-slate-300 bg-white px-4 py-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#0B2D5C] text-white">
          <User className="h-5 w-5" />
        </div>
        <div className="min-w-0 leading-tight">
          <div className="truncate text-sm font-bold text-slate-900">GATE Candidate</div>
          <div className="truncate text-[11px] text-slate-500">
            {session.isFullMock ? 'Full Mock Mode' : session.mode.toUpperCase() + ' Mode'}
          </div>
        </div>
        <button
          onClick={() => setShowMobilePalette(false)}
          className="ml-auto rounded-md p-1 text-slate-500 hover:bg-slate-100 lg:hidden"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* Legend */}
      <div className="grid grid-cols-2 gap-x-2 gap-y-2 border-b border-slate-300 bg-white px-3.5 py-3 text-[11px] text-slate-700">
        <div className="flex items-center gap-2">
          <span className="gate-shape-answered inline-flex h-6 w-6 shrink-0 items-center justify-center text-[10px] font-bold tabular-nums">
            {counts.answered}
          </span>
          <span className="leading-tight">Answered</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="gate-shape-not-answered inline-flex h-6 w-6 shrink-0 items-center justify-center text-[10px] font-bold tabular-nums">
            {counts['not-answered']}
          </span>
          <span className="leading-tight">Not Answered</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="gate-shape-not-visited inline-flex h-6 w-6 shrink-0 items-center justify-center text-[10px] font-bold tabular-nums">
            {counts['not-visited']}
          </span>
          <span className="leading-tight">Not Visited</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="gate-shape-marked inline-flex h-6 w-6 shrink-0 items-center justify-center text-[10px] font-bold tabular-nums">
            {counts.marked}
          </span>
          <span className="leading-tight">Marked</span>
        </div>
        <div className="col-span-2 flex items-center gap-2">
          <span className="gate-shape-marked-answered inline-flex h-6 w-6 shrink-0 items-center justify-center text-[10px] font-bold tabular-nums">
            {counts['marked-answered']}
          </span>
          <span className="leading-tight">Answered &amp; Marked for Review (Evaluated)</span>
        </div>
      </div>

      {/* Section header */}
      <div className="bg-[#0B2D5C] px-4 py-2 text-xs font-bold text-white">
        {SECTION_LABELS[activeSection] || activeSection}
      </div>

      {/* Grid */}
      <div className="flex-1 overflow-y-auto p-3.5 thin-scroll">
        <div className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-slate-600">
          Choose a Question
        </div>
        <div className="grid grid-cols-5 gap-2">
          {paletteIndices.map((idx) => {
            const q = questions[idx];
            const st = statuses[q.id] || 'not-visited';
            const isCurrent = idx === currentIndex;
            return (
              <button
                key={q.id}
                onClick={() => goToIndex(idx)}
                className={`inline-flex h-9 w-full items-center justify-center text-xs font-bold tabular-nums transition-transform hover:scale-105 ${
                  PALETTE_CLASS[st] || PALETTE_CLASS['not-visited']
                } ${isCurrent ? 'ring-2 ring-blue-600 ring-offset-2' : ''}`}
                title={`Q.${idx + 1} (${q.type}, ${q.marks}M) — ${q.subject}`}
              >
                {idx + 1}
              </button>
            );
          })}
        </div>
      </div>

      {/* Palette Footer */}
      <div className="space-y-2 border-t border-slate-300 bg-white p-3">
        <div className="grid grid-cols-2 gap-2">
          <button
            onClick={() => setShowPaper(true)}
            className="inline-flex items-center justify-center gap-1 rounded-md border border-slate-300 bg-slate-50 px-2 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100"
          >
            <FileText className="h-3.5 w-3.5" />
            Question Paper
          </button>
          <button
            onClick={() => setShowInstructions(true)}
            className="inline-flex items-center justify-center gap-1 rounded-md border border-slate-300 bg-slate-50 px-2 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100"
          >
            <Info className="h-3.5 w-3.5" />
            Instructions
          </button>
        </div>
        <button
          onClick={() => setShowSubmitConfirm(true)}
          className="inline-flex w-full items-center justify-center gap-1.5 rounded-md bg-emerald-600 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-emerald-700"
        >
          <Send className="h-4 w-4" />
          Submit Test
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex h-screen flex-col overflow-hidden bg-slate-100">
      {/* TOP EXAM BAR */}
      <header className="flex shrink-0 items-center justify-between gap-2 bg-[#0B2D5C] px-3 py-2 text-white shadow-md sm:px-5">
        <div className="flex min-w-0 items-center gap-3">
          <div className="min-w-0">
            <h1 className="truncate text-sm font-bold sm:text-base">{session.title}</h1>
            <p className="hidden truncate text-[11px] text-blue-200 sm:block">
              {session.subtitle}
            </p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-2 sm:gap-3">
          {/* Timer */}
          <div
            className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 font-mono text-xs font-bold tabular-nums sm:px-3 sm:text-sm ${
              isTimerDanger
                ? 'animate-pulse bg-rose-600 text-white'
                : isTimerWarn
                ? 'bg-amber-500 text-slate-950'
                : 'bg-white/15 text-white'
            }`}
          >
            <Clock className="h-4 w-4" />
            <span>
              {untimed
                ? formatTimerHMS(session.elapsedSeconds || 0)
                : formatTimerHMS(remainingSeconds)}
            </span>
          </div>

          <button
            onClick={() => setShowCalc((v) => !v)}
            className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition ${
              showCalc
                ? 'bg-sky-400 text-slate-950'
                : 'bg-white/15 text-white hover:bg-white/25'
            }`}
            title="Scientific Calculator"
          >
            <Calculator className="h-4 w-4" />
            <span className="hidden sm:inline">Calculator</span>
          </button>

          <button
            onClick={onExitExam}
            className="inline-flex items-center gap-1 rounded-lg bg-white/10 px-2.5 py-1.5 text-xs font-semibold text-blue-100 hover:bg-white/20"
            title="Save & Exit (you can resume later)"
          >
            <LogOut className="h-4 w-4" />
            <span className="hidden md:inline">Save &amp; Exit</span>
          </button>

          <button
            onClick={() => setShowMobilePalette(true)}
            className="inline-flex items-center rounded-lg bg-white/15 p-1.5 text-white lg:hidden"
            title="Open Question Palette"
          >
            <Menu className="h-5 w-5" />
          </button>
        </div>
      </header>

      {/* SECTION TABS BAR */}
      <div className="flex shrink-0 items-center justify-between gap-2 border-b border-slate-300 bg-[#E2E8F0] px-3 py-1.5 sm:px-5">
        <div className="flex items-center gap-1.5 overflow-x-auto thin-scroll">
          <span className="mr-1 hidden text-[11px] font-bold uppercase tracking-wide text-slate-600 sm:inline">
            Sections:
          </span>
          {sections.map((sec) => {
            const idxs = sectionQuestionIndices[sec] || [];
            const secAnswered = idxs.filter((i) =>
              isResponseAttempted(questions[i], responses[questions[i].id])
            ).length;
            const active = activeSection === sec;
            return (
              <button
                key={sec}
                onClick={() => {
                  setActiveSection(sec);
                  if (idxs.length > 0 && currentQuestion.section !== sec) {
                    goToIndex(idxs[0]);
                  }
                }}
                className={`inline-flex shrink-0 items-center gap-2 rounded-md px-3 py-1.5 text-xs font-bold transition ${
                  active
                    ? 'bg-[#0B2D5C] text-white shadow-xs'
                    : 'bg-white text-slate-700 hover:bg-slate-50 border border-slate-300'
                }`}
              >
                <span>{SECTION_LABELS[sec] || sec}</span>
                <span
                  className={`rounded px-1.5 py-0.5 text-[10px] tabular-nums ${
                    active ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-600'
                  }`}
                >
                  {secAnswered}/{idxs.length}
                </span>
              </button>
            );
          })}
        </div>

        <div className="hidden items-center gap-2 text-xs text-slate-600 md:flex">
          <span className="font-medium">Question Type:</span>
          <span className="rounded bg-white px-2 py-0.5 font-bold text-slate-900 border border-slate-300">
            {currentQuestion.type}
          </span>
        </div>
      </div>

      {/* MAIN SPLIT PANE */}
      <div className="flex flex-1 overflow-hidden">
        {/* LEFT: QUESTION PANEL */}
        <main className="flex flex-1 flex-col overflow-hidden bg-white">
          {/* Question Sub-header */}
          <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-slate-50 px-4 py-2.5 sm:px-6">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-sm font-extrabold text-slate-900 sm:text-base">
                Question No. {currentIndex + 1}
              </span>
              <span className="rounded-md bg-blue-100 px-2 py-0.5 text-[11px] font-bold text-blue-900">
                {currentQuestion.type}
              </span>
              <span className="rounded-md bg-slate-200 px-2 py-0.5 text-[11px] font-semibold text-slate-800">
                {currentQuestion.subject}
              </span>
              <span className="hidden rounded-md bg-white px-2 py-0.5 text-[11px] text-slate-600 border border-slate-200 sm:inline">
                GATE {currentQuestion.year}
                {currentQuestion.set ? ` Set ${currentQuestion.set}` : ''} · Q.{currentQuestion.originalNumber}
              </span>
            </div>

            <div className="flex items-center gap-3">
              <div className="text-xs font-semibold tabular-nums">
                <span className="text-emerald-700">+{currentQuestion.marks}</span>
                <span className="mx-1 text-slate-400">/</span>
                <span className={negLabel === '0' ? 'text-slate-500' : 'text-rose-600'}>
                  {negLabel}
                </span>
              </div>
              <button
                onClick={() => onToggleBookmark(currentQuestion.id)}
                className={`inline-flex items-center gap-1 rounded-md border px-2 py-1 text-xs font-semibold transition ${
                  isBookmarked
                    ? 'border-purple-300 bg-purple-50 text-purple-700'
                    : 'border-slate-200 bg-white text-slate-500 hover:text-slate-800'
                }`}
                title="Bookmark question"
              >
                <Bookmark className={`h-3.5 w-3.5 ${isBookmarked ? 'fill-purple-600' : ''}`} />
                <span className="hidden sm:inline">{isBookmarked ? 'Saved' : 'Save'}</span>
              </button>
              {onToggleImportant && (
                <button
                  onClick={() => onToggleImportant(currentQuestion.id)}
                  className={`inline-flex items-center gap-1 rounded-md border px-2 py-1 text-xs font-semibold transition ${
                    isImportant
                      ? 'border-amber-400 bg-amber-50 text-amber-700'
                      : 'border-slate-200 bg-white text-slate-500 hover:text-amber-600 hover:border-amber-300'
                  }`}
                  title={isImportant ? 'Remove from Important' : 'Mark as Important'}
                >
                  <Star className={`h-3.5 w-3.5 ${isImportant ? 'fill-amber-500 text-amber-500' : ''}`} />
                  <span className="hidden sm:inline">{isImportant ? 'Important' : 'Mark'}</span>
                </button>
              )}
            </div>
          </div>

          {/* Scrollable Question Body */}
          <div className="flex-1 overflow-y-auto px-4 py-5 sm:px-8 sm:py-6 thin-scroll">
            <div className="mx-auto max-w-4xl space-y-6">
              {/* Topic hint tag */}
              <div className="text-xs font-medium text-slate-500">
                Topic: <span className="font-semibold text-slate-700">{currentQuestion.topic}</span>
              </div>

              {/* Question text */}
              <div className="text-[15px] text-slate-900 sm:text-base">
                <RichContent content={currentQuestion.text} />
              </div>

              {/* ANSWER INPUT CONTROLS */}
              <div className="pt-2">
                {currentQuestion.type === 'MCQ' && (
                  <div className="space-y-2.5">
                    <div className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                      Select one correct option (Negative marking: {negLabel})
                    </div>
                    {currentQuestion.options?.map((opt) => {
                      const selected = currentResp === opt.key;
                      return (
                        <button
                          key={opt.key}
                          type="button"
                          onClick={() => handleMCQSelect(opt.key)}
                          className={`flex w-full items-start gap-3 rounded-xl border-2 px-4 py-3.5 text-left transition ${
                            selected
                              ? 'border-blue-600 bg-blue-50/70 shadow-xs'
                              : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50'
                          }`}
                        >
                          <span
                            className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 text-xs font-bold ${
                              selected
                                ? 'border-blue-600 bg-blue-600 text-white'
                                : 'border-slate-400 text-slate-700'
                            }`}
                          >
                            {opt.key}
                          </span>
                          <div className="min-w-0 flex-1 text-sm text-slate-900">
                            <RichContent content={opt.text} />
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}

                {currentQuestion.type === 'MSQ' && (
                  <div className="space-y-2.5">
                    <div className="text-xs font-semibold uppercase tracking-wide text-purple-700">
                      Multiple Select Question — Select one or more options (No negative / no partial marks)
                    </div>
                    {currentQuestion.options?.map((opt) => {
                      const selected = Array.isArray(currentResp) && currentResp.includes(opt.key);
                      return (
                        <button
                          key={opt.key}
                          type="button"
                          onClick={() => handleMSQToggle(opt.key)}
                          className={`flex w-full items-start gap-3 rounded-xl border-2 px-4 py-3.5 text-left transition ${
                            selected
                              ? 'border-purple-600 bg-purple-50/70 shadow-xs'
                              : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50'
                          }`}
                        >
                          <span
                            className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md border-2 text-xs font-bold ${
                              selected
                                ? 'border-purple-600 bg-purple-600 text-white'
                                : 'border-slate-400 text-slate-700'
                            }`}
                          >
                            {opt.key}
                          </span>
                          <div className="min-w-0 flex-1 text-sm text-slate-900">
                            <RichContent content={opt.text} />
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}

                {currentQuestion.type === 'NAT' && (
                  <div className="max-w-xs space-y-3 rounded-xl border border-slate-300 bg-slate-50 p-4">
                    <div className="text-xs font-semibold uppercase tracking-wide text-emerald-700">
                      Numerical Answer Type (No negative marks)
                    </div>
                    <input
                      type="text"
                      inputMode="decimal"
                      value={currentResp ?? ''}
                      onChange={(e) => handleNATInput(e.target.value)}
                      placeholder="Enter numeric value"
                      className="w-full rounded-lg border-2 border-slate-300 bg-white px-3.5 py-2.5 font-mono text-lg font-bold text-slate-900 focus:border-blue-600 focus:outline-none"
                    />
                    {/* Authentic TCS iON Virtual Numeric Keypad */}
                    <div className="grid grid-cols-3 gap-1.5">
                      {['7', '8', '9', '4', '5', '6', '1', '2', '3', '0', '.', '-'].map((k) => (
                        <button
                          key={k}
                          type="button"
                          onClick={() => handleNATKeypad(k)}
                          className="rounded-md border border-slate-300 bg-white py-2.5 font-mono text-base font-bold text-slate-900 shadow-xs hover:bg-blue-50 active:scale-95"
                        >
                          {k}
                        </button>
                      ))}
                      <button
                        type="button"
                        onClick={() => handleNATKeypad('BKSP')}
                        className="col-span-2 inline-flex items-center justify-center gap-1 rounded-md border border-amber-300 bg-amber-50 py-2 text-xs font-bold text-amber-900 hover:bg-amber-100"
                      >
                        <Delete className="h-4 w-4" /> Backspace
                      </button>
                      <button
                        type="button"
                        onClick={() => handleNATKeypad('CLEAR')}
                        className="rounded-md border border-rose-300 bg-rose-50 py-2 text-xs font-bold text-rose-800 hover:bg-rose-100"
                      >
                        Clear All
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* BOTTOM ACTION BAR */}
          <footer className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-t border-slate-300 bg-[#F8FAFC] px-3 py-2.5 sm:px-6">
            <div className="flex flex-wrap items-center gap-2">
              <button
                onClick={handleMarkAndNext}
                className="rounded-md border border-purple-300 bg-purple-50 px-3 py-2 text-xs font-bold text-purple-800 transition hover:bg-purple-100 sm:text-sm"
              >
                Mark for Review &amp; Next
              </button>
              <button
                onClick={handleClearResponse}
                className="rounded-md border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 sm:text-sm"
              >
                Clear Response
              </button>
            </div>

            <div className="flex items-center gap-2">
              <button
                disabled={currentIndex === 0}
                onClick={() => goToIndex(currentIndex - 1)}
                className="inline-flex items-center gap-1 rounded-md border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 disabled:opacity-40 sm:text-sm"
              >
                <ChevronLeft className="h-4 w-4" />
                Previous
              </button>
              <button
                onClick={handleSaveAndNext}
                className="inline-flex items-center gap-1 rounded-md bg-[#0B2D5C] px-4 py-2 text-xs font-bold text-white shadow-xs transition hover:bg-[#103d7a] sm:text-sm"
              >
                {currentIndex === questions.length - 1 ? 'Save' : 'Save & Next'}
                {currentIndex < questions.length - 1 && <ChevronRight className="h-4 w-4" />}
              </button>
              <button
                onClick={() => setShowSubmitConfirm(true)}
                className="rounded-md bg-emerald-600 px-3.5 py-2 text-xs font-bold text-white shadow-xs transition hover:bg-emerald-700 lg:hidden"
              >
                Submit
              </button>
            </div>
          </footer>
        </main>

        {/* RIGHT: DESKTOP QUESTION PALETTE */}
        <aside className="hidden w-72 shrink-0 border-l border-slate-300 lg:block xl:w-80">
          {PaletteBody}
        </aside>
      </div>

      {/* MOBILE PALETTE DRAWER */}
      {showMobilePalette && (
        <div className="fixed inset-0 z-50 flex justify-end bg-slate-900/50 lg:hidden">
          <div className="h-full w-80 max-w-[90vw] shadow-2xl">{PaletteBody}</div>
        </div>
      )}

      {/* CALCULATOR */}
      <CalculatorModal open={showCalc} onClose={() => setShowCalc(false)} />

      {/* INSTRUCTIONS */}
      {showInstructions && (
        <InstructionsModal
          test={session}
          inExam
          onClose={() => setShowInstructions(false)}
        />
      )}

      {/* QUESTION PAPER OVERVIEW MODAL */}
      {showPaper && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs">
          <div className="flex max-h-[88vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl">
            <div className="flex items-center justify-between bg-[#0B2D5C] px-5 py-3.5 text-white">
              <h2 className="font-bold">Question Paper — {session.title}</h2>
              <button onClick={() => setShowPaper(false)} className="rounded p-1 hover:bg-white/15">
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="flex-1 space-y-4 overflow-y-auto p-5 thin-scroll">
              {questions.map((q, i) => (
                <button
                  key={q.id}
                  onClick={() => {
                    goToIndex(i);
                    setShowPaper(false);
                  }}
                  className="block w-full rounded-xl border border-slate-200 p-4 text-left transition hover:border-blue-400 hover:bg-blue-50/40"
                >
                  <div className="mb-1.5 flex flex-wrap items-center gap-2 text-xs">
                    <span className="font-bold text-slate-900">Q.{i + 1}</span>
                    <span className="rounded bg-slate-100 px-1.5 py-0.5 font-semibold text-slate-700">
                      {q.type} · {q.marks}M
                    </span>
                    <span className="text-slate-500">{q.subject}</span>
                    <span className="ml-auto text-[11px] font-semibold text-blue-700">
                      {isResponseAttempted(q, responses[q.id]) ? 'Attempted' : 'Jump →'}
                    </span>
                  </div>
                  <div className="line-clamp-3 text-xs text-slate-700">
                    <RichContent content={q.text} />
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* SUBMIT CONFIRMATION MODAL */}
      {showSubmitConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs">
          <div className="w-full max-w-lg overflow-hidden rounded-2xl bg-white shadow-2xl">
            <div className="flex items-center gap-2.5 bg-[#0B2D5C] px-6 py-4 text-white">
              <AlertTriangle className="h-5 w-5 text-amber-300" />
              <h2 className="text-base font-bold">Submit Test Summary</h2>
            </div>
            <div className="space-y-4 p-6">
              <p className="text-sm text-slate-600">
                Please review your attempt summary before final submission. After submitting, you will see your exact score, accuracy, subject-wise breakdown, and explanations.
              </p>

              <div className="grid grid-cols-2 gap-3 text-sm sm:grid-cols-3">
                <div className="rounded-lg bg-slate-50 p-3 text-center border border-slate-200">
                  <div className="text-xl font-bold text-slate-900 tabular-nums">{questions.length}</div>
                  <div className="text-[11px] text-slate-500">Total Qs</div>
                </div>
                <div className="rounded-lg bg-emerald-50 p-3 text-center border border-emerald-200">
                  <div className="text-xl font-bold text-emerald-700 tabular-nums">
                    {counts.answered + counts['marked-answered']}
                  </div>
                  <div className="text-[11px] text-emerald-700">Answered</div>
                </div>
                <div className="rounded-lg bg-orange-50 p-3 text-center border border-orange-200">
                  <div className="text-xl font-bold text-orange-700 tabular-nums">
                    {counts['not-answered']}
                  </div>
                  <div className="text-[11px] text-orange-700">Not Answered</div>
                </div>
                <div className="rounded-lg bg-purple-50 p-3 text-center border border-purple-200">
                  <div className="text-xl font-bold text-purple-700 tabular-nums">
                    {counts.marked}
                  </div>
                  <div className="text-[11px] text-purple-700">Marked (Empty)</div>
                </div>
                <div className="rounded-lg bg-purple-50 p-3 text-center border border-purple-200">
                  <div className="text-xl font-bold text-purple-800 tabular-nums">
                    {counts['marked-answered']}
                  </div>
                  <div className="text-[11px] text-purple-700">Ans &amp; Marked</div>
                </div>
                <div className="rounded-lg bg-slate-100 p-3 text-center border border-slate-200">
                  <div className="text-xl font-bold text-slate-700 tabular-nums">
                    {counts['not-visited']}
                  </div>
                  <div className="text-[11px] text-slate-500">Not Visited</div>
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  onClick={() => setShowSubmitConfirm(false)}
                  className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Continue Test
                </button>
                <button
                  onClick={handleConfirmSubmit}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-5 py-2 text-sm font-bold text-white shadow-sm hover:bg-emerald-700"
                >
                  <Send className="h-4 w-4" />
                  Confirm &amp; Submit
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
