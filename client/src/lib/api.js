const BASE_URL = import.meta.env.VITE_API_BASE_URL || "";

/**
 * Shared response handler for all API calls. Parses JSON and throws on
 * non-OK responses unless the body carries a `fallback: true` flag (which
 * indicates a graceful server-side degradation, not a hard error).
 * @param {Response} res - Fetch API Response object.
 * @returns {Promise<Object>} Parsed JSON body.
 * @throws {Error} If the response is not OK and is not a fallback.
 */
export async function handle(res) {
  let body;
  try {
    body = await res.json();
  } catch {
    body = null;
  }
  if (!res.ok && !(body && body.fallback)) {
    const message = (body && (body.error || body.message)) || `Request failed (${res.status})`;
    throw new Error(message);
  }
  return body;
}

/**
 * Fetch the current stadium state (gates, concessions, incidents).
 * @returns {Promise<Object>} Stadium state snapshot.
 */
export async function fetchStadiumState() {
  const res = await fetch(`${BASE_URL}/api/stadium-state`);
  return handle(res);
}

/**
 * Send a fan message to the AI chat assistant.
 * @param {string} message - The fan's chat message.
 * @returns {Promise<{detectedLanguage: string, reply: string, fallback: boolean}>}
 */
export async function sendChatMessage(message) {
  const res = await fetch(`${BASE_URL}/api/chat`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ message }),
  });
  return handle(res);
}

/**
 * Fetch the AI-generated ops summary (situation + recommended actions).
 * @param {boolean} [refresh=false] - If true, forces a fresh Gemini call
 *   instead of returning the cached summary.
 * @returns {Promise<{summary: string, actions: Array, generatedAt: string, fallback: boolean}>}
 */
export async function fetchOpsSummary(refresh = false) {
  const res = await fetch(`${BASE_URL}/api/ops-summary${refresh ? "?refresh=true" : ""}`);
  return handle(res);
}

/**
 * Submit fan preferences and receive a personalized game-day itinerary.
 * @param {Object} payload
 * @param {string} [payload.seatSection] - The fan's seat section.
 * @param {string} [payload.arrivalTime] - Planned arrival time.
 * @param {string[]|string} [payload.interests] - Fan interests (e.g. food types).
 * @returns {Promise<{plan: string, generatedAt: string, fallback: boolean}>}
 */
export async function submitItinerary(payload) {
  const res = await fetch(`${BASE_URL}/api/itinerary`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  return handle(res);
}
