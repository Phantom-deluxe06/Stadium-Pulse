import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { randomUUID } from "crypto";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const STATE_PATH = path.join(__dirname, "..", "stadiumState.json");

const initial = JSON.parse(fs.readFileSync(STATE_PATH, "utf-8"));

// In-memory working copy. The JSON file on disk is only used as the seed;
// it is never written back to, so restarts always start from a clean slate.
const state = {
  gates: initial.gates.map((g) => ({ ...g })),
  concessions: initial.concessions.map((c) => ({ ...c })),
  incidents: initial.incidents.map((i) => ({ ...i })),
  lastUpdated: new Date().toISOString(),
};

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
const jitter = (spread) => Math.round((Math.random() * 2 - 1) * spread);

const INCIDENT_POOL = [
  { location: "Gate 2 - East Concourse", severity: "low", description: "Bag-check line backing up; extra staff dispatched." },
  { location: "Gate 3 - South Terrace", severity: "medium", description: "Ticket scanner malfunction on lane 4; fans rerouted to lane 5." },
  { location: "West Atrium Cafe", severity: "low", description: "Espresso machine down; cafe running reduced menu." },
  { location: "Section 118 Concourse", severity: "medium", description: "Spilled beverage causing a slip hazard; cleaning crew en route." },
  { location: "Gate 6 - Media Corner", severity: "low", description: "Credential check delay for press entrants." },
  { location: "Riverside Concourse", severity: "high", description: "Overcrowding reported near merchandise kiosk." },
];

function newIncident() {
  const template = INCIDENT_POOL[Math.floor(Math.random() * INCIDENT_POOL.length)];
  return {
    id: `inc-${randomUUID().slice(0, 8)}`,
    ...template,
    timestamp: new Date().toISOString(),
  };
}

function tick() {
  for (const gate of state.gates) {
    gate.current_wait_minutes = clamp(gate.current_wait_minutes + jitter(3), 1, 45);
    gate.crowd_density = clamp(gate.crowd_density + jitter(6), 5, 100);
  }

  for (const stand of state.concessions) {
    stand.queue_length = clamp(stand.queue_length + jitter(2), 0, 30);
  }

  // Occasionally add a new incident (capped so the list stays readable).
  if (state.incidents.length < 6 && Math.random() < 0.08) {
    state.incidents.push(newIncident());
  }

  // Occasionally resolve the oldest incident, but always keep at least one active.
  if (state.incidents.length > 1 && Math.random() < 0.1) {
    state.incidents.shift();
  }

  state.lastUpdated = new Date().toISOString();
}

let listeners = [];

/**
 * Start the 5-second simulation loop that jitters gate waits, crowd
 * densities, queue lengths, and occasionally adds/resolves incidents.
 * @param {(snapshot: Object) => void} [onTick] - Optional callback invoked
 *   with a fresh state snapshot after every tick (used for WebSocket broadcast).
 * @returns {NodeJS.Timeout} Interval handle.
 */
export function startSimulation(onTick) {
  if (onTick) listeners.push(onTick);
  return setInterval(() => {
    tick();
    const snapshot = getState();
    listeners.forEach((fn) => fn(snapshot));
  }, 5000);
}

/**
 * Return a shallow-cloned snapshot of the current stadium state.
 * Safe to serialize and send to clients without leaking internal refs.
 * @returns {{gates: Object[], concessions: Object[], incidents: Object[], lastUpdated: string}}
 */
export function getState() {
  return {
    gates: state.gates.map((g) => ({ ...g })),
    concessions: state.concessions.map((c) => ({ ...c })),
    incidents: state.incidents.map((i) => ({ ...i })),
    lastUpdated: state.lastUpdated,
  };
}

function norm(s) {
  return String(s || "").toLowerCase().trim();
}

/**
 * Find a gate by id or name, using fuzzy matching (substring, numeric).
 * @param {string} idOrName - Gate id (e.g. "gate-2") or name (e.g. "East Concourse").
 * @returns {Object|null} Matching gate object, or null if not found.
 */
export function findGate(idOrName) {
  const q = norm(idOrName);
  if (!q) return null;
  return (
    state.gates.find((g) => norm(g.id) === q) ||
    state.gates.find((g) => norm(g.name).includes(q) || q.includes(norm(g.name))) ||
    state.gates.find((g) => norm(g.name).replace(/[^0-9]/g, "") === q.replace(/[^0-9]/g, "") && q.match(/\d/)) ||
    null
  );
}

/**
 * Return the single best gate to enter through right now, scored by
 * `wait_minutes + crowd_density * 0.2` (lower is better).
 * @returns {Object} The gate object with the lowest congestion score.
 */
export function getBestGate() {
  return [...state.gates].sort(
    (a, b) => a.current_wait_minutes + a.crowd_density * 0.2 - (b.current_wait_minutes + b.crowd_density * 0.2)
  )[0];
}

/**
 * Find a concession stand by id, name, or a menu item it sells.
 * @param {string} idOrName - Stand id, name, or a food/drink item keyword.
 * @returns {Object|null} Matching concession object, or null if not found.
 */
export function findConcession(idOrName) {
  const q = norm(idOrName);
  if (!q) return null;
  return (
    state.concessions.find((c) => norm(c.id) === q) ||
    state.concessions.find((c) => norm(c.name).includes(q) || q.includes(norm(c.name))) ||
    state.concessions.find((c) => c.item_menu.some((item) => norm(item).includes(q))) ||
    null
  );
}

/**
 * Get active incidents near a location. Falls back to returning all
 * incidents when `location` is empty or nothing matches.
 * @param {string} [location] - Location keyword (e.g. "Gate 5", "Section 214").
 * @returns {Object[]} Array of matching (or all) incident objects.
 */
export function getIncidentsNear(location) {
  const q = norm(location);
  if (!q) return state.incidents.map((i) => ({ ...i }));
  const matches = state.incidents.filter((i) => norm(i.location).includes(q) || q.includes(norm(i.location)));
  return matches.length ? matches : state.incidents.map((i) => ({ ...i }));
}
