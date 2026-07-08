import dotenv from "dotenv";
import express from "express";
import cors from "cors";
import http from "http";
import path from "path";
import { fileURLToPath } from "url";
import { WebSocketServer } from "ws";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
// Load the repo-root .env regardless of which directory the process was
// launched from (npm --prefix changes cwd to server/).
dotenv.config({ path: path.join(__dirname, "..", ".env") });

const { getState, startSimulation } = await import("./lib/state.js");
const { isConfigured } = await import("./lib/gemini.js");
const { default: stadiumStateRouter } = await import("./routes/stadiumState.js");
const { default: chatRouter } = await import("./routes/chat.js");
const { default: opsSummaryRouter } = await import("./routes/opsSummary.js");
const { default: itineraryRouter } = await import("./routes/itinerary.js");

const PORT = process.env.PORT || 4000;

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

const server = http.createServer(app);
const wss = new WebSocketServer({ server, path: "/ws" });

function broadcast(snapshot) {
  const payload = JSON.stringify({ type: "stadium-state", data: snapshot });
  wss.clients.forEach((client) => {
    if (client.readyState === client.OPEN) client.send(payload);
  });
}

wss.on("connection", (ws) => {
  ws.send(JSON.stringify({ type: "stadium-state", data: getState() }));
});

startSimulation(broadcast);

server.listen(PORT, () => {
  console.log(`StadiumPulse server listening on http://localhost:${PORT}`);
  console.log(`Gemini configured: ${isConfigured()}`);
});
