/* global process, Buffer */
import crypto from "node:crypto";
import { createClient } from "@supabase/supabase-js";

function getEncryptionKey() {
  const secret =
    process.env.KEY_ENCRYPTION_SECRET ||
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.GEMINI_API_KEYS ||
    process.env.GEMINI_API_KEY ||
    "prepforge-fallback-server-secret";

  return crypto.createHash("sha256").update(secret).digest();
}

export function encryptApiKey(plainKey) {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", getEncryptionKey(), iv);
  const encrypted = Buffer.concat([
    cipher.update(plainKey, "utf8"),
    cipher.final(),
  ]);
  const tag = cipher.getAuthTag();
  return `${iv.toString("base64")}:${tag.toString("base64")}:${encrypted.toString("base64")}`;
}

export function decryptApiKey(payload) {
  if (!payload || !payload.includes(":")) return null;
  const [ivB64, tagB64, encB64] = payload.split(":");
  if (!ivB64 || !tagB64 || !encB64) return null;

  const decipher = crypto.createDecipheriv(
    "aes-256-gcm",
    getEncryptionKey(),
    Buffer.from(ivB64, "base64")
  );
  decipher.setAuthTag(Buffer.from(tagB64, "base64"));
  const decrypted = Buffer.concat([
    decipher.update(Buffer.from(encB64, "base64")),
    decipher.final(),
  ]);
  return decrypted.toString("utf8");
}

export function getSupabaseAdmin() {
  const url = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceKey) return null;
  return createClient(url, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

export async function getAuthenticatedUser(req) {
  const authHeader = req.headers?.authorization || "";
  const token = authHeader.startsWith("Bearer ")
    ? authHeader.slice(7).trim()
    : "";
  if (!token) return null;

  const url = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
  const anonKey =
    process.env.SUPABASE_ANON_KEY || process.env.VITE_SUPABASE_ANON_KEY;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url || (!serviceKey && !anonKey)) return null;

  const client = createClient(url, serviceKey || anonKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const { data, error } = await client.auth.getUser(token);
  if (error || !data?.user) return null;
  return data.user;
}

const memoryRateLimits = new Map();
const MAX_MEMORY_RATE_KEYS = 2000;

export function getClientIp(req) {
  const forwarded = req.headers?.["x-forwarded-for"];
  if (typeof forwarded === "string" && forwarded.length > 0) {
    return forwarded.split(",")[0].trim();
  }
  return req.headers?.["x-real-ip"] || req.socket?.remoteAddress || "unknown";
}

/**
 * Rejects cross-origin browser calls and headless requests lacking a User-Agent.
 */
export function verifyRequestOrigin(req) {
  const ua = String(req.headers?.["user-agent"] || "").trim();
  if (!ua || ua.length < 6) {
    return { ok: false, status: 403, error: "Forbidden." };
  }

  const origin = req.headers?.origin;
  const host = req.headers?.host;
  if (origin && host) {
    try {
      const originHost = new URL(origin).host;
      if (originHost !== host) {
        return { ok: false, status: 403, error: "Cross-origin requests are not allowed." };
      }
    } catch {
      return { ok: false, status: 403, error: "Invalid origin." };
    }
  }

  return { ok: true };
}

export async function checkAndIncrementRateLimit(admin, rateKey, maxCount, windowMs) {
  const now = Date.now();

  const checkMemory = () => {
    const entry = memoryRateLimits.get(rateKey);
    if (!entry || now - entry.windowStart >= windowMs) {
      if (memoryRateLimits.size >= MAX_MEMORY_RATE_KEYS) {
        const oldestKey = memoryRateLimits.keys().next().value;
        if (oldestKey) memoryRateLimits.delete(oldestKey);
      }
      memoryRateLimits.set(rateKey, { count: 1, windowStart: now });
      return { allowed: true, remaining: maxCount - 1 };
    }
    if (entry.count >= maxCount) {
      return { allowed: false, remaining: 0 };
    }
    entry.count += 1;
    return { allowed: true, remaining: maxCount - entry.count };
  };

  if (!admin) {
    return checkMemory();
  }

  try {
    const { data, error } = await admin
      .from("api_rate_limits")
      .select("request_count, window_start")
      .eq("rate_key", rateKey)
      .maybeSingle();

    if (error) throw error;

    const windowStartMs = data?.window_start ? new Date(data.window_start).getTime() : 0;
    if (!data || now - windowStartMs >= windowMs) {
      const { error: upsertErr } = await admin.from("api_rate_limits").upsert(
        {
          rate_key: rateKey,
          request_count: 1,
          window_start: new Date(now).toISOString(),
        },
        { onConflict: "rate_key" }
      );
      if (upsertErr) throw upsertErr;
      return { allowed: true, remaining: maxCount - 1 };
    }

    if (data.request_count >= maxCount) {
      return { allowed: false, remaining: 0 };
    }

    const nextCount = data.request_count + 1;
    const { error: updateErr } = await admin
      .from("api_rate_limits")
      .update({
        request_count: nextCount,
      })
      .eq("rate_key", rateKey);
    if (updateErr) throw updateErr;

    return { allowed: true, remaining: maxCount - nextCount };
  } catch {
    return checkMemory();
  }
}
