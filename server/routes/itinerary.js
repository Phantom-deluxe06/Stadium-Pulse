/**
 * @module routes/itinerary
 * @description POST /api/itinerary — accepts fan preferences (seat section,
 * arrival time, interests) and returns a personalized game-day plan
 * grounded in live stadium state. Falls back gracefully without Gemini.
 */
import { Router } from "express";
import { generateItinerary, isConfigured } from "../lib/gemini.js";
import { getBestGate } from "../lib/state.js";

const router = Router();

router.post("/", async (req, res) => {
  const { seatSection, arrivalTime, interests } = req.body || {};

  if (!isConfigured()) {
    const gate = getBestGate();
    return res.status(503).json({
      error: "AI planner is not configured (missing GEMINI_API_KEY).",
      fallback: true,
      plan: `The AI planner is offline right now. Quick tip: ${gate.name} is fastest, at ${gate.current_wait_minutes} minutes.`,
    });
  }

  try {
    const result = await generateItinerary({ seatSection, arrivalTime, interests });
    res.json({ ...result, fallback: false });
  } catch (err) {
    console.error("[itinerary] Gemini call failed:", err.message);
    const gate = getBestGate();
    res.status(200).json({
      error: "AI planner failed to respond.",
      fallback: true,
      plan: `The AI planner hit a snag. Quick tip: ${gate.name} is fastest, at ${gate.current_wait_minutes} minutes.`,
    });
  }
});

export default router;
