import express from "express";
import cors from "cors";
import path from "path";
import { fileURLToPath } from "url";
import { isConfigured } from "./lib/gemini.js";
import stadiumStateRouter from "./routes/stadiumState.js";
import chatRouter from "./routes/chat.js";
import opsSummaryRouter from "./routes/opsSummary.js";
import itineraryRouter from "./routes/itinerary.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// Builds the Express app without binding a port, starting the WebSocket
// server, or starting the simulation loop — so it can be mounted under
// supertest (or any other host) without side effects.

/**
 * Create and configure the Express application with all API routes and
 * static-file serving. Does **not** bind a port or start the WebSocket /
 * simulation — call this from `index.js` or from test harnesses.
 * @returns {import('express').Express} Configured Express app.
 */
export function createApp() {
  const app = express();
  app.use(cors());
  app.use(express.json());

  app.get("/api/health", (req, res) => {
    res.json({ ok: true, geminiConfigured: isConfigured() });
  });

  app.use("/api/stadium-state", stadiumStateRouter);
  app.use("/api/chat", chatRouter);
  app.use("/api/ops-summary", opsSummaryRouter);
  app.use("/api/itinerary", itineraryRouter);

  // Serve the built frontend in production (single-process deployment).
  const clientDist = path.join(__dirname, "..", "client", "dist");
  app.use(express.static(clientDist));
  app.get("*", (req, res, next) => {
    if (req.path.startsWith("/api")) return next();
    res.sendFile(path.join(clientDist, "index.html"), (err) => {
      if (err) next();
    });
  });

  return app;
}
