/**
 * @module routes/chat
 * @description POST /api/chat — accepts a fan message, runs it through the
 * Gemini tool-calling chat flow, and returns a grounded reply with detected
 * language. Falls back to a plain-data response if Gemini is unavailable.
 */
import { Router } from "express";
import { chatWithAssistant, isConfigured } from "../lib/gemini.js";
import { getBestGate, getIncidentsNear } from "../lib/state.js";

const router = Router();

router.post("/", async (req, res) => {
  const { message } = req.body || {};
  if (!message || typeof message !== "string" || !message.trim()) {
    return res.status(400).json({ error: "A non-empty 'message' string is required." });
  }

  if (!isConfigured()) {
    return res.status(503).json({
      error: "AI assistant is not configured (missing GEMINI_API_KEY).",
      fallback: true,
      detectedLanguage: "English",
      reply:
        "The AI assistant is offline right now, but here's the live picture: " +
        `${getBestGate().name} is fastest right now, and there ${getIncidentsNear().length === 1 ? "is" : "are"} ${getIncidentsNear().length} incident${getIncidentsNear().length === 1 ? "" : "s"} active stadium-wide.`,
    });
  }

  try {
    const { detectedLanguage, reply } = await chatWithAssistant(message.trim());
    res.json({ detectedLanguage, reply, fallback: false });
  } catch (err) {
    console.error("[chat] Gemini call failed:", err.message);
    res.status(200).json({
      error: "AI assistant failed to respond.",
      fallback: true,
      detectedLanguage: "English",
      reply: `The AI assistant hit a snag. Quick fact in the meantime: ${getBestGate().name} is fastest right now.`,
    });
  }
});

export default router;
