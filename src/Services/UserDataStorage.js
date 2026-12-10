import { supabase } from "./Supabase.js";

const BOOKMARKS_KEY = "prepforge_bookmarks_v1";
const SETTINGS_KEY = "prepforge_user_settings_v1";

const DEFAULT_SETTINGS = {
  targetRole: "",
  defaultDifficulty: "Medium",
  defaultTimer: 0,
  weeklyGoal: 5,
};

// ─── LocalStorage Helpers ─────────────────────────────────────────────────────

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

export function toggleBookmarkItem(item, userId) {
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

  if (userId) {
    syncPreferencesToCloud(userId, undefined, updated);
  }
  return updated;
}

export function enrichBookmarkAnswers(
  questions = [],
  questionScores = [],
  userId
) {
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
    if (userId) {
      syncPreferencesToCloud(userId, undefined, updated);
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

export function saveUserSettings(partial, userId) {
  const next = { ...getUserSettings(), ...partial };
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage errors
  }
  if (userId) {
    syncPreferencesToCloud(userId, next, undefined);
  }
  return next;
}

// ─── Cloud Sync (Supabase user_preferences) ───────────────────────────────────

export async function syncPreferencesToCloud(userId, settingsArg, bookmarksArg) {
  if (!supabase || !userId) return;
  try {
    const settings = settingsArg ?? getUserSettings();
    const bookmarks = bookmarksArg ?? getBookmarks();
    await supabase.from("user_preferences").upsert(
      {
        user_id: userId,
        settings,
        bookmarks,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "user_id" }
    );
  } catch {
    // Table may not exist yet; localStorage remains source of truth
  }
}

export async function fetchCloudPreferences(userId) {
  if (!supabase || !userId) {
    return { settings: getUserSettings(), bookmarks: getBookmarks() };
  }

  try {
    const { data, error } = await supabase
      .from("user_preferences")
      .select("settings, bookmarks")
      .eq("user_id", userId)
      .maybeSingle();

    if (error || !data) {
      return { settings: getUserSettings(), bookmarks: getBookmarks() };
    }

    const mergedSettings = { ...DEFAULT_SETTINGS, ...(data.settings || {}) };
    const cloudBookmarks = Array.isArray(data.bookmarks) ? data.bookmarks : [];
    const localBookmarks = getBookmarks();
    const seen = new Set(cloudBookmarks.map((b) => b.question));
    const mergedBookmarks = [
      ...cloudBookmarks,
      ...localBookmarks.filter((b) => !seen.has(b.question)),
    ];

    localStorage.setItem(SETTINGS_KEY, JSON.stringify(mergedSettings));
    localStorage.setItem(BOOKMARKS_KEY, JSON.stringify(mergedBookmarks));

    return { settings: mergedSettings, bookmarks: mergedBookmarks };
  } catch {
    return { settings: getUserSettings(), bookmarks: getBookmarks() };
  }
}
