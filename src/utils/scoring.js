/**
 * Official GATE Marking Scheme & Analytics Engine
 *
 * - MCQ (1 mark): +1 correct, -1/3 wrong, 0 unattempted
 * - MCQ (2 marks): +2 correct, -2/3 wrong, 0 unattempted
 * - MSQ (1 or 2 marks): +marks only for exact match; 0 wrong (no negative, no partial)
 * - NAT (1 or 2 marks): +marks if numeric value lies in official range; 0 wrong (no negative)
 * - MTA (Marks To All): full marks awarded if flagged by official key
 */

export function normalizeOptionKey(val) {
  if (val === null || val === undefined) return '';
  return String(val).trim().toUpperCase();
}

export function isResponseAttempted(question, response) {
  if (response === undefined || response === null) return false;
  if (question.type === 'MSQ') {
    return Array.isArray(response) && response.length > 0;
  }
  if (question.type === 'NAT') {
    return String(response).trim() !== '';
  }
  return String(response).trim() !== '';
}

export function parseNumericRange(str) {
  if (str === null || str === undefined) return null;
  const s = String(str).trim();
  if (!s) return null;

  // Match "min to max" or "min - max" (careful with negative numbers)
  const toMatch = s.match(/^(-?\d+(?:\.\d+)?)\s*(?:to|TO|–|—)\s*(-?\d+(?:\.\d+)?)$/);
  if (toMatch) {
    const a = parseFloat(toMatch[1]);
    const b = parseFloat(toMatch[2]);
    if (!Number.isNaN(a) && !Number.isNaN(b)) {
      return { min: Math.min(a, b), max: Math.max(a, b) };
    }
  }

  // Single number
  const num = parseFloat(s);
  if (!Number.isNaN(num) && /^-?\d+(?:\.\d+)?$/.test(s)) {
    return { min: num - 0.01, max: num + 0.01, exact: num };
  }

  return null;
}

export function evaluateNAT(question, rawResponse) {
  const userStr = String(rawResponse ?? '').trim();
  if (!userStr) return { correct: false, valid: false };
  const userVal = parseFloat(userStr);
  if (Number.isNaN(userVal) || !/^-?\d*(?:\.\d+)?$/.test(userStr) || userStr === '-' || userStr === '.') {
    return { correct: false, valid: false };
  }

  // If explicit answerRange array exists (e.g. [min, max] or multiple ranges)
  if (Array.isArray(question.answerRanges) && question.answerRanges.length > 0) {
    const matched = question.answerRanges.some(([lo, hi]) => {
      const eps = 1e-6;
      return userVal >= lo - eps && userVal <= hi + eps;
    });
    return { correct: matched, valid: true, userVal };
  }

  // Fallback to answer string
  const ansStr = String(question.answer ?? '').trim();
  // Multiple accepted ranges separated by OR / ;
  const parts = ansStr.split(/\s*(?:;|OR|\|)\s*/i).filter(Boolean);
  for (const part of parts) {
    const range = parseNumericRange(part);
    if (range) {
      const eps = 1e-6;
      if (userVal >= range.min - eps && userVal <= range.max + eps) {
        return { correct: true, valid: true, userVal };
      }
    }
  }
  return { correct: false, valid: true, userVal };
}

export function getNegativeMarks(question) {
  if (question.type !== 'MCQ') return 0;
  return question.marks === 2 ? 2 / 3 : 1 / 3;
}

export function formatMarks(value, showSign = false) {
  const rounded = Math.round(value * 100) / 100;
  const formatted = Number.isInteger(rounded) ? rounded.toString() : rounded.toFixed(2);
  if (showSign && rounded > 0) return `+${formatted}`;
  return formatted;
}

export function formatAnswerLabel(question) {
  if (question.mta) return 'MTA (Marks to All)';
  if (question.type === 'MSQ') {
    const list = Array.isArray(question.answer)
      ? question.answer
      : String(question.answer || '')
          .split(/[;,\s]+/)
          .filter(Boolean);
    return list.map(normalizeOptionKey).sort().join(', ');
  }
  if (question.type === 'NAT') {
    if (Array.isArray(question.answerRanges) && question.answerRanges.length > 0) {
      return question.answerRanges
        .map(([lo, hi]) => (Math.abs(lo - hi) < 1e-6 ? `${lo}` : `${lo} to ${hi}`))
        .join(' OR ');
    }
    return String(question.answer ?? '—');
  }
  if (Array.isArray(question.answer)) {
    return question.answer.map(normalizeOptionKey).join(' OR ');
  }
  return normalizeOptionKey(question.answer);
}

export function formatUserResponseLabel(question, response) {
  if (!isResponseAttempted(question, response)) return 'Unattempted';
  if (question.type === 'MSQ') {
    return [...response].map(normalizeOptionKey).sort().join(', ');
  }
  return String(response).trim();
}

export function evaluateQuestion(question, response) {
  const maxMarks = Number(question.marks) || 1;

  if (question.mta) {
    return {
      status: 'correct',
      attempted: isResponseAttempted(question, response),
      marksAwarded: maxMarks,
      maxMarks,
      isMta: true,
    };
  }

  if (!isResponseAttempted(question, response)) {
    return {
      status: 'unattempted',
      attempted: false,
      marksAwarded: 0,
      maxMarks,
      isMta: false,
    };
  }

  if (question.type === 'MCQ') {
    const userKey = normalizeOptionKey(response);
    // Support rare official multi-key MCQ (e.g. A or B both accepted)
    const accepted = Array.isArray(question.answer)
      ? question.answer.map(normalizeOptionKey)
      : String(question.answer || '')
          .split(/\s*(?:;|OR|\|)\s*/i)
          .map(normalizeOptionKey)
          .filter(Boolean);

    if (accepted.includes(userKey)) {
      return {
        status: 'correct',
        attempted: true,
        marksAwarded: maxMarks,
        maxMarks,
        isMta: false,
      };
    }
    const neg = getNegativeMarks(question);
    return {
      status: 'incorrect',
      attempted: true,
      marksAwarded: -neg,
      maxMarks,
      isMta: false,
    };
  }

  if (question.type === 'MSQ') {
    const userSet = new Set(
      (Array.isArray(response) ? response : []).map(normalizeOptionKey).filter(Boolean)
    );
    const correctList = Array.isArray(question.answer)
      ? question.answer.map(normalizeOptionKey).filter(Boolean)
      : String(question.answer || '')
          .split(/[;,\s]+/)
          .map(normalizeOptionKey)
          .filter(Boolean);
    const correctSet = new Set(correctList);

    const exactMatch =
      userSet.size === correctSet.size && [...correctSet].every((k) => userSet.has(k));

    return {
      status: exactMatch ? 'correct' : 'incorrect',
      attempted: true,
      marksAwarded: exactMatch ? maxMarks : 0, // No negative, no partial for MSQ
      maxMarks,
      isMta: false,
    };
  }

  if (question.type === 'NAT') {
    const res = evaluateNAT(question, response);
    return {
      status: res.correct ? 'correct' : 'incorrect',
      attempted: true,
      marksAwarded: res.correct ? maxMarks : 0, // No negative for NAT
      maxMarks,
      isMta: false,
    };
  }

  return {
    status: 'unattempted',
    attempted: false,
    marksAwarded: 0,
    maxMarks,
    isMta: false,
  };
}

/**
 * Evaluate an entire test attempt and compute rich analytics.
 */
export function evaluateTest({ questions, responses, statuses, timeSpentMap, totalTimeSeconds, durationSeconds }) {
  let totalMarks = 0;
  let maxMarks = 0;
  let positiveMarks = 0;
  let negativeMarks = 0;
  let correctCount = 0;
  let incorrectCount = 0;
  let unattemptedCount = 0;
  let markedCount = 0;

  const bySubject = {};
  const byTopic = {};
  const byType = {
    MCQ: { type: 'MCQ', total: 0, correct: 0, incorrect: 0, unattempted: 0, marks: 0, maxMarks: 0 },
    MSQ: { type: 'MSQ', total: 0, correct: 0, incorrect: 0, unattempted: 0, marks: 0, maxMarks: 0 },
    NAT: { type: 'NAT', total: 0, correct: 0, incorrect: 0, unattempted: 0, marks: 0, maxMarks: 0 },
  };
  const bySection = {};

  const questionResults = questions.map((q) => {
    const resp = responses[q.id];
    const evalRes = evaluateQuestion(q, resp);
    const st = statuses?.[q.id] || 'not-visited';
    const isMarked = st === 'marked' || st === 'marked-answered';
    const timeSpent = timeSpentMap?.[q.id] || 0;

    maxMarks += evalRes.maxMarks;
    totalMarks += evalRes.marksAwarded;
    if (evalRes.marksAwarded > 0) positiveMarks += evalRes.marksAwarded;
    if (evalRes.marksAwarded < 0) negativeMarks += Math.abs(evalRes.marksAwarded);

    if (evalRes.status === 'correct') correctCount++;
    else if (evalRes.status === 'incorrect') incorrectCount++;
    else unattemptedCount++;

    if (isMarked) markedCount++;

    // Type aggregation
    const tKey = byType[q.type] ? q.type : 'MCQ';
    byType[tKey].total++;
    byType[tKey].maxMarks += evalRes.maxMarks;
    byType[tKey].marks += evalRes.marksAwarded;
    if (evalRes.status === 'correct') byType[tKey].correct++;
    else if (evalRes.status === 'incorrect') byType[tKey].incorrect++;
    else byType[tKey].unattempted++;

    // Section aggregation
    const sec = q.section || 'CS';
    if (!bySection[sec]) {
      bySection[sec] = { section: sec, total: 0, correct: 0, incorrect: 0, unattempted: 0, marks: 0, maxMarks: 0 };
    }
    bySection[sec].total++;
    bySection[sec].maxMarks += evalRes.maxMarks;
    bySection[sec].marks += evalRes.marksAwarded;
    if (evalRes.status === 'correct') bySection[sec].correct++;
    else if (evalRes.status === 'incorrect') bySection[sec].incorrect++;
    else bySection[sec].unattempted++;

    // Subject aggregation
    const subj = q.subject || 'Other';
    if (!bySubject[subj]) {
      bySubject[subj] = {
        subject: subj,
        total: 0,
        attempted: 0,
        correct: 0,
        incorrect: 0,
        unattempted: 0,
        marks: 0,
        maxMarks: 0,
        negativeLost: 0,
        timeSpent: 0,
      };
    }
    const sb = bySubject[subj];
    sb.total++;
    sb.maxMarks += evalRes.maxMarks;
    sb.marks += evalRes.marksAwarded;
    sb.timeSpent += timeSpent;
    if (evalRes.marksAwarded < 0) sb.negativeLost += Math.abs(evalRes.marksAwarded);
    if (evalRes.status === 'correct') {
      sb.attempted++;
      sb.correct++;
    } else if (evalRes.status === 'incorrect') {
      sb.attempted++;
      sb.incorrect++;
    } else {
      sb.unattempted++;
    }

    // Topic aggregation
    const topic = q.topic || 'General';
    const topicKey = `${subj}::${topic}`;
    if (!byTopic[topicKey]) {
      byTopic[topicKey] = {
        key: topicKey,
        subject: subj,
        topic,
        total: 0,
        attempted: 0,
        correct: 0,
        incorrect: 0,
        unattempted: 0,
        marks: 0,
        maxMarks: 0,
        negativeLost: 0,
      };
    }
    const tp = byTopic[topicKey];
    tp.total++;
    tp.maxMarks += evalRes.maxMarks;
    tp.marks += evalRes.marksAwarded;
    if (evalRes.marksAwarded < 0) tp.negativeLost += Math.abs(evalRes.marksAwarded);
    if (evalRes.status === 'correct') {
      tp.attempted++;
      tp.correct++;
    } else if (evalRes.status === 'incorrect') {
      tp.attempted++;
      tp.incorrect++;
    } else {
      tp.unattempted++;
    }

    return {
      questionId: q.id,
      status: evalRes.status,
      attempted: evalRes.attempted,
      marksAwarded: evalRes.marksAwarded,
      maxMarks: evalRes.maxMarks,
      isMarked,
      userResponse: resp ?? null,
      timeSpent,
      subject: subj,
      topic,
      type: q.type,
    };
  });

  const attemptedCount = correctCount + incorrectCount;
  const accuracy = attemptedCount > 0 ? (correctCount / attemptedCount) * 100 : 0;
  const percentage = maxMarks > 0 ? (totalMarks / maxMarks) * 100 : 0;

  const subjectStats = Object.values(bySubject)
    .map((s) => ({
      ...s,
      accuracy: s.attempted > 0 ? (s.correct / s.attempted) * 100 : null,
      scorePct: s.maxMarks > 0 ? (s.marks / s.maxMarks) * 100 : 0,
    }))
    .sort((a, b) => a.scorePct - b.scorePct);

  const topicStats = Object.values(byTopic)
    .map((t) => ({
      ...t,
      accuracy: t.attempted > 0 ? (t.correct / t.attempted) * 100 : null,
      scorePct: t.maxMarks > 0 ? (t.marks / t.maxMarks) * 100 : 0,
      weaknessScore:
        t.incorrect * 2 + t.negativeLost * 1.5 + (t.attempted > 0 && t.correct / t.attempted < 0.6 ? 2 : 0) + (t.attempted === 0 ? 0.5 : 0),
    }))
    .sort((a, b) => b.weaknessScore - a.weaknessScore);

  const weakTopics = topicStats.filter(
    (t) => t.incorrect > 0 || (t.attempted > 0 && t.accuracy < 65)
  );

  return {
    totalMarks,
    maxMarks,
    positiveMarks,
    negativeMarks,
    percentage,
    accuracy,
    totalQuestions: questions.length,
    attemptedCount,
    correctCount,
    incorrectCount,
    unattemptedCount,
    markedCount,
    totalTimeSeconds: totalTimeSeconds ?? 0,
    durationSeconds: durationSeconds ?? 0,
    typeStats: Object.values(byType).filter((t) => t.total > 0),
    sectionStats: Object.values(bySection),
    subjectStats,
    topicStats,
    weakTopics,
    questionResults,
  };
}

/**
 * Aggregate analytics across all saved test history records.
 */
export function aggregateHistoryAnalytics(history) {
  const bySubject = {};
  const byTopic = {};
  const byType = {
    MCQ: { type: 'MCQ', total: 0, correct: 0, incorrect: 0, unattempted: 0, marks: 0, maxMarks: 0 },
    MSQ: { type: 'MSQ', total: 0, correct: 0, incorrect: 0, unattempted: 0, marks: 0, maxMarks: 0 },
    NAT: { type: 'NAT', total: 0, correct: 0, incorrect: 0, unattempted: 0, marks: 0, maxMarks: 0 },
  };
  const attemptedPaperIds = new Set();

  let totalQuestionsSeen = 0;
  let totalAttempted = 0;
  let totalCorrect = 0;
  let totalIncorrect = 0;
  let totalPositive = 0;
  let totalNegative = 0;
  let totalTimeSeconds = 0;

  for (const attempt of history) {
    if (attempt.meta?.paperId) attemptedPaperIds.add(attempt.meta.paperId);
    const s = attempt.summary;
    if (!s) continue;
    totalQuestionsSeen += s.totalQuestions || 0;
    totalAttempted += s.attemptedCount || 0;
    totalCorrect += s.correctCount || 0;
    totalIncorrect += s.incorrectCount || 0;
    totalPositive += s.positiveMarks || 0;
    totalNegative += s.negativeMarks || 0;
    totalTimeSeconds += s.totalTimeSeconds || 0;

    for (const sub of s.subjectStats || []) {
      if (!bySubject[sub.subject]) {
        bySubject[sub.subject] = {
          subject: sub.subject,
          total: 0,
          attempted: 0,
          correct: 0,
          incorrect: 0,
          unattempted: 0,
          marks: 0,
          maxMarks: 0,
          negativeLost: 0,
        };
      }
      const b = bySubject[sub.subject];
      b.total += sub.total;
      b.attempted += sub.attempted;
      b.correct += sub.correct;
      b.incorrect += sub.incorrect;
      b.unattempted += sub.unattempted;
      b.marks += sub.marks;
      b.maxMarks += sub.maxMarks;
      b.negativeLost += sub.negativeLost || 0;
    }

    for (const tp of s.topicStats || []) {
      if (!byTopic[tp.key]) {
        byTopic[tp.key] = {
          key: tp.key,
          subject: tp.subject,
          topic: tp.topic,
          total: 0,
          attempted: 0,
          correct: 0,
          incorrect: 0,
          unattempted: 0,
          marks: 0,
          maxMarks: 0,
          negativeLost: 0,
        };
      }
      const b = byTopic[tp.key];
      b.total += tp.total;
      b.attempted += tp.attempted;
      b.correct += tp.correct;
      b.incorrect += tp.incorrect;
      b.unattempted += tp.unattempted;
      b.marks += tp.marks;
      b.maxMarks += tp.maxMarks;
      b.negativeLost += tp.negativeLost || 0;
    }

    for (const ty of s.typeStats || []) {
      if (!byType[ty.type]) continue;
      byType[ty.type].total += ty.total;
      byType[ty.type].correct += ty.correct;
      byType[ty.type].incorrect += ty.incorrect;
      byType[ty.type].unattempted += ty.unattempted;
      byType[ty.type].marks += ty.marks;
      byType[ty.type].maxMarks += ty.maxMarks;
    }
  }

  const subjectStats = Object.values(bySubject)
    .map((b) => ({
      ...b,
      accuracy: b.attempted > 0 ? (b.correct / b.attempted) * 100 : null,
      scorePct: b.maxMarks > 0 ? (b.marks / b.maxMarks) * 100 : 0,
    }))
    .sort((a, b) => (a.accuracy ?? 101) - (b.accuracy ?? 101));

  const weakTopics = Object.values(byTopic)
    .map((t) => ({
      ...t,
      accuracy: t.attempted > 0 ? (t.correct / t.attempted) * 100 : null,
      scorePct: t.maxMarks > 0 ? (t.marks / t.maxMarks) * 100 : 0,
    }))
    .filter((t) => t.incorrect > 0 || (t.attempted > 0 && t.accuracy < 65))
    .sort((a, b) => (a.accuracy ?? 0) - (b.accuracy ?? 0) || b.incorrect - a.incorrect);

  const trend = [...history]
    .sort((a, b) => new Date(a.completedAt) - new Date(b.completedAt))
    .map((h, idx) => ({
      idx: idx + 1,
      name: h.title.length > 18 ? `${h.title.slice(0, 18)}…` : h.title,
      fullTitle: h.title,
      date: new Date(h.completedAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }),
      percentage: Math.round((h.summary?.percentage || 0) * 10) / 10,
      accuracy: Math.round((h.summary?.accuracy || 0) * 10) / 10,
      score: Math.round((h.summary?.totalMarks || 0) * 100) / 100,
      maxMarks: h.summary?.maxMarks || 0,
    }));

  return {
    totalTests: history.length,
    totalQuestionsSeen,
    totalAttempted,
    totalCorrect,
    totalIncorrect,
    overallAccuracy: totalAttempted > 0 ? (totalCorrect / totalAttempted) * 100 : 0,
    totalPositive,
    totalNegative,
    totalTimeSeconds,
    attemptedPaperIds: [...attemptedPaperIds],
    subjectStats,
    weakTopics,
    typeStats: Object.values(byType),
    trend,
  };
}
