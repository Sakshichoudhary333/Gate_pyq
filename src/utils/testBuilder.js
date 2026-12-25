export function shuffleArray(list) {
  const arr = [...list];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function formatDurationLabel(seconds) {
  const s = Math.max(0, Math.floor(seconds));
  const hrs = Math.floor(s / 3600);
  const mins = Math.floor((s % 3600) / 60);
  const secs = s % 60;
  if (hrs > 0) {
    return `${hrs}h ${mins}m`;
  }
  if (mins > 0) {
    return secs > 0 ? `${mins}m ${secs}s` : `${mins}m`;
  }
  return `${secs}s`;
}

export function formatTimerHMS(seconds) {
  const s = Math.max(0, Math.floor(seconds));
  const hrs = Math.floor(s / 3600);
  const mins = Math.floor((s % 3600) / 60);
  const secs = s % 60;
  return [hrs, mins, secs].map((v) => String(v).padStart(2, '0')).join(':');
}

export function buildYearPaperTest(allQuestions, paperMeta) {
  const qs = allQuestions
    .filter((q) => q.paperId === paperMeta.paperId)
    .sort((a, b) => (a.paperOrder || 0) - (b.paperOrder || 0));

  return {
    testId: `paper-${paperMeta.paperId}-${Date.now()}`,
    title: paperMeta.label,
    subtitle: `${paperMeta.institute} · Official Pattern (65 Qs · 100 Marks)`,
    mode: 'year',
    paperId: paperMeta.paperId,
    year: paperMeta.year,
    isFullMock: true,
    durationSeconds: 180 * 60, // Official 3-hour timer
    untimed: false,
    sections: ['GA', 'CS'],
    questionIds: qs.map((q) => q.id),
    questions: qs,
  };
}

export function buildSubjectTest(allQuestions, subjectName, options = {}) {
  const { maxQuestions = 30, shuffle = true, untimed = false } = options;
  let qs = allQuestions.filter((q) => q.subject === subjectName);
  qs = shuffle ? shuffleArray(qs) : [...qs].sort((a, b) => b.year - a.year || a.originalNumber - b.originalNumber);
  if (maxQuestions && maxQuestions > 0) {
    qs = qs.slice(0, maxQuestions);
  }
  const minutes = Math.max(15, Math.round(qs.length * (180 / 65)));
  return {
    testId: `subject-${subjectName.replace(/\s+/g, '-')}-${Date.now()}`,
    title: `${subjectName} Test`,
    subtitle: `Subject-wise PYQs (2010–2026) · ${qs.length} Questions`,
    mode: 'subject',
    subject: subjectName,
    isFullMock: false,
    durationSeconds: untimed ? 0 : minutes * 60,
    untimed,
    sections: [...new Set(qs.map((q) => q.section || 'CS'))],
    questionIds: qs.map((q) => q.id),
    questions: qs,
  };
}

export function buildTopicTest(allQuestions, subjectName, topicName, options = {}) {
  const { maxQuestions = 0, shuffle = true, untimed = false, years = [] } = options;
  let qs = allQuestions.filter((q) => q.subject === subjectName && q.topic === topicName);
  
  // Filter by years if specified
  if (years && years.length > 0) {
    qs = qs.filter((q) => years.includes(q.year));
  }
  
  qs = shuffle ? shuffleArray(qs) : [...qs].sort((a, b) => b.year - a.year || a.originalNumber - b.originalNumber);
  if (maxQuestions && maxQuestions > 0) {
    qs = qs.slice(0, maxQuestions);
  }
  const minutes = Math.max(10, Math.round(qs.length * (180 / 65)));
  
  // Build year range for subtitle
  const yearRange = qs.length > 0 
    ? (years.length > 0 ? `${Math.min(...years)}–${Math.max(...years)}` : `${Math.min(...qs.map(q => q.year))}–${Math.max(...qs.map(q => q.year))}`)
    : 'No questions';
  
  return {
    testId: `topic-${subjectName}-${topicName}-${Date.now()}`,
    title: topicName,
    subtitle: `${subjectName} · ${yearRange} · ${qs.length} Qs`,
    mode: 'topic',
    subject: subjectName,
    topic: topicName,
    isFullMock: false,
    durationSeconds: untimed ? 0 : minutes * 60,
    untimed,
    sections: [...new Set(qs.map((q) => q.section || 'CS'))],
    questionIds: qs.map((q) => q.id),
    questions: qs,
  };
}

export function buildWeakTopicsTest(allQuestions, weakTopicKeys, maxQuestions = 20) {
  const keySet = new Set(weakTopicKeys);
  let qs = allQuestions.filter((q) => keySet.has(`${q.subject}::${q.topic}`));
  qs = shuffleArray(qs).slice(0, maxQuestions);
  const minutes = Math.max(15, Math.round(qs.length * (180 / 65)));
  return {
    testId: `weak-drill-${Date.now()}`,
    title: 'Weak Topics Drill',
    subtitle: `Targeted practice across ${weakTopicKeys.length} weak topic${weakTopicKeys.length === 1 ? '' : 's'}`,
    mode: 'weak-drill',
    isFullMock: false,
    durationSeconds: minutes * 60,
    untimed: false,
    sections: [...new Set(qs.map((q) => q.section || 'CS'))],
    questionIds: qs.map((q) => q.id),
    questions: qs,
  };
}

export function buildBookmarksTest(allQuestions, bookmarkIds) {
  const set = new Set(bookmarkIds);
  const qs = allQuestions.filter((q) => set.has(q.id));
  const minutes = Math.max(10, Math.round(qs.length * (180 / 65)));
  return {
    testId: `bookmarks-${Date.now()}`,
    title: 'Bookmarked PYQs Practice',
    subtitle: `Revision test from your ${qs.length} saved questions`,
    mode: 'bookmarks',
    isFullMock: false,
    durationSeconds: minutes * 60,
    untimed: false,
    sections: [...new Set(qs.map((q) => q.section || 'CS'))],
    questionIds: qs.map((q) => q.id),
    questions: qs,
  };
}

export function buildCustomTest(allQuestions, config) {
  const {
    years = [],
    subjects = [],
    types = ['MCQ', 'MSQ', 'NAT'],
    marks = [1, 2],
    count = 30,
    durationMinutes = 80,
    untimed = false,
    onlyWithInlineSolution = false,
    shuffle = true,
  } = config;

  let qs = allQuestions.filter((q) => {
    if (years.length > 0 && !years.includes(q.year)) return false;
    if (subjects.length > 0 && !subjects.includes(q.subject)) return false;
    if (types.length > 0 && !types.includes(q.type)) return false;
    if (marks.length > 0 && !marks.includes(q.marks)) return false;
    if (onlyWithInlineSolution && !q.explanation) return false;
    return true;
  });

  qs = shuffle ? shuffleArray(qs) : [...qs].sort((a, b) => b.year - a.year || a.originalNumber - b.originalNumber);
  if (count > 0) qs = qs.slice(0, count);

  const secs = [...new Set(qs.map((q) => q.section || 'CS'))].sort((a, b) => (a === 'GA' ? -1 : 1));
  return {
    testId: `custom-${Date.now()}`,
    title: 'Custom PYQ Test',
    subtitle: `${qs.length} Questions · ${subjects.length ? `${subjects.length} subjects` : 'All subjects'} · ${years.length ? `${Math.min(...years)}–${Math.max(...years)}` : '2010–2026'}`,
    mode: 'custom',
    isFullMock: false,
    durationSeconds: untimed ? 0 : Math.max(5, durationMinutes) * 60,
    untimed,
    sections: secs.length ? secs : ['CS'],
    questionIds: qs.map((q) => q.id),
    questions: qs,
  };
}

export function buildImportantTest(allQuestions, importantIds, options = {}) {
  const { shuffle = true, untimed = false } = options;
  const set = new Set(importantIds);
  let qs = allQuestions.filter((q) => set.has(q.id));
  qs = shuffle
    ? shuffleArray(qs)
    : [...qs].sort((a, b) => b.year - a.year || a.originalNumber - b.originalNumber);
  const minutes = Math.max(10, Math.round(qs.length * (180 / 65)));
  return {
    testId: `important-revision-${Date.now()}`,
    title: 'Important Questions Revision',
    subtitle: `Your ${qs.length} important question${qs.length !== 1 ? 's' : ''} · Revision Test`,
    mode: 'important',
    isFullMock: false,
    durationSeconds: untimed ? 0 : minutes * 60,
    untimed,
    sections: [...new Set(qs.map((q) => q.section || 'CS'))],
    questionIds: qs.map((q) => q.id),
    questions: qs,
  };
}
