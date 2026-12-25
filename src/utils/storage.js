const KEYS = {
  HISTORY: 'gate_cse_pyq_history_v1',
  IN_PROGRESS: 'gate_cse_pyq_in_progress_v1',
  SAVED_TESTS: 'gate_cse_pyq_saved_tests_v1',
  BOOKMARKS: 'gate_cse_pyq_bookmarks_v1',
  IMPORTANT: 'gate_cse_pyq_important_v1',
  IMPORTANT_NOTES: 'gate_cse_pyq_important_notes_v1',
  REVISED: 'gate_cse_pyq_revised_v1',
  ANSWER_UPLOADS: 'gate_cse_pyq_answer_uploads_v1',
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
  } catch (error) {
    console.error(`Failed to write to localStorage for key ${key}:`, error);
    // Try to clear old data if storage is full
    if (error.name === 'QuotaExceededError') {
      console.warn('LocalStorage quota exceeded, attempting to clear old data');
      try {
        // Clear answer uploads as they take most space
        const answerUploads = JSON.parse(localStorage.getItem(KEYS.ANSWER_UPLOADS) || '{}');
        if (Object.keys(answerUploads).length > 0) {
          console.log('Clearing answer uploads to free space');
          localStorage.setItem(KEYS.ANSWER_UPLOADS, '{}');
          // Retry the write
          localStorage.setItem(key, JSON.stringify(value));
          return true;
        }
      } catch (retryError) {
        console.error('Failed to retry write after clearing uploads:', retryError);
      }
    }
    return false;
  }
}

export function loadHistory() {
  try {
    const data = safeRead(KEYS.HISTORY, []);
    return Array.isArray(data) ? data : [];
  } catch (error) {
    console.error('Error loading history:', error);
    return [];
  }
}

export function saveHistoryAttempt(attempt) {
  try {
    const list = loadHistory();
    const updated = [attempt, ...list.filter((item) => item.id !== attempt.id)];
    const success = safeWrite(KEYS.HISTORY, updated);
    if (!success) {
      console.error('Failed to save history attempt - localStorage may be full');
    }
    return updated;
  } catch (error) {
    console.error('Error saving history attempt:', error);
    return loadHistory();
  }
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
  const legacy = safeRead(KEYS.IN_PROGRESS, null);
  const all = loadSavedTests();
  if (legacy && !all.some((s) => s.sessionId === legacy.sessionId)) {
    saveTestSession({ ...legacy, sessionId: legacy.sessionId || `legacy-${Date.now()}` });
    try { localStorage.removeItem(KEYS.IN_PROGRESS); } catch { /* ignore */ }
  }
  return loadSavedTests()[0] || null;
}

export function saveInProgress(session) {
  if (session) saveTestSession(session);
}

export function clearInProgress() {
  saveInProgress(null);
}

// ─── SAVED TESTS (Multiple in-progress tests) ───────────────────────────────

/**
 * Returns array of saved test sessions (multiple in-progress tests)
 */
export function loadSavedTests() {
  const data = safeRead(KEYS.SAVED_TESTS, []);
  return Array.isArray(data) ? data : [];
}

/**
 * Save a test session to the saved tests list
 */
export function saveTestSession(session) {
  if (!session) return [];
  const identified = { ...session, sessionId: session.sessionId || `session-${Date.now()}-${Math.random().toString(36).slice(2)}` };
  const savedTests = loadSavedTests();
  const filtered = savedTests.filter((s) => s.sessionId !== identified.sessionId);
  // Add/update the session
  const updated = [
    {
      ...identified,
      savedAt: new Date().toISOString(),
    },
    ...filtered,
  ];
  safeWrite(KEYS.SAVED_TESTS, updated);
  return updated;
}

/**
 * Delete a saved test session by testId
 */
export function deleteSavedTest(testId) {
  const updated = loadSavedTests().filter((s) => s.sessionId !== testId);
  safeWrite(KEYS.SAVED_TESTS, updated);
  return updated;
}

/**
 * Clear all saved tests
 */
export function clearAllSavedTests() {
  safeWrite(KEYS.SAVED_TESTS, []);
  return [];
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

// ─── IMPORTANT QUESTIONS ────────────────────────────────────────────────────

/**
 * Returns array of important question IDs (string[]).
 */
export function loadImportant() {
  const data = safeRead(KEYS.IMPORTANT, []);
  return Array.isArray(data) ? data : [];
}

/**
 * Toggle a question in/out of the important list.
 * Returns the updated array.
 */
export function toggleImportant(questionId) {
  const current = new Set(loadImportant());
  if (current.has(questionId)) {
    current.delete(questionId);
  } else {
    current.add(questionId);
  }
  const arr = [...current];
  safeWrite(KEYS.IMPORTANT, arr);
  return arr;
}

/**
 * Remove a question from important entirely.
 */
export function removeImportant(questionId) {
  const updated = loadImportant().filter((id) => id !== questionId);
  safeWrite(KEYS.IMPORTANT, updated);
  return updated;
}

// ─── IMPORTANT QUESTION NOTES ───────────────────────────────────────────────

/**
 * Returns map of { [questionId]: noteString }.
 */
export function loadImportantNotes() {
  const data = safeRead(KEYS.IMPORTANT_NOTES, {});
  return data && typeof data === 'object' ? data : {};
}

/**
 * Save or delete a note for a question.
 * Pass null/empty string to clear.
 */
export function saveImportantNote(questionId, note) {
  const notes = loadImportantNotes();
  if (!note || !note.trim()) {
    delete notes[questionId];
  } else {
    notes[questionId] = note.trim();
  }
  safeWrite(KEYS.IMPORTANT_NOTES, notes);
  return notes;
}

// ─── REVISION TRACKING ──────────────────────────────────────────────────────

/**
 * Returns set of question IDs that have been revised (string[]).
 */
export function loadRevised() {
  const data = safeRead(KEYS.REVISED, []);
  return Array.isArray(data) ? data : [];
}

/**
 * Mark a question as revised. Returns updated array.
 */
export function markRevised(questionId) {
  const current = new Set(loadRevised());
  current.add(questionId);
  const arr = [...current];
  safeWrite(KEYS.REVISED, arr);
  return arr;
}

/**
 * Unmark a question as revised. Returns updated array.
 */
export function unmarkRevised(questionId) {
  const updated = loadRevised().filter((id) => id !== questionId);
  safeWrite(KEYS.REVISED, updated);
  return updated;
}

/**
 * Bulk-mark all supplied IDs as revised (after completing a revision test).
 */
export function markAllRevised(questionIds) {
  const current = new Set(loadRevised());
  for (const id of questionIds) current.add(id);
  const arr = [...current];
  safeWrite(KEYS.REVISED, arr);
  return arr;
}

// ─── ANSWER UPLOADS ─────────────────────────────────────────────────────────

/**
 * Returns map of { questionId: [{ dataUrl, fileName, fileType, uploadedAt }] }
 * Stores uploaded answer images/PDFs for each question (multiple uploads supported).
 */
export function loadAnswerUploads() {
  const data = safeRead(KEYS.ANSWER_UPLOADS, {});
  // Ensure each question has an array
  const result = {};
  for (const [qid, value] of Object.entries(data || {})) {
    result[qid] = Array.isArray(value) ? value : value ? [value] : [];
  }
  return result;
}

/**
 * Add an uploaded answer for a question (supports multiple uploads).
 * dataUrl: base64 encoded image/PDF data
 * fileName: original file name
 * fileType: MIME type (e.g., 'image/jpeg', 'application/pdf')
 */
export function saveAnswerUpload(questionId, dataUrl, fileName, fileType) {
  const uploads = loadAnswerUploads();
  if (!uploads[questionId]) {
    uploads[questionId] = [];
  }
  uploads[questionId].push({
    dataUrl,
    fileName,
    fileType,
    uploadedAt: new Date().toISOString(),
  });
  safeWrite(KEYS.ANSWER_UPLOADS, uploads);
  return uploads;
}

/**
 * Reorder uploads for a question.
 * questionId: the question ID
 * newOrder: array of upload indices in the desired order
 */
export function reorderAnswerUploads(questionId, newOrder) {
  const uploads = loadAnswerUploads();
  if (!uploads[questionId]) return uploads;
  const currentUploads = uploads[questionId];
  uploads[questionId] = newOrder.map((idx) => currentUploads[idx]);
  safeWrite(KEYS.ANSWER_UPLOADS, uploads);
  return uploads;
}

/**
 * Delete a specific uploaded answer for a question by index.
 */
export function deleteAnswerUpload(questionId, index) {
  const uploads = loadAnswerUploads();
  if (!uploads[questionId]) return uploads;
  uploads[questionId] = uploads[questionId].filter((_, i) => i !== index);
  if (uploads[questionId].length === 0) {
    delete uploads[questionId];
  }
  safeWrite(KEYS.ANSWER_UPLOADS, uploads);
  return uploads;
}

/**
 * Delete all uploads for a question.
 */
export function deleteAllAnswerUploads(questionId) {
  const uploads = loadAnswerUploads();
  delete uploads[questionId];
  safeWrite(KEYS.ANSWER_UPLOADS, uploads);
  return uploads;
}

/**
 * Bulk save answer uploads (e.g., when submitting a test).
 * uploads: { questionId: [{ dataUrl, fileName, fileType, uploadedAt }] }
 */
export function saveBulkAnswerUploads(uploads) {
  safeWrite(KEYS.ANSWER_UPLOADS, uploads);
  return uploads;
}
