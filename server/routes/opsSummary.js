/**
 * @module routes/opsSummary
 * @description GET /api/ops-summary — returns an AI-generated situation
 * summary and ranked recommended actions, with a 15-second in-memory cache
 * and request coalescing to avoid redundant Gemini calls.
 */
import { Router } from "express";
import { generateOpsSummary, isConfigured } from "../lib/gemini.js";

const router = Router();

const REGENERATE_INTERVAL_MS = 15000;
let cache = null; // { summary, actions, generatedAt }
let cachedAt = 0;
let inFlight = null;

/**
 * Build a static fallback response when the AI summary is unavailable.
 * @param {string} errorMessage - Description of why the summary failed.
 * @returns {{summary: string, actions: Array, generatedAt: string, fallback: true, error: string}}
 */
function fallbackSummary(errorMessage) {
  return {
    summary: "AI summary is offline right now. Live gate, queue, and incident data below is still current.",
    actions: [],
    generatedAt: new Date().toISOString(),
    fallback: true,
    error: errorMessage,
  };
}

router.get("/", async (req, res) => {
  const forceRefresh = req.query.refresh === "true";
  const isStale = Date.now() - cachedAt > REGENERATE_INTERVAL_MS;

  if (!isConfigured()) {
    return res.status(503).json(fallbackSummary("Missing GEMINI_API_KEY"));
  }

  if (cache && !isStale && !forceRefresh) {
    return res.json({ ...cache, fallback: false, cached: true });
  }

  if (!inFlight) {
    inFlight = generateOpsSummary()
      .then((result) => {
        cache = result;
        cachedAt = Date.now();
        return result;
      })
      .finally(() => {
        inFlight = null;
      });
  }

  try {
    const result = await inFlight;
    res.json({ ...result, fallback: false, cached: false });
  } catch (err) {
    console.error("[ops-summary] Gemini call failed:", err.message);
    if (cache) {
      return res.json({ ...cache, fallback: true, cached: true, error: err.message });
    }
    res.status(200).json(fallbackSummary(err.message));
  }
});

export default router;
