/**
 * @module routes/stadiumState
 * @description GET /api/stadium-state — returns the current stadium state
 * snapshot (gates, concessions, incidents, lastUpdated).
 */
import { Router } from "express";
import { getState } from "../lib/state.js";

const router = Router();

router.get("/", (req, res) => {
  try {
    res.json(getState());
  } catch (err) {
    res.status(500).json({ error: "Failed to retrieve stadium state." });
  }
});

export default router;
