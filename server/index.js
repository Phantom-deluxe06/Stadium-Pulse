import dotenv from "dotenv";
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
const { createApp } = await import("./app.js");

const PORT = process.env.PORT || 4000;
const app = createApp();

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
