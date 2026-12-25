import { useCallback, useEffect, useMemo, useState } from 'react';
import { Loader2, AlertCircle } from 'lucide-react';
import Navbar from './components/Navbar';
import HomeView from './components/HomeView';
import TestCatalogView from './components/TestCatalogView';
import CustomTestView from './components/CustomTestView';
import InstructionsModal from './components/InstructionsModal';
import ExamView from './components/ExamView';
import ResultView from './components/ResultView';
import AnalyticsView from './components/AnalyticsView';
import HistoryView from './components/HistoryView';
import ImportantView from './components/ImportantView';
import SavedTestsView from './components/SavedTestsView';
import { aggregateHistoryAnalytics, evaluateTest } from './utils/scoring';
import {
  clearAllHistory,
  clearInProgress,
  deleteAnswerUpload,
  deleteHistoryAttempt,
  deleteSavedTest,
  loadAnswerUploads,
  loadBookmarks,
  loadHistory,
  loadImportant,
  loadImportantNotes,
  loadInProgress,
  loadRevised,
  loadSavedTests,
  markAllRevised,
  markRevised,
  removeImportant,
  reorderAnswerUploads,
  saveAnswerUpload,
  saveBulkAnswerUploads,
  saveHistoryAttempt,
  saveInProgress,
  saveTestSession,
  toggleBookmark as toggleBookmarkStorage,
  toggleImportant as toggleImportantStorage,
  unmarkRevised,
} from './utils/storage';
import {
  buildBookmarksTest,
  buildCustomTest,
  buildImportantTest,
  buildSubjectTest,
  buildTopicTest,
  buildWeakTopicsTest,
  buildYearPaperTest,
} from './utils/testBuilder';

export default function App() {
  const [metadata, setMetadata] = useState(null);
  const [questions, setQuestions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  const [view, setView] = useState('home'); // home | tests | custom | exam | result | analytics | history | important
  const [catalogTab, setCatalogTab] = useState('year');

  const [history, setHistory] = useState(() => {
    try {
      const h = loadHistory();
      // Normalize answerUploads in history to ensure arrays
      return h.map(attempt => {
        const normalizedUploads = {};
        for (const [qid, value] of Object.entries(attempt.answerUploads || {})) {
          normalizedUploads[qid] = Array.isArray(value) ? value : value ? [value] : [];
        }
        return {
          ...attempt,
          answerUploads: normalizedUploads,
        };
      });
    } catch (error) {
      console.error('Error initializing history state:', error);
      return [];
    }
  });
  const [bookmarks, setBookmarks] = useState(() => loadBookmarks());
  const [important, setImportant] = useState(() => loadImportant());
  const [importantNotes, setImportantNotes] = useState(() => loadImportantNotes());
  const [revised, setRevised] = useState(() => loadRevised());
  const [savedTests, setSavedTests] = useState(() => {
    try {
      return loadSavedTests();
    } catch (error) {
      console.error('Error initializing saved tests state:', error);
      return [];
    }
  });
  const [answerUploads, setAnswerUploads] = useState(() => loadAnswerUploads());
  const [pendingTest, setPendingTest] = useState(null); // shown in InstructionsModal
  const [activeSession, setActiveSession] = useState(null);
  const [activeAttempt, setActiveAttempt] = useState(null);
  const [showNewTestWarning, setShowNewTestWarning] = useState(false);
  const [pendingNewTest, setPendingNewTest] = useState(null);

  // Load verified dataset
  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        const baseUrl = import.meta.env.BASE_URL;
        const [metaRes, qsRes] = await Promise.all([
          fetch(`${baseUrl}data/metadata.json`),
          fetch(`${baseUrl}data/questions.json`),
        ]);
        if (!metaRes.ok || !qsRes.ok) {
          throw new Error('Failed to load GATE CSE PYQ dataset files.');
        }
        const [metaJson, qsJson] = await Promise.all([metaRes.json(), qsRes.json()]);
        if (!cancelled) {
          setMetadata(metaJson);
          setQuestions(qsJson);
          setLoading(false);
        }
      } catch (err) {
        if (!cancelled) {
          setLoadError(err.message || 'Unable to load question bank.');
          setLoading(false);
        }
      }
    }
    load();
    return () => {
      cancelled = true;
    };
  }, []);

  const questionsById = useMemo(() => {
    const map = {};
    for (const q of questions) map[q.id] = q;
    return map;
  }, [questions]);

  const aggregates = useMemo(() => aggregateHistoryAnalytics(history), [history]);

  const handleNavigate = useCallback((nextView, tab = null) => {
    if (tab) setCatalogTab(tab);
    setView(nextView);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleToggleBookmark = useCallback((qid) => {
    setBookmarks(toggleBookmarkStorage(qid));
  }, []);

  const handleToggleImportant = useCallback((qid) => {
    setImportant(toggleImportantStorage(qid));
  }, []);

  const handleRemoveImportant = useCallback((qid) => {
    setImportant(removeImportant(qid));
  }, []);

  const handleMarkRevised = useCallback((qid) => {
    setRevised(markRevised(qid));
  }, []);

  const handleUnmarkRevised = useCallback((qid) => {
    setRevised(unmarkRevised(qid));
  }, []);

  const handleSaveAnswerUpload = useCallback((questionId, dataUrl, fileName, fileType) => {
    const updated = saveAnswerUpload(questionId, dataUrl, fileName, fileType);
    setAnswerUploads(updated);
  }, []);

  const handleReorderAnswerUploads = useCallback((questionId, newOrder) => {
    const updated = reorderAnswerUploads(questionId, newOrder);
    setAnswerUploads(updated);
  }, []);

  const handleDeleteAnswerUpload = useCallback((questionId, index) => {
    const updated = deleteAnswerUpload(questionId, index);
    setAnswerUploads(updated);
  }, []);

  // Handlers for modifying uploads in ResultView (after test submission)
  const handleSaveAnswerUploadInResult = useCallback((attemptId, questionId, dataUrl, fileName, fileType) => {
    const updatedHistory = history.map(attempt => {
      if (attempt.id !== attemptId) return attempt;
      const currentUploads = attempt.answerUploads?.[questionId] || [];
      return {
        ...attempt,
        answerUploads: {
          ...(attempt.answerUploads || {}),
          [questionId]: [
            ...currentUploads,
            { dataUrl, fileName, fileType, uploadedAt: new Date().toISOString() },
          ],
        },
      };
    });
    setHistory(updatedHistory);
    saveHistoryAttempt(updatedHistory.find(a => a.id === attemptId));
    // Also update global answerUploads
    handleSaveAnswerUpload(questionId, dataUrl, fileName, fileType);
  }, [history, handleSaveAnswerUpload]);

  const handleReorderAnswerUploadsInResult = useCallback((attemptId, questionId, newOrder) => {
    const updatedHistory = history.map(attempt => {
      if (attempt.id !== attemptId) return attempt;
      const currentUploads = attempt.answerUploads?.[questionId] || [];
      const reordered = newOrder.map((idx) => currentUploads[idx]);
      return {
        ...attempt,
        answerUploads: {
          ...(attempt.answerUploads || {}),
          [questionId]: reordered,
        },
      };
    });
    setHistory(updatedHistory);
    saveHistoryAttempt(updatedHistory.find(a => a.id === attemptId));
    // Also update global answerUploads
    handleReorderAnswerUploads(questionId, newOrder);
  }, [history, handleReorderAnswerUploads]);

  const handleDeleteAnswerUploadInResult = useCallback((attemptId, questionId, index) => {
    const updatedHistory = history.map(attempt => {
      if (attempt.id !== attemptId) return attempt;
      const currentUploads = attempt.answerUploads?.[questionId] || [];
      const filtered = currentUploads.filter((_, i) => i !== index);
      const updated = {
        ...attempt,
        answerUploads: {
          ...(attempt.answerUploads || {}),
        },
      };
      if (filtered.length === 0) {
        delete updated.answerUploads[questionId];
      } else {
        updated.answerUploads[questionId] = filtered;
      }
      return updated;
    });
    setHistory(updatedHistory);
    saveHistoryAttempt(updatedHistory.find(a => a.id === attemptId));
    // Also update global answerUploads
    handleDeleteAnswerUpload(questionId, index);
  }, [history, handleDeleteAnswerUpload]);

  const openInstructions = useCallback((testObj) => {
    if (!testObj || !testObj.questions || testObj.questions.length === 0) return;
    // If there's an active session, show warning instead of instructions
    if (activeSession) {
      setPendingNewTest(testObj);
      setShowNewTestWarning(true);
    } else {
      setPendingTest(testObj);
    }
  }, [activeSession]);

  const handleStartRevisionTest = useCallback(
    (importantIds) => {
      if (!importantIds || importantIds.length === 0) return;
      const testObj = buildImportantTest(questions, importantIds);
      openInstructions(testObj);
    },
    [questions, openInstructions]
  );

  const startSessionFromTest = useCallback((testObj) => {
    // Check if there's an active session in progress
    if (activeSession) {
      setPendingNewTest(testObj);
      setShowNewTestWarning(true);
      return;
    }

    const firstQ = testObj.questions[0];
    const initialSession = {
      ...testObj,
      sessionId: `session-${Date.now()}-${Math.random().toString(36).slice(2)}`,
      startedAt: new Date().toISOString(),
      currentIndex: 0,
      remainingSeconds: testObj.untimed ? 0 : testObj.durationSeconds,
      elapsedSeconds: 0,
      responses: {},
      statuses: firstQ ? { [firstQ.id]: 'not-answered' } : {},
      timeSpentMap: {},
      answerUploads: {},
    };
    setPendingTest(null);
    setActiveSession(initialSession);
    setSavedTests(saveTestSession({
      ...initialSession,
      questions: undefined, // persist only IDs to keep localStorage lightweight
    }));
    setView('exam');
  }, [activeSession]);

  const handleUpdateSession = useCallback((updated) => {
    setActiveSession(updated);
    const slim = { ...updated, questions: undefined };
    setSavedTests(saveTestSession(slim));
  }, []);

  const handleSaveAnswerUploadInSession = useCallback((questionId, dataUrl, fileName, fileType) => {
    handleSaveAnswerUpload(questionId, dataUrl, fileName, fileType);
    if (activeSession) {
      const currentUploads = activeSession.answerUploads?.[questionId] || [];
      const updated = {
        ...activeSession,
        answerUploads: {
          ...(activeSession.answerUploads || {}),
          [questionId]: [
            ...currentUploads,
            { dataUrl, fileName, fileType, uploadedAt: new Date().toISOString() },
          ],
        },
      };
      handleUpdateSession(updated);
    }
  }, [activeSession, handleUpdateSession, handleSaveAnswerUpload]);

  const handleReorderAnswerUploadsInSession = useCallback((questionId, newOrder) => {
    handleReorderAnswerUploads(questionId, newOrder);
    if (activeSession) {
      const currentUploads = activeSession.answerUploads?.[questionId] || [];
      const reordered = newOrder.map((idx) => currentUploads[idx]);
      const updated = {
        ...activeSession,
        answerUploads: {
          ...(activeSession.answerUploads || {}),
          [questionId]: reordered,
        },
      };
      handleUpdateSession(updated);
    }
  }, [activeSession, handleUpdateSession, handleReorderAnswerUploads]);

  const handleDeleteAnswerUploadInSession = useCallback((questionId, index) => {
    handleDeleteAnswerUpload(questionId, index);
    if (activeSession) {
      const currentUploads = activeSession.answerUploads?.[questionId] || [];
      const filtered = currentUploads.filter((_, i) => i !== index);
      const updated = {
        ...activeSession,
        answerUploads: {
          ...(activeSession.answerUploads || {}),
        },
      };
      if (filtered.length === 0) {
        delete updated.answerUploads[questionId];
      } else {
        updated.answerUploads[questionId] = filtered;
      }
      handleUpdateSession(updated);
    }
  }, [activeSession, handleUpdateSession, handleDeleteAnswerUpload]);

  const handleResumeSavedSession = useCallback((session) => {
    const selected = typeof session === 'string' ? savedTests.find((s) => s.sessionId === session) : session;
    if (!selected || questions.length === 0) return;
    const restoredQs = (selected.questionIds || [])
      .map((id) => questionsById[id])
      .filter(Boolean);
    if (restoredQs.length === 0) {
      setSavedTests(deleteSavedTest(selected.sessionId));
      return;
    }
    // Normalize answerUploads to ensure arrays
    const normalizedUploads = {};
    for (const [qid, value] of Object.entries(selected.answerUploads || {})) {
      normalizedUploads[qid] = Array.isArray(value) ? value : value ? [value] : [];
    }
    setActiveSession({
      ...selected,
      questions: restoredQs,
      answerUploads: normalizedUploads,
    });
    setSavedTests(loadSavedTests());
    setView('exam');
  }, [savedTests, questions.length, questionsById]);

  const handleDiscardSavedSession = useCallback((sessionId) => {
    if (activeSession?.sessionId === sessionId) {
      setSavedTests(deleteSavedTest(sessionId));
      setActiveSession(null);
    } else if (sessionId) setSavedTests(deleteSavedTest(sessionId));
  }, [activeSession]);

  const handleExitExam = useCallback(() => {
    setActiveSession(null);
    setView('home');
  }, []);

  const handleConfirmNewTest = useCallback(() => {
    // Save current session to history before starting new test
    if (activeSession) {
      try {
        const summary = evaluateTest({
          questions: activeSession.questions,
          responses: activeSession.responses,
          statuses: activeSession.statuses,
          timeSpentMap: activeSession.timeSpentMap,
          totalTimeSeconds: activeSession.elapsedSeconds || 0,
          durationSeconds: activeSession.durationSeconds || 0,
        });

        const attempt = {
          id: activeSession.sessionId || `attempt-${Date.now()}-${Math.random().toString(36).slice(2)}`,
          title: activeSession.title,
          subtitle: activeSession.subtitle,
          completedAt: new Date().toISOString(),
          autoSubmitted: true, // Marked as auto-submitted since user is switching
          meta: {
            mode: activeSession.mode,
            paperId: activeSession.paperId || null,
            subject: activeSession.subject || null,
            topic: activeSession.topic || null,
            year: activeSession.year || null,
            isFullMock: Boolean(activeSession.isFullMock),
            questionIds: activeSession.questions.map((q) => q.id),
          },
          summary,
          answerUploads: activeSession.answerUploads || {},
        };

        const updatedHistory = saveHistoryAttempt(attempt);
        setHistory(updatedHistory);
      } catch (error) {
        console.error('Error saving current session to history:', error);
        alert('Failed to save your current test progress. The new test will start anyway.');
      }
    }

    // Clear in-progress and start new test
    if (activeSession?.sessionId) {
      setSavedTests(deleteSavedTest(activeSession.sessionId));
    }
    setActiveSession(null);
    setShowNewTestWarning(false);

    // Start the new test using the same logic as startSessionFromTest
    if (pendingNewTest) {
      const firstQ = pendingNewTest.questions[0];
      const initialSession = {
        ...pendingNewTest,
        sessionId: `session-${Date.now()}-${Math.random().toString(36).slice(2)}`,
        startedAt: new Date().toISOString(),
        currentIndex: 0,
        remainingSeconds: pendingNewTest.untimed ? 0 : pendingNewTest.durationSeconds,
        elapsedSeconds: 0,
        responses: {},
        statuses: firstQ ? { [firstQ.id]: 'not-answered' } : {},
        timeSpentMap: {},
        answerUploads: {},
      };
      setActiveSession(initialSession);
      setSavedTests(saveTestSession({
        ...initialSession,
        questions: undefined,
      }));
      setPendingNewTest(null);
      setView('exam');
    }
  }, [activeSession, pendingNewTest]);

  const handleCancelNewTest = useCallback(() => {
    setShowNewTestWarning(false);
    setPendingNewTest(null);
  }, []);

  const handleSubmitExam = useCallback((finalSession, autoSubmitted = false) => {
    const summary = evaluateTest({
      questions: finalSession.questions,
      responses: finalSession.responses,
      statuses: finalSession.statuses,
      timeSpentMap: finalSession.timeSpentMap,
      totalTimeSeconds: finalSession.elapsedSeconds || 0,
      durationSeconds: finalSession.durationSeconds || 0,
    });

    const attempt = {
      id: finalSession.sessionId || `attempt-${Date.now()}-${Math.random().toString(36).slice(2)}`,
      title: finalSession.title,
      subtitle: finalSession.subtitle,
      completedAt: new Date().toISOString(),
      autoSubmitted,
      meta: {
        mode: finalSession.mode,
        paperId: finalSession.paperId || null,
        subject: finalSession.subject || null,
        topic: finalSession.topic || null,
        year: finalSession.year || null,
        isFullMock: Boolean(finalSession.isFullMock),
        questionIds: finalSession.questions.map((q) => q.id),
      },
      summary,
      answerUploads: finalSession.answerUploads || {},
    };

    try {
      const updatedHistory = saveHistoryAttempt(attempt);
      setHistory(updatedHistory);
      setSavedTests(deleteSavedTest(finalSession.sessionId));
      setActiveSession(null);
      setActiveAttempt(attempt);

      // If this was a revision test (mode='important'), mark all attempted questions as revised
      if (finalSession.mode === 'important') {
        const attemptedIds = finalSession.questions
          .filter((q) => {
            const r = finalSession.responses[q.id];
            return r !== undefined && r !== null && String(r).trim() !== '';
          })
          .map((q) => q.id);
        if (attemptedIds.length > 0) {
          setRevised(markAllRevised(attemptedIds));
        }
      }

      setView('result');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (error) {
      console.error('Error submitting exam:', error);
      alert('There was an error saving your test results. Please try again.');
    }
  }, []);

  const handleReattempt = useCallback(
    (attempt) => {
      const ids = attempt.meta?.questionIds || [];
      const qs = ids.map((id) => questionsById[id]).filter(Boolean);
      if (qs.length === 0) return;
      const isFull = Boolean(attempt.meta?.isFullMock);
      openInstructions({
        testId: `reattempt-${Date.now()}`,
        title: attempt.title,
        subtitle: attempt.subtitle,
        mode: attempt.meta?.mode || 'custom',
        paperId: attempt.meta?.paperId || null,
        isFullMock: isFull,
        durationSeconds: isFull ? 180 * 60 : Math.max(15, Math.round(qs.length * (180 / 65))) * 60,
        untimed: false,
        sections: [...new Set(qs.map((q) => q.section || 'CS'))],
        questionIds: qs.map((q) => q.id),
        questions: qs,
      });
    },
    [questionsById, openInstructions]
  );

  const handleStartWeakDrill = useCallback(
    (topicKeys) => {
      const keys = Array.isArray(topicKeys) && topicKeys.length > 0
        ? topicKeys
        : aggregates.weakTopics.map((t) => t.key);
      if (keys.length === 0) return;
      const testObj = buildWeakTopicsTest(questions, keys, 20);
      openInstructions(testObj);
    },
    [aggregates.weakTopics, questions, openInstructions]
  );

  if (loading) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-slate-50 px-4">
        <Loader2 className="h-9 w-9 animate-spin text-[#0B2D5C]" />
        <h2 className="mt-4 text-base font-bold text-slate-900">
          Loading Verified GATE CSE PYQ Bank (2010–2026)...
        </h2>
        <p className="mt-1 text-xs text-slate-500">1,755 questions · 27 complete papers</p>
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-slate-50 px-4 text-center">
        <AlertCircle className="h-10 w-10 text-rose-500" />
        <h2 className="mt-3 text-lg font-bold text-slate-900">Unable to load dataset</h2>
        <p className="mt-1 max-w-md text-sm text-slate-600">{loadError}</p>
      </div>
    );
  }

  // Dedicated full-screen authentic exam view
  if (view === 'exam' && activeSession) {
    return (
      <ExamView
        session={activeSession}
        bookmarks={bookmarks}
        onToggleBookmark={handleToggleBookmark}
        important={important}
        onToggleImportant={handleToggleImportant}
        onUpdateSession={handleUpdateSession}
        onSubmitExam={handleSubmitExam}
        onExitExam={handleExitExam}
        onSaveAnswerUpload={handleSaveAnswerUploadInSession}
        onReorderAnswerUploads={handleReorderAnswerUploadsInSession}
        onDeleteAnswerUpload={handleDeleteAnswerUploadInSession}
      />
    );
  }

  return (
    <div className="flex min-h-screen flex-col bg-slate-50 text-slate-900">
      <Navbar
        activeView={view}
        onNavigate={handleNavigate}
        historyCount={history.length}
        importantCount={important.length}
        savedTestsCount={savedTests.length}
      />

      <div className="flex-1">
        {view === 'saved-tests' && <SavedTestsView tests={savedTests} onResume={handleResumeSavedSession} onDiscard={(id) => setSavedTests(deleteSavedTest(id))} />}
        {view === 'home' && (
          <HomeView
            metadata={metadata}
            history={history}
            aggregates={aggregates}
            bookmarksCount={bookmarks.length}
            importantCount={important.length}
            inProgress={savedTests[0]}
            onResume={() => handleResumeSavedSession(savedTests[0])}
            onDiscardInProgress={() => handleDiscardSavedSession(savedTests[0]?.sessionId)}
            onNavigate={handleNavigate}
            onQuickStartPaper={(p) => openInstructions(buildYearPaperTest(questions, p))}
            onStartWeakDrill={() => handleStartWeakDrill()}
          />
        )}

        {view === 'tests' && (
          <TestCatalogView
            key={catalogTab}
            initialTab={catalogTab}
            metadata={metadata}
            questions={questions}
            bookmarks={bookmarks}
            history={history}
            aggregates={aggregates}
            onStartPaper={(p) => openInstructions(buildYearPaperTest(questions, p))}
            onStartSubject={(subj, opts) => openInstructions(buildSubjectTest(questions, subj, opts))}
            onStartTopic={(subj, topic) => openInstructions(buildTopicTest(questions, subj, topic))}
            onStartBookmarks={() => openInstructions(buildBookmarksTest(questions, bookmarks))}
            onStartWeakDrill={() => handleStartWeakDrill()}
          />
        )}

        {view === 'custom' && (
          <CustomTestView
            metadata={metadata}
            questions={questions}
            onLaunchCustom={(cfg) => openInstructions(buildCustomTest(questions, cfg))}
          />
        )}

        {view === 'result' && (
          <ResultView
            attempt={activeAttempt}
            questionsById={questionsById}
            bookmarks={bookmarks}
            onToggleBookmark={handleToggleBookmark}
            important={important}
            onToggleImportant={handleToggleImportant}
            onBack={() => handleNavigate('tests', 'year')}
            onReattempt={handleReattempt}
            onDrillWeakTopics={handleStartWeakDrill}
            onSaveAnswerUpload={handleSaveAnswerUploadInResult}
            onReorderAnswerUploads={handleReorderAnswerUploadsInResult}
            onDeleteAnswerUpload={handleDeleteAnswerUploadInResult}
          />
        )}

        {view === 'analytics' && (
          <AnalyticsView
            metadata={metadata}
            aggregates={aggregates}
            onStartWeakDrill={() => handleStartWeakDrill()}
            onNavigate={handleNavigate}
          />
        )}

        {view === 'history' && (
          <HistoryView
            history={history}
            onOpenReport={(h) => {
              setActiveAttempt(h);
              setView('result');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onReattempt={handleReattempt}
            onDeleteAttempt={(id) => setHistory(deleteHistoryAttempt(id))}
            onClearAll={() => setHistory(clearAllHistory())}
            onNavigate={handleNavigate}
          />
        )}

        {view === 'important' && (
          <ImportantView
            questions={questions}
            important={important}
            importantNotes={importantNotes}
            revised={revised}
            onToggleImportant={handleToggleImportant}
            onRemoveImportant={handleRemoveImportant}
            onSetNotes={setImportantNotes}
            onMarkRevised={handleMarkRevised}
            onUnmarkRevised={handleUnmarkRevised}
            onStartRevisionTest={handleStartRevisionTest}
            onNavigate={handleNavigate}
          />
        )}
      </div>

      {/* Footer */}
      <footer className="mt-10 border-t border-slate-200 bg-white py-6 text-center text-xs text-slate-500">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <p>
            <strong className="text-slate-700">GATE CSE PYQ Test Platform (2010–2026)</strong> ·{' '}
            {metadata.totalQuestions.toLocaleString()} verified questions across {metadata.totalPapers} complete 65-question papers.
          </p>
          <p className="mt-1 text-[11px] text-slate-400">
            Questions sourced from official GATE CS/IT papers archive with direct GATE Overflow solution references. Progress is saved locally in your browser.
          </p>
        </div>
      </footer>

      {/* Pre-exam Instructions Modal */}
      {pendingTest && (
        <InstructionsModal
          test={pendingTest}
          onStart={() => startSessionFromTest(pendingTest)}
          onClose={() => setPendingTest(null)}
        />
      )}

      {/* New Test Warning Modal */}
      {showNewTestWarning && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md overflow-hidden rounded-2xl bg-white shadow-2xl">
            <div className="flex items-center gap-2.5 bg-[#0B2D5C] px-6 py-4 text-white">
              <AlertCircle className="h-5 w-5 text-amber-300" />
              <h2 className="text-base font-bold">Active Test in Progress</h2>
            </div>
            <div className="space-y-4 p-6">
              <p className="text-sm text-slate-600">
                You have an active test in progress. Choose an option:
              </p>
              <div className="rounded-lg bg-slate-50 p-3 text-xs">
                <div className="font-semibold text-slate-900">{activeSession?.title}</div>
                <div className="mt-1 text-slate-600">
                  {activeSession?.questions?.length || 0} questions · {activeSession?.subtitle}
                </div>
              </div>
              <div className="flex flex-col gap-2 pt-2">
                <button
                  onClick={handleConfirmNewTest}
                  className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-emerald-600 px-5 py-2.5 text-sm font-bold text-white shadow-sm hover:bg-emerald-700"
                >
                  Save & Start New Test
                </button>
                <button
                  onClick={() => {
                    // Discard current session without saving
                    setSavedTests(deleteSavedTest(activeSession.sessionId));
                    setActiveSession(null);
                    setShowNewTestWarning(false);

                    // Start the new test
                    if (pendingNewTest) {
                      const firstQ = pendingNewTest.questions[0];
                      const initialSession = {
                        ...pendingNewTest,
                        sessionId: `session-${Date.now()}-${Math.random().toString(36).slice(2)}`,
                        startedAt: new Date().toISOString(),
                        currentIndex: 0,
                        remainingSeconds: pendingNewTest.untimed ? 0 : pendingNewTest.durationSeconds,
                        elapsedSeconds: 0,
                        responses: {},
                        statuses: firstQ ? { [firstQ.id]: 'not-answered' } : {},
                        timeSpentMap: {},
                        answerUploads: {},
                      };
                      setActiveSession(initialSession);
                      setSavedTests(saveTestSession({
                        ...initialSession,
                        questions: undefined,
                      }));
                      setPendingNewTest(null);
                      setView('exam');
                    }
                  }}
                  className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-rose-300 bg-rose-50 px-5 py-2.5 text-sm font-semibold text-rose-700 hover:bg-rose-100"
                >
                  Discard & Start New Test
                </button>
                <button
                  onClick={handleCancelNewTest}
                  className="rounded-lg border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
