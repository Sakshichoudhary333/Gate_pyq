const KEYS = {
  HISTORY: 'gate_cse_pyq_history_v1',
  IN_PROGRESS: 'gate_cse_pyq_in_progress_v1',
  BOOKMARKS: 'gate_cse_pyq_bookmarks_v1',
};

function safeRead(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function safeWrite(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

export function loadHistory() {
  const data = safeRead(KEYS.HISTORY, []);
  return Array.isArray(data) ? data : [];
}

export function saveHistoryAttempt(attempt) {
  const list = loadHistory();
  const updated = [attempt, ...list.filter((item) => item.id !== attempt.id)];
  safeWrite(KEYS.HISTORY, updated);
  return updated;
}

export function deleteHistoryAttempt(id) {
  const updated = loadHistory().filter((item) => item.id !== id);
  safeWrite(KEYS.HISTORY, updated);
  return updated;
}

export function clearAllHistory() {
  safeWrite(KEYS.HISTORY, []);
  return [];
}

export function loadInProgress() {
  return safeRead(KEYS.IN_PROGRESS, null);
}

export function saveInProgress(session) {
  if (!session) {
    try {
      localStorage.removeItem(KEYS.IN_PROGRESS);
    } catch {
      // ignore
    }
    return;
  }
  safeWrite(KEYS.IN_PROGRESS, session);
}

export function clearInProgress() {
  saveInProgress(null);
}

export function loadBookmarks() {
  const data = safeRead(KEYS.BOOKMARKS, []);
  return Array.isArray(data) ? data : [];
}

export function toggleBookmark(questionId) {
  const current = new Set(loadBookmarks());
  if (current.has(questionId)) {
    current.delete(questionId);
  } else {
    current.add(questionId);
  }
  const arr = [...current];
  safeWrite(KEYS.BOOKMARKS, arr);
  return arr;
}
