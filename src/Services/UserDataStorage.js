const BOOKMARKS_KEY = "prepforge_bookmarks_v1";
const SETTINGS_KEY = "prepforge_user_settings_v1";

const DEFAULT_SETTINGS = {
  targetRole: "",
  defaultDifficulty: "Medium",
  defaultTimer: 0,
  weeklyGoal: 5,
};

// ─── Bookmarks ────────────────────────────────────────────────────────────────

export function getBookmarks() {
  try {
    const raw = localStorage.getItem(BOOKMARKS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function isQuestionBookmarked(questionText) {
  return getBookmarks().some((b) => b.question === questionText);
}

export function toggleBookmarkItem(item) {
  const current = getBookmarks();
  const exists = current.some((b) => b.question === item.question);
  const updated = exists
    ? current.filter((b) => b.question !== item.question)
    : [
        {
          question: item.question,
          role: item.role || "General",
          difficulty: item.difficulty || "Medium",
          suggestedAnswer: item.suggestedAnswer || "",
          savedAt: new Date().toISOString(),
        },
        ...current,
      ];

  try {
    localStorage.setItem(BOOKMARKS_KEY, JSON.stringify(updated));
  } catch {
    // Ignore storage errors
  }
  return updated;
}

export function enrichBookmarkAnswers(questions = [], questionScores = []) {
  const current = getBookmarks();
  if (!current.length || !questions.length || !questionScores.length) return;

  let changed = false;
  const updated = current.map((b) => {
    if (b.suggestedAnswer) return b;
    const idx = questions.indexOf(b.question);
    const aiAnswer = idx !== -1 ? questionScores[idx]?.suggestedAnswer : "";
    if (aiAnswer) {
      changed = true;
      return { ...b, suggestedAnswer: aiAnswer };
    }
    return b;
  });

  if (changed) {
    try {
      localStorage.setItem(BOOKMARKS_KEY, JSON.stringify(updated));
    } catch {
      // Ignore storage errors
    }
  }
}

// ─── User Settings & Weekly Goal ──────────────────────────────────────────────

export function getUserSettings() {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return { ...DEFAULT_SETTINGS };
    return { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

export function saveUserSettings(partial) {
  const next = { ...getUserSettings(), ...partial };
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage errors
  }
  return next;
}
