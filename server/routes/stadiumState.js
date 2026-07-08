import { Router } from "express";
import { getState } from "../lib/state.js";

const router = Router();

router.get("/", (req, res) => {
  res.json(getState());
});

export default router;
