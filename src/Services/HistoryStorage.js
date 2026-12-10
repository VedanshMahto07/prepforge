import { supabase } from "./Supabase.js";

const STORAGE_KEY = "prepforge_interview_history";

// ─── LocalStorage Helpers ─────────────────────────────────────────────────────

export function getInterviewHistory() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveInterviewSession(session) {
  try {
    const history = getInterviewHistory().filter((item) => item.id !== session.id);
    const updated = [session, ...history].slice(0, 50);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
    return updated;
  } catch {
    return [];
  }
}

export function deleteInterviewSession(id) {
  try {
    const history = getInterviewHistory().filter((item) => item.id !== id);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(history));
    return history;
  } catch {
    return [];
  }
}

export function clearInterviewHistory() {
  try {
    localStorage.removeItem(STORAGE_KEY);
    return [];
  } catch {
    return [];
  }
}

// ─── Cloud Sync (Supabase Postgres) ───────────────────────────────────────────

function mapDbRowToSession(row) {
  return {
    id: row.id,
    role: row.role,
    difficulty: row.difficulty,
    interviewType: row.interview_type || "Technical",
    questions: row.questions || [],
    answers: row.answers || [],
    isFallback: Boolean(row.is_fallback),
    overallScore: row.overall_score,
    analysis: row.analysis || null,
    createdAt: row.created_at,
    synced: true,
  };
}

export async function fetchUserHistory(userId) {
  const local = getInterviewHistory();
  if (!supabase || !userId) return local;

  try {
    const { data, error } = await supabase
      .from("interview_sessions")
      .select("*")
      .eq("user_id", userId)
      .order("created_at", { ascending: false })
      .limit(50);

    if (error) throw error;
    const cloudSessions = (data || []).map(mapDbRowToSession);
    const cloudIds = new Set(cloudSessions.map((s) => s.id));
    const localOnly = local.filter((s) => !cloudIds.has(s.id));

    // Backfill any local-only sessions to Supabase when signed in
    if (localOnly.length > 0) {
      Promise.all(localOnly.map((s) => saveSessionToCloud(s, userId))).catch(
        () => {}
      );
    }

    return [...cloudSessions, ...localOnly].sort(
      (a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0)
    );
  } catch (err) {
    console.error("Failed to fetch cloud history:", err);
    return local;
  }
}

async function saveSessionToCloud(session, userId) {
  if (!supabase || !userId) return;

  const row = {
    id: String(session.id),
    user_id: userId,
    role: session.role || "General",
    difficulty: session.difficulty || "Medium",
    interview_type: session.interviewType || "Technical",
    questions: session.questions || [],
    answers: session.answers || [],
    is_fallback: Boolean(session.isFallback),
    overall_score:
      typeof session.overallScore === "number"
        ? Math.round(session.overallScore)
        : null,
    analysis: session.analysis || null,
    created_at: session.createdAt || new Date().toISOString(),
  };

  const { error } = await supabase
    .from("interview_sessions")
    .upsert(row, { onConflict: "id" });

  if (error) {
    // Fallback to plain insert if UPDATE RLS policy is not yet enabled
    const { error: insertError } = await supabase
      .from("interview_sessions")
      .insert(row);
    if (insertError) {
      console.error("Supabase sync error:", insertError.message);
    }
  }
}

export async function saveSessionWithSync(session, userId) {
  saveInterviewSession(session);
  await saveSessionToCloud(session, userId);
}

export async function publishSessionForShare(session, userId) {
  if (!supabase || !userId) {
    throw new Error("Sign in to publish a shareable report link.");
  }

  const row = {
    id: String(session.id),
    user_id: userId,
    role: session.role || "General",
    difficulty: session.difficulty || "Medium",
    interview_type: session.interviewType || "Technical",
    questions: session.questions || [],
    answers: session.answers || [],
    is_fallback: Boolean(session.isFallback),
    is_public: true,
    overall_score:
      typeof session.overallScore === "number"
        ? Math.round(session.overallScore)
        : null,
    analysis: session.analysis || null,
    created_at: session.createdAt || new Date().toISOString(),
  };

  const { error } = await supabase
    .from("interview_sessions")
    .upsert(row, { onConflict: "id" });

  if (error) {
    throw new Error(error.message || "Failed to publish report.");
  }
  return `${window.location.origin}/share/${encodeURIComponent(row.id)}`;
}

export async function fetchSharedSession(id) {
  if (!supabase || !id) return null;
  try {
    const { data, error } = await supabase
      .from("interview_sessions")
      .select("*")
      .eq("id", id)
      .eq("is_public", true)
      .maybeSingle();

    if (error || !data) return null;
    return mapDbRowToSession(data);
  } catch {
    return null;
  }
}

export async function deleteSessionWithSync(id, userId) {
  const localUpdated = deleteInterviewSession(id);
  if (!supabase || !userId) return localUpdated;

  try {
    await supabase
      .from("interview_sessions")
      .delete()
      .eq("id", id)
      .eq("user_id", userId);
    return await fetchUserHistory(userId);
  } catch (err) {
    console.error("Failed to delete cloud session:", err);
    return localUpdated;
  }
}

export async function clearHistoryWithSync(userId) {
  clearInterviewHistory();
  if (!supabase || !userId) return [];

  try {
    await supabase
      .from("interview_sessions")
      .delete()
      .eq("user_id", userId);
  } catch (err) {
    console.error("Failed to clear cloud history:", err);
  }
  return [];
}
