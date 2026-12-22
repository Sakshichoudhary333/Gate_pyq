import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Bookmark,
  Calculator,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  ExternalLink,
  FileText,
  Info,
  LogOut,
  Menu,
  MessageCircle,
  PlusCircle,
  Send,
  Star,
  User,
  X,
  XCircle,
  AlertTriangle,
  Delete,
} from 'lucide-react';
import RichContent from './RichContent';
import CalculatorModal from './CalculatorModal';
import InstructionsModal from './InstructionsModal';
import AnswerUpload from './AnswerUpload';
import { evaluateQuestion, formatAnswerLabel, isResponseAttempted } from '../utils/scoring';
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
  onSaveAnswerUpload,
  onReorderAnswerUploads,
  onDeleteAnswerUpload,
}) {
  const { questions, responses, statuses, timeSpentMap, currentIndex, remainingSeconds, untimed, answerUploads: sessionAnswerUploads = {} } =
    session;

  const [showCalc, setShowCalc] = useState(false);
  const [showInstructions, setShowInstructions] = useState(false);
  const [showPaper, setShowPaper] = useState(false);
  const [showSubmitConfirm, setShowSubmitConfirm] = useState(false);
  const [showMobilePalette, setShowMobilePalette] = useState(false);
  const [showAddTime, setShowAddTime] = useState(false);
  const [addTimeMinutes, setAddTimeMinutes] = useState(15);
  // checkedAnswers: set of questionIds the user has explicitly checked in practice mode
  const [checkedAnswers, setCheckedAnswers] = useState({});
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

  // ── Add extra time ──────────────────────────────────────────────────────────
  const handleAddTime = (extraMinutes) => {
    const cur = sessionRef.current;
    const addSecs = extraMinutes * 60;
    const updated = {
      ...cur,
      remainingSeconds: (cur.remainingSeconds ?? 0) + addSecs,
      durationSeconds: (cur.durationSeconds ?? 0) + addSecs,
    };
    onUpdateSession(updated);
    setShowAddTime(false);
  };

  // ── Check Answer: available in all test modes ───────────────────────────────
  const handleCheckAnswer = () => {
    const cur = sessionRef.current;
    const q = cur.questions[cur.currentIndex];
    if (!q) return;
    const attempted = isResponseAttempted(q, cur.responses[q.id]);
    const nextStatuses = {
      ...cur.statuses,
      [q.id]: attempted ? 'answered' : 'not-answered',
    };
    onUpdateSession({ ...cur, statuses: nextStatuses });
    setCheckedAnswers((prev) => ({ ...prev, [q.id]: true }));
  };

  // ── ChatGPT URL builder (exam mode — no result yet, just question context) ──
  const buildExamChatGPTUrl = (q, userResp) => {
    // Strip HTML tags for plain-text prompt
    const stripHtml = (html) =>
      String(html || '').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();

    const qText = stripHtml(q.text);
    const optionsText =
      q.options
        ? q.options.map((o) => `${o.key}. ${stripHtml(o.text)}`).join('\n')
        : '';
    const myAnswer =
      userResp !== undefined && userResp !== null && String(userResp).trim() !== ''
        ? String(Array.isArray(userResp) ? userResp.join(', ') : userResp)
        : 'Not answered yet';

    const prompt = [
      `I am preparing for GATE CSE ${q.year}${q.set ? ` Set ${q.set}` : ''}.`,
      ``,
      `Question (${q.type}, ${q.marks} mark${q.marks > 1 ? 's' : ''}):`,
      `Subject: ${q.subject} | Topic: ${q.topic}`,
      ``,
      qText,
      optionsText ? `\nOptions:\n${optionsText}` : '',
      ``,
      `My selected answer: ${myAnswer}`,
      ``,
      `Please explain the correct approach to solve this question step by step.`,
    ]
      .filter((l) => l !== undefined)
      .join('\n')
      .trim();

    return `https://chatgpt.com/?q=${encodeURIComponent(prompt)}`;
  };

  const isBookmarked = bookmarks.includes(currentQuestion.id);
  const isImportant = important ? important.includes(currentQuestion.id) : false;
  const currentResp = responses[currentQuestion.id];
  const isTimerDanger = !untimed && remainingSeconds <= 300;
  const isTimerWarn = !untimed && remainingSeconds > 300 && remainingSeconds <= 1800;

  // Has the user clicked "Save Answer & Check" for this question?
  const isChecked = Boolean(checkedAnswers[currentQuestion.id]);
  const checkResult = isChecked
    ? evaluateQuestion(currentQuestion, currentResp)
    : null;

  // Which answer keys are correct (for option highlighting after check)
  const correctKeys = isChecked
    ? (() => {
        const a = currentQuestion.answer;
        if (currentQuestion.type === 'MSQ')
          return Array.isArray(a) ? a.map((k) => String(k).trim().toUpperCase()) : [];
        if (currentQuestion.type === 'MCQ')
          return Array.isArray(a)
            ? a.map((k) => String(k).trim().toUpperCase())
            : [String(a).trim().toUpperCase()];
        return [];
      })()
    : [];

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

          {/* Add Time button (timed tests only) */}
          {!untimed && (
            <button
              onClick={() => { setAddTimeMinutes(15); setShowAddTime(true); }}
              className="inline-flex items-center gap-1 rounded-lg bg-white/10 px-2 py-1.5 text-xs font-semibold text-blue-100 hover:bg-white/20 transition"
              title="Add extra time"
            >
              <PlusCircle className="h-4 w-4" />
              <span className="hidden sm:inline">+Time</span>
            </button>
          )}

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
              <a
                href={buildExamChatGPTUrl(currentQuestion, currentResp)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 rounded-md border border-emerald-300 bg-emerald-50 px-2 py-1 text-xs font-semibold text-emerald-800 hover:bg-emerald-100 transition"
                title="Ask ChatGPT about this question"
              >
                <MessageCircle className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Ask ChatGPT</span>
              </a>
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
                      const isCorrectOpt = isChecked && correctKeys.includes(opt.key);
                      const isWrongOpt = isChecked && selected && !correctKeys.includes(opt.key);
                      let cls = 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50';
                      if (isCorrectOpt) cls = 'border-emerald-500 bg-emerald-50';
                      else if (isWrongOpt) cls = 'border-rose-500 bg-rose-50';
                      else if (selected) cls = 'border-blue-600 bg-blue-50/70 shadow-xs';
                      return (
                        <button
                          key={opt.key}
                          type="button"
                          onClick={() => !isChecked && handleMCQSelect(opt.key)}
                          disabled={isChecked}
                          className={`flex w-full items-start gap-3 rounded-xl border-2 px-4 py-3.5 text-left transition ${cls} disabled:cursor-default`}
                        >
                          <span
                            className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 text-xs font-bold ${
                              isCorrectOpt
                                ? 'border-emerald-600 bg-emerald-600 text-white'
                                : isWrongOpt
                                ? 'border-rose-600 bg-rose-600 text-white'
                                : selected
                                ? 'border-blue-600 bg-blue-600 text-white'
                                : 'border-slate-400 text-slate-700'
                            }`}
                          >
                            {opt.key}
                          </span>
                          <div className="min-w-0 flex-1 text-sm text-slate-900">
                            <RichContent content={opt.text} />
                          </div>
                          {isCorrectOpt && <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />}
                          {isWrongOpt && <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />}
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
                      const isCorrectOpt = isChecked && correctKeys.includes(opt.key);
                      const isWrongOpt = isChecked && selected && !correctKeys.includes(opt.key);
                      let cls = 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50';
                      if (isCorrectOpt) cls = 'border-emerald-500 bg-emerald-50';
                      else if (isWrongOpt) cls = 'border-rose-500 bg-rose-50';
                      else if (selected) cls = 'border-purple-600 bg-purple-50/70 shadow-xs';
                      return (
                        <button
                          key={opt.key}
                          type="button"
                          onClick={() => !isChecked && handleMSQToggle(opt.key)}
                          disabled={isChecked}
                          className={`flex w-full items-start gap-3 rounded-xl border-2 px-4 py-3.5 text-left transition ${cls} disabled:cursor-default`}
                        >
                          <span
                            className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md border-2 text-xs font-bold ${
                              isCorrectOpt
                                ? 'border-emerald-600 bg-emerald-600 text-white'
                                : isWrongOpt
                                ? 'border-rose-600 bg-rose-600 text-white'
                                : selected
                                ? 'border-purple-600 bg-purple-600 text-white'
                                : 'border-slate-400 text-slate-700'
                            }`}
                          >
                            {opt.key}
                          </span>
                          <div className="min-w-0 flex-1 text-sm text-slate-900">
                            <RichContent content={opt.text} />
                          </div>
                          {isCorrectOpt && <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />}
                          {isWrongOpt && <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />}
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
                      onChange={(e) => !isChecked && handleNATInput(e.target.value)}
                      readOnly={isChecked}
                      placeholder="Enter numeric value"
                      className={`w-full rounded-lg border-2 bg-white px-3.5 py-2.5 font-mono text-lg font-bold text-slate-900 focus:outline-none ${
                        isChecked
                          ? checkResult?.status === 'correct'
                            ? 'border-emerald-500 bg-emerald-50 text-emerald-800'
                            : checkResult?.status === 'incorrect'
                            ? 'border-rose-500 bg-rose-50 text-rose-800'
                            : 'border-slate-300'
                          : 'border-slate-300 focus:border-blue-600'
                      }`}
                    />
                    {/* Virtual keypad — hidden after answer is checked */}
                    {!isChecked && (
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
                    )}
                  </div>
                )}

                {/* ANSWER UPLOAD SECTION */}
                <AnswerUpload
                  questionId={currentQuestion.id}
                  uploads={sessionAnswerUploads[currentQuestion.id] || []}
                  onSave={onSaveAnswerUpload}
                  onReorder={onReorderAnswerUploads}
                  onDelete={onDeleteAnswerUpload}
                  disabled={isChecked}
                />
              </div>

              {/* ── INLINE CHECK RESULT (practice mode only, shown after clicking Check Answer) ── */}
              {isChecked && checkResult && (
                <div
                  className={`rounded-xl border p-4 space-y-3 ${
                    checkResult.status === 'correct'
                      ? 'border-emerald-300 bg-emerald-50'
                      : checkResult.status === 'incorrect'
                      ? 'border-rose-300 bg-rose-50'
                      : 'border-slate-300 bg-slate-50'
                  }`}
                >
                  {/* Result badge */}
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      {checkResult.status === 'correct' ? (
                        <CheckCircle2 className="h-5 w-5 text-emerald-600" />
                      ) : checkResult.status === 'incorrect' ? (
                        <XCircle className="h-5 w-5 text-rose-600" />
                      ) : (
                        <span className="h-5 w-5 rounded-full border-2 border-slate-400" />
                      )}
                      <span
                        className={`text-sm font-extrabold ${
                          checkResult.status === 'correct'
                            ? 'text-emerald-800'
                            : checkResult.status === 'incorrect'
                            ? 'text-rose-800'
                            : 'text-slate-700'
                        }`}
                      >
                        {checkResult.status === 'correct'
                          ? 'Correct!'
                          : checkResult.status === 'incorrect'
                          ? 'Incorrect'
                          : 'Not Attempted'}
                      </span>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-bold tabular-nums ${
                          checkResult.marksAwarded > 0
                            ? 'bg-emerald-200 text-emerald-900'
                            : checkResult.marksAwarded < 0
                            ? 'bg-rose-200 text-rose-900'
                            : 'bg-slate-200 text-slate-700'
                        }`}
                      >
                        {checkResult.marksAwarded > 0 ? '+' : ''}
                        {Math.round(checkResult.marksAwarded * 100) / 100} marks
                      </span>
                    </div>
                    <div className="text-xs text-slate-600">
                      <span className="font-semibold">Correct answer: </span>
                      <span className="font-bold text-emerald-800">
                        {formatAnswerLabel(currentQuestion)}
                      </span>
                    </div>
                  </div>

                  {/* Explanation */}
                  {currentQuestion.explanation ? (
                    <div className="rounded-lg border border-blue-100 bg-white p-3.5 text-xs text-slate-800 sm:text-sm">
                      <div className="mb-1.5 flex items-center justify-between gap-2">
                        <span className="font-bold text-blue-950">Explanation</span>
                        {currentQuestion.sourceUrl && (
                          <a
                            href={currentQuestion.sourceUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-[11px] font-semibold text-blue-700 hover:underline"
                          >
                            GATE Overflow <ExternalLink className="h-3 w-3" />
                          </a>
                        )}
                      </div>
                      <RichContent content={currentQuestion.explanation} />
                    </div>
                  ) : currentQuestion.sourceUrl ? (
                    <a
                      href={currentQuestion.sourceUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-xs font-semibold text-blue-700 hover:underline"
                    >
                      View solution on GATE Overflow <ExternalLink className="h-3 w-3" />
                    </a>
                  ) : null}
                </div>
              )}
            </div>
          </div>

          {/* BOTTOM ACTION BAR */}
          <footer className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-t border-slate-300 bg-[#F8FAFC] px-3 py-2.5 sm:px-6">
            <div className="flex flex-wrap items-center gap-2">
              {/* Mark for Review only makes sense before checking */}
              {!isChecked && (
                <button
                  onClick={handleMarkAndNext}
                  className="rounded-md border border-purple-300 bg-purple-50 px-3 py-2 text-xs font-bold text-purple-800 transition hover:bg-purple-100 sm:text-sm"
                >
                  Mark for Review &amp; Next
                </button>
              )}
              <button
                onClick={() => {
                  if (isChecked) {
                    setCheckedAnswers((prev) => {
                      const next = { ...prev };
                      delete next[currentQuestion.id];
                      return next;
                    });
                    handleClearResponse();
                  } else {
                    handleClearResponse();
                  }
                }}
                className="rounded-md border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 sm:text-sm"
              >
                {isChecked ? 'Try Again' : 'Clear Response'}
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

              {/* Save Answer & Check → shown when no answer checked yet */}
              {!isChecked && (
                <button
                  onClick={handleCheckAnswer}
                  disabled={!isResponseAttempted(currentQuestion, currentResp)}
                  className="inline-flex items-center gap-1.5 rounded-md bg-emerald-600 px-4 py-2 text-xs font-bold text-white shadow-xs transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50 sm:text-sm"
                >
                  <CheckCircle2 className="h-4 w-4" />
                  Save &amp; Check Answer
                </button>
              )}

              {/* Save & Next → always present so user can skip or move after checking */}
              <button
                onClick={handleSaveAndNext}
                className="inline-flex items-center gap-1 rounded-md bg-[#0B2D5C] px-4 py-2 text-xs font-bold text-white shadow-xs transition hover:bg-[#103d7a] sm:text-sm"
              >
                {currentIndex === questions.length - 1 ? 'Save' : 'Save & Next'}
                {currentIndex < questions.length - 1 && <ChevronRight className="h-4 w-4" />}
              </button>

              <button
                onClick={() => setShowSubmitConfirm(true)}
                className="rounded-md bg-rose-600 px-3.5 py-2 text-xs font-bold text-white shadow-xs transition hover:bg-rose-700 lg:hidden"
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

      {/* ADD TIME MODAL */}
      {showAddTime && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs">
          <div className="w-full max-w-sm overflow-hidden rounded-2xl bg-white shadow-2xl">
            <div className="flex items-center justify-between bg-[#0B2D5C] px-5 py-4 text-white">
              <div className="flex items-center gap-2">
                <Clock className="h-5 w-5 text-sky-300" />
                <h2 className="text-base font-bold">Add Extra Time</h2>
              </div>
              <button
                onClick={() => setShowAddTime(false)}
                className="rounded p-1 hover:bg-white/15"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="space-y-5 p-6">
              <p className="text-sm text-slate-600">
                Choose how many minutes to add to the remaining countdown. Your answers and progress will not be affected.
              </p>

              {/* Quick presets */}
              <div className="grid grid-cols-4 gap-2">
                {[5, 10, 15, 20, 30, 45, 60, 90].map((m) => (
                  <button
                    key={m}
                    onClick={() => setAddTimeMinutes(m)}
                    className={`rounded-lg border py-2 text-sm font-bold transition ${
                      addTimeMinutes === m
                        ? 'border-blue-600 bg-blue-600 text-white'
                        : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-blue-400 hover:bg-blue-50'
                    }`}
                  >
                    {m}m
                  </button>
                ))}
              </div>

              {/* Custom input */}
              <div className="flex items-center gap-3">
                <label className="shrink-0 text-xs font-semibold text-slate-600">
                  Custom (minutes):
                </label>
                <input
                  type="number"
                  min={1}
                  max={180}
                  value={addTimeMinutes}
                  onChange={(e) => {
                    const v = Math.max(1, Math.min(180, Number(e.target.value) || 1));
                    setAddTimeMinutes(v);
                  }}
                  className="w-20 rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-bold text-slate-900 focus:border-blue-500 focus:outline-none tabular-nums"
                />
              </div>

              <div className="rounded-lg bg-sky-50 border border-sky-200 px-4 py-2.5 text-xs text-sky-900">
                Current time remaining:{' '}
                <strong>{formatTimerHMS(sessionRef.current.remainingSeconds ?? 0)}</strong>
                {' → '}
                After adding:{' '}
                <strong>
                  {formatTimerHMS((sessionRef.current.remainingSeconds ?? 0) + addTimeMinutes * 60)}
                </strong>
              </div>

              <div className="flex justify-end gap-2">
                <button
                  onClick={() => setShowAddTime(false)}
                  className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  onClick={() => handleAddTime(addTimeMinutes)}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-blue-700 px-5 py-2 text-sm font-bold text-white hover:bg-blue-800"
                >
                  <PlusCircle className="h-4 w-4" />
                  Add {addTimeMinutes} min
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
