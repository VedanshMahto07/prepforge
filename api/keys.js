import { GoogleGenerativeAI } from "@google/generative-ai";
import {
  encryptApiKey,
  getAuthenticatedUser,
  getSupabaseAdmin,
} from "./_utils.js";

async function validateGeminiKey(apiKey) {
  const genAI = new GoogleGenerativeAI(apiKey);
  const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash-lite" });
  const result = await model.generateContent("Reply with OK");
  return Boolean(result?.response?.text());
}

export default async function handler(req, res) {
  const user = await getAuthenticatedUser(req);
  if (!user) {
    return res.status(401).json({ error: "Authentication required." });
  }

  const admin = getSupabaseAdmin();
  if (!admin) {
    return res.status(500).json({
      error: "Server database credentials (SUPABASE_SERVICE_ROLE_KEY) not configured.",
    });
  }

  if (req.method === "GET") {
    const { data, error } = await admin
      .from("user_preferences")
      .select("gemini_key_last4, gemini_key_active")
      .eq("user_id", user.id)
      .maybeSingle();

    if (error) {
      return res.status(500).json({ error: error.message });
    }

    return res.status(200).json({
      hasKey: Boolean(data?.gemini_key_active && data?.gemini_key_last4),
      last4: data?.gemini_key_last4 || null,
      isActive: Boolean(data?.gemini_key_active),
    });
  }

  if (req.method === "POST") {
    const rawKey = String(req.body?.apiKey || "").trim();
    if (!rawKey || rawKey.length < 20) {
      return res.status(400).json({ error: "Please enter a valid Gemini API key." });
    }

    try {
      await validateGeminiKey(rawKey);
    } catch (err) {
      const msg = String(err?.message || "").toLowerCase();
      if (msg.includes("quota") || msg.includes("429")) {
        return res.status(400).json({
          error: "This Gemini API key is valid but has exceeded its quota.",
        });
      }
      return res.status(400).json({
        error: "Invalid or inactive Gemini API key. Please check it in Google AI Studio.",
      });
    }

    const encrypted = encryptApiKey(rawKey);
    const last4 = rawKey.slice(-4);

    const { error } = await admin.from("user_preferences").upsert(
      {
        user_id: user.id,
        encrypted_gemini_key: encrypted,
        gemini_key_last4: last4,
        gemini_key_active: true,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "user_id" }
    );

    if (error) {
      return res.status(500).json({ error: error.message });
    }

    return res.status(200).json({
      hasKey: true,
      last4,
      isActive: true,
    });
  }

  if (req.method === "DELETE") {
    const { error } = await admin
      .from("user_preferences")
      .update({
        encrypted_gemini_key: null,
        gemini_key_last4: null,
        gemini_key_active: false,
        updated_at: new Date().toISOString(),
      })
      .eq("user_id", user.id);

    if (error) {
      return res.status(500).json({ error: error.message });
    }

    return res.status(200).json({ hasKey: false, last4: null, isActive: false });
  }

  return res.status(405).json({ error: "Method not allowed" });
}
