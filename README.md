# StadiumPulse

A full-stack GenAI web app for FIFA World Cup 2026 stadium operations: a multilingual Fan Assistant chatbot and an AI-powered Ops Command Dashboard, both grounded in a live (simulated) stadium data feed, wrapped in a "matchday at night" visual identity.

## Stack

- **Frontend**: React + Vite, custom design system (no UI kit), mobile-first
- **Backend**: Node.js + Express, WebSocket live updates (`ws`)
- **AI**: Google Gemini (`@google/generative-ai`) with function/tool calling for grounding
- **Data**: In-memory mock stadium state seeded from `server/stadiumState.json`, perturbed every 5s

## Project layout

```
StadiumPulse/
  server/
    index.js              Express app, WebSocket server, boot sequence
    stadiumState.json      Seed data: 6 gates, 4 concessions, 3 incidents
    lib/
      state.js              In-memory state + 5s simulation loop + lookup helpers
      gemini.js             Gemini client, tool declarations, grounded prompts
    routes/
      stadiumState.js       GET  /api/stadium-state
      chat.js                POST /api/chat
      opsSummary.js          GET  /api/ops-summary
      itinerary.js            POST /api/itinerary
  client/
    src/
      main.jsx, App.jsx     Router, theme switching, global alert host
      context/
        StadiumStateContext.jsx   Shares one live WS/polling connection app-wide
      hooks/
        useStadiumState.js        WebSocket client with polling fallback
        useIncidentAlerts.js      Diffs incident feed, queues broadcast alerts
      pages/
        FanAssistant.jsx      / — chat UI
        OpsDashboard.jsx      /ops — dashboard
        Itinerary.jsx         /plan — itinerary form
      components/
        StadiumBowl.jsx        Signature oval SVG gate/concession heatmap
        BroadcastAlert.jsx     Lower-third incident alert
        GateReadoutStrip.jsx, ConcessionList.jsx, IncidentList.jsx, AiOpsSummary.jsx, NavBar.jsx
      lib/
        api.js, arc.js, congestion.js
      styles/index.css       All design tokens + both theme moods in one stylesheet
  package.json             Root scripts to run both together
```

## Setup

### 1. Install dependencies

```bash
npm run install:all
```

(This runs `npm install` in both `server/` and `client/`.)

### 2. Configure your Gemini API key

```bash
cp .env.example .env
```

Edit `.env` and set:

```
GEMINI_API_KEY=your_gemini_api_key_here
GEMINI_MODEL=gemini-2.5-flash-lite
PORT=4000
```

Get a key from [Google AI Studio](https://aistudio.google.com/apikey). The app **runs without a key**, but AI features (chat, ops summary, itinerary) fall back to plain data-only responses instead of Gemini-generated ones — the fallback path is there so you can see the app is alive even without a key.

The server explicitly loads `.env` from the repo root (`server/index.js` resolves the path relative to itself), so it works regardless of which directory the process is launched from.

> **Free-tier quota note**: Gemini's free tier caps requests per-minute *and* per-day, separately for each model. Quota resets don't carry over between models, so if one model's daily cap gets exhausted from testing, switching `GEMINI_MODEL` to a different model (e.g. `gemini-2.5-flash-lite` vs `gemini-2.5-flash`) gives you a fresh quota bucket immediately instead of waiting for a reset. The app degrades gracefully into fallback responses either way — it won't crash.

### 3. Run the app (one command)

```bash
npm run dev
```

This starts the backend (`http://localhost:4000`) and the Vite dev server (`http://localhost:5173`) together, with the frontend proxying `/api` and `/ws` to the backend. Open **http://localhost:5173**.

### Alternative: single-process production run

```bash
npm run build          # builds the React app into client/dist
npm start               # Express serves the API + the built frontend on one port
```

Then open **http://localhost:4000** — one process, one port.

## Features

### 1. Fan Assistant (`/`)
Mobile-first chat UI, light "chalk" mood. Every factual claim (gate waits, queue lengths, menus, incidents) is fetched by Gemini via **function calling** against the live mock state — the model cannot invent gate numbers or wait times. Fans can write in any language; the assistant detects it, replies in the same language, and tags the reply with a small "Translated from X" badge.

### 2. Ops Command Dashboard (`/ops`)
Dark control-room mood. The centerpiece is the **Stadium Bowl** — an oval SVG built from the live gate/concession data, not a generic grid: 6 gate segments around the outer ring, 4 concession zones on an inner ring, color-coded by congestion, with a restrained glow pulse on anything backed up. A mono-font gate readout strip, concession list, and incident feed sit alongside it. An **AI Ops Summary** panel sends the full current state to Gemini and asks for a 2-3 sentence situation summary plus 2-3 ranked recommended actions, written like control-room shorthand. It regenerates automatically every ~15s, or on-demand via "Refresh summary".

New incidents anywhere in the live feed trigger a **broadcast-style lower-third alert** (like a TV sports graphic) that slides in from the bottom of the screen on any page, auto-dismissing after ~6s.

### 3. Plan My Day (`/plan`)
Optional itinerary feature. A short form (seat section, arrival time, interests) generates a personalized game-day plan — best gate, arrival buffer, and a matching concession — grounded in the same live state.

## Visual identity: "matchday at night"

One shared stylesheet (`client/src/styles/index.css`) defines every color and font as a CSS variable — nothing is hardcoded per-component.

**Tokens**

| Token | Value | Use |
|---|---|---|
| `--night` | `#0D1321` | Ops dashboard background |
| `--turf` | `#1B4332` | Structural accents (borders, chat bubbles) — not large backgrounds |
| `--chalk` | `#F5F3EE` | Fan app background |
| `--floodlight` | `#FFD23F` | Primary accent: CTAs, highlights, positive status |
| `--signal` | `#E63946` | Alerts only — high-severity incidents, errors |
| `--steel` | `#4A5568` | Secondary text, borders, dividers |

A handful of derived tints (`--night-800`, `--chalk-dim`, `--turf-bright`, `--floodlight-dim`, `--signal-dim`) extend these for surfaces and status coloring without introducing any new hues.

**Type**: Anton for headlines, gate labels, and big status text; Inter for body copy and chat; JetBrains Mono for every live number on the dashboard (wait times, queue counts, timestamps, ranks) — a deliberate "broadcast data feed" treatment.

**Two moods, one system**: the top nav is always the dark "broadcast bug" bar tying both pages together; the page body underneath switches mood by route (`theme-fan` = light/chalk, `theme-ops` = dark/night), both drawing from the same token set.

**Motion** is deliberately restrained: the lower-third alert slides/fades in ~300ms, high-congestion bowl segments pulse slowly (2.4s loop) — nothing else animates, and all of it is disabled under `prefers-reduced-motion`.

## How grounding works

- **Chat**: Gemini is given four tools (`get_gate_wait`, `get_best_gate`, `get_concession_info`, `get_incidents_near`) backed directly by the in-memory state. The system prompt forbids answering factual questions without calling a tool first, and nudges the model to combine tools (e.g. gate + nearby concession) into one complete answer.
- **Ops summary / Itinerary**: the current stadium state JSON is embedded directly into the prompt, with explicit instructions not to invent entities beyond what's listed.
- If the Gemini call fails or the API key is missing, every endpoint returns a **graceful fallback** (`fallback: true`) built from the same deterministic mock data, so the app never breaks — it just gets less eloquent.

## 60-second demo script

1. Open the **Fan Assistant** (`/`) and ask in Spanish:
   > "¿Dónde puedo comer algo rápido cerca de una entrada con poca espera?"

   Watch it detect Spanish, call `get_best_gate` + `get_concession_info` under the hood, and reply in Spanish with a "Translated from Spanish" tag — naming the actual low-wait gate and a real concession stand from the live state.
2. Switch to the **Ops Dashboard** (`/ops`) in another tab. Point out the same gate/concession numbers reflected in the Stadium Bowl and readout strip, and the **AI Ops Summary** panel referencing current congestion and recommending an action (e.g. redirecting fans from a busy gate).
3. Leave the ops dashboard open for a bit — when the simulation adds a new incident, a broadcast-style lower-third alert slides in from the bottom, showing the same proactive-alert data path a real ops room would see.
4. Wait ~5–10 seconds and refresh either view — the wait times, queue lengths, and AI summary all shift together, showing the whole app is reading from one shared, continuously simulated stadium state.

## Notes

- No external database — state lives in memory in `server/lib/state.js`, seeded from `server/stadiumState.json` on boot and reset on restart.
- WebSocket (`/ws`) pushes state on every simulation tick; the frontend automatically falls back to polling `GET /api/stadium-state` if the socket can't connect. One connection is shared app-wide via `StadiumStateContext`, so the ops dashboard and the incident-alert system both read from the same live feed.
- All focus states are visible (`:focus-visible` outlines in floodlight) and the fan app is mobile-first responsive; the ops dashboard's two-column layout collapses to one column under 800px.

## Assumptions & Constraints

- **No persistent database** — state lives in memory, seeded from `stadiumState.json` on boot. A restart resets everything to the initial seed, which is intentional for a demo/hackathon context.
- **Mock data only** — there is no integration with a real stadium system. The simulation loop in `state.js` perturbs numbers every 5 seconds to mimic a live feed.
- **Single-match scope** — the app is designed around one active game at one venue, not a multi-venue tournament view.
- **Gemini free tier** — the app is built to run on Gemini's free-tier quota. It degrades gracefully (fallback responses, no crashes) when the API key is missing or quota is exhausted.
- **No authentication** — this is a prototype. There is no login, no role-based access, and no rate-limiting beyond what Gemini's own API enforces.
- **Single-language codebase** — the server and client are both JavaScript (ES modules). No TypeScript, no build-time type checking.
