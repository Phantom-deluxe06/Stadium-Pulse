import { GoogleGenerativeAI, SchemaType } from "@google/generative-ai";
import { getState, findGate, getBestGate, findConcession, getIncidentsNear } from "./state.js";

const apiKey = process.env.GEMINI_API_KEY;
const modelName = process.env.GEMINI_MODEL || "gemini-2.5-flash";

let genAI = null;
if (apiKey) {
  genAI = new GoogleGenerativeAI(apiKey);
}

/**
 * Whether a valid Gemini API key was provided at startup.
 * @returns {boolean}
 */
export function isConfigured() {
  return Boolean(genAI);
}

// --- Tool declarations shared with Gemini for the Fan Assistant -----------

const toolDeclarations = [
  {
    name: "get_gate_wait",
    description:
      "Get the current wait time (minutes) and crowd density (0-100) for a specific stadium gate, looked up by id or name (e.g. 'gate-2', 'Gate 2', 'East Concourse').",
    parameters: {
      type: SchemaType.OBJECT,
      properties: {
        gate_id: {
          type: SchemaType.STRING,
          description: "The gate id or name to look up.",
        },
      },
      required: ["gate_id"],
    },
  },
  {
    name: "get_best_gate",
    description:
      "Get the single best gate to enter through right now, based on the lowest combination of wait time and crowd density across all gates.",
    parameters: {
      type: SchemaType.OBJECT,
      properties: {},
    },
  },
  {
    name: "get_concession_info",
    description:
      "Get queue length and menu items for a specific concession stand, looked up by id, name, or a food/drink item it sells.",
    parameters: {
      type: SchemaType.OBJECT,
      properties: {
        stand_id: {
          type: SchemaType.STRING,
          description: "The concession stand id, name, or an item name to search for.",
        },
      },
      required: ["stand_id"],
    },
  },
  {
    name: "get_incidents_near",
    description:
      "Get active safety/operational incidents near a given location (gate name, concession name, or section). Returns all incidents if location is omitted or nothing matches.",
    parameters: {
      type: SchemaType.OBJECT,
      properties: {
        location: {
          type: SchemaType.STRING,
          description: "Location keyword to search incidents for, e.g. 'Gate 5' or 'Section 214'.",
        },
      },
      required: [],
    },
  },
];

function executeTool(name, args) {
  switch (name) {
    case "get_gate_wait": {
      const gate = findGate(args?.gate_id);
      return gate
        ? { found: true, ...gate }
        : { found: false, message: `No gate found matching "${args?.gate_id}".` };
    }
    case "get_best_gate": {
      return { found: true, ...getBestGate() };
    }
    case "get_concession_info": {
      const stand = findConcession(args?.stand_id);
      return stand
        ? { found: true, ...stand }
        : { found: false, message: `No concession stand found matching "${args?.stand_id}".` };
    }
    case "get_incidents_near": {
      const incidents = getIncidentsNear(args?.location);
      return { found: incidents.length > 0, incidents };
    }
    default:
      return { found: false, message: `Unknown tool: ${name}` };
  }
}

const CHAT_SYSTEM_INSTRUCTION = `You are "Pulse", the friendly on-site Fan Assistant for a FIFA World Cup 2026 stadium.
You help fans with questions about gate wait times, food/concessions, restrooms, and safety incidents.

Rules:
- You MUST use the provided tools to look up any factual, live data (gate wait times, crowd density, queue lengths, menu items, incidents). NEVER invent or guess gate numbers, wait times, queue lengths, or incident details.
- Be decisive and complete: if a fan's question touches multiple things (e.g. a low-wait gate AND nearby food), call ALL the relevant tools in the same turn and give one concrete, combined recommendation. Do not ask a clarifying question when you can just look up the answer instead.
- Gates and concession stands sharing the same area name are near each other (e.g. "Gate 4 - West Atrium" is near "West Atrium Cafe"). When asked for food/restrooms near a gate, call get_concession_info using that shared area keyword (e.g. "West Atrium") to find the nearby stand.
- If a tool reports "found: false", say clearly that you don't have data on that, and suggest an alternative (like the best available gate).
- Keep answers short, warm, and practical (2-4 sentences), suitable for a fan reading on their phone.
- Write in plain, active voice, like a helpful staffer, not a chatbot: "Gate 6 is fastest right now" rather than "The optimal gate route has been identified as Gate 6."
- Detect the language the fan wrote in. Respond ENTIRELY in that same language.
- Your response MUST start with a single line in the exact format: [LANG: <English name of the detected language>]
  followed by a newline, and then your full reply written in that detected language. Do not add anything else to that first line.`;

async function runToolCallingChat(model, userMessage) {
  const chat = model.startChat({ history: [] });
  let result = await chat.sendMessage(userMessage);

  // Loop until Gemini stops asking for tool calls (bounded to avoid runaway loops).
  for (let i = 0; i < 5; i++) {
    const calls = result.response.functionCalls();
    if (!calls || calls.length === 0) break;

    const responseParts = calls.map((call) => ({
      functionResponse: {
        name: call.name,
        response: executeTool(call.name, call.args),
      },
    }));

    result = await chat.sendMessage(responseParts);
  }

  return result.response.text();
}

/**
 * Send a fan message through the tool-calling chat flow and return the
 * assistant's grounded reply along with the detected language.
 * @param {string} userMessage - The fan's chat message (already trimmed).
 * @returns {Promise<{detectedLanguage: string, reply: string}>}
 * @throws {Error} If the Gemini API key is missing or the call fails.
 */
export async function chatWithAssistant(userMessage) {
  if (!genAI) {
    throw new Error("GEMINI_API_KEY is not configured");
  }

  const model = genAI.getGenerativeModel({
    model: modelName,
    systemInstruction: CHAT_SYSTEM_INSTRUCTION,
    tools: [{ functionDeclarations: toolDeclarations }],
  });

  const rawText = await runToolCallingChat(model, userMessage);

  const match = rawText.match(/^\[LANG:\s*([^\]]+)\]\s*\n?([\s\S]*)$/i);
  if (match) {
    return { detectedLanguage: match[1].trim(), reply: match[2].trim() };
  }
  return { detectedLanguage: "English", reply: rawText.trim() };
}

// --- Ops Command Summary ---------------------------------------------------

const opsSummarySchema = {
  type: SchemaType.OBJECT,
  properties: {
    summary: {
      type: SchemaType.STRING,
      description: "A 2-3 sentence plain-English situation summary of the stadium right now.",
    },
    actions: {
      type: SchemaType.ARRAY,
      description: "2-3 ranked recommended actions for stadium operations staff.",
      items: {
        type: SchemaType.OBJECT,
        properties: {
          rank: { type: SchemaType.NUMBER },
          action: { type: SchemaType.STRING, description: "A short, concrete recommended action." },
          reason: { type: SchemaType.STRING, description: "One sentence justifying the action using the live data." },
        },
        required: ["rank", "action", "reason"],
      },
    },
  },
  required: ["summary", "actions"],
};

/**
 * Generate an AI ops summary: a situation overview and 2-3 ranked
 * recommended actions, returned as structured JSON via Gemini's
 * `responseMimeType: "application/json"` mode.
 * @returns {Promise<{summary: string, actions: Array<{rank: number, action: string, reason: string}>, generatedAt: string}>}
 * @throws {Error} If the Gemini API key is missing or the call fails.
 */
export async function generateOpsSummary() {
  if (!genAI) {
    throw new Error("GEMINI_API_KEY is not configured");
  }

  const model = genAI.getGenerativeModel({
    model: modelName,
    generationConfig: {
      responseMimeType: "application/json",
      responseSchema: opsSummarySchema,
    },
  });

  const state = getState();
  const prompt = `You are an operations analyst for a FIFA World Cup 2026 stadium. Below is the CURRENT live stadium state as JSON. Base your summary and recommendations ONLY on this data — do not invent gates, stands, or incidents that are not listed.

STADIUM STATE:
${JSON.stringify(state, null, 2)}

Write a plain-English situation summary and 2-3 ranked recommended actions for the ops team (e.g. redirecting fans from a congested gate to a calmer one, adding staff to a busy concession, addressing an incident). Write like control-room shorthand for staff who need to act fast — direct and concrete ("Redirect fans from Gate 5 to Gate 4"), not chatbot prose ("It is recommended that fans be redirected").`;

  const result = await model.generateContent(prompt);
  const parsed = JSON.parse(result.response.text());
  return { ...parsed, generatedAt: new Date().toISOString() };
}

// --- Personalized Itinerary --------------------------------------------------

/**
 * Generate a personalized game-day itinerary grounded in live stadium state.
 * @param {Object} params
 * @param {string} [params.seatSection] - Fan's seat section.
 * @param {string} [params.arrivalTime] - Planned arrival time.
 * @param {string[]|string} [params.interests] - Fan interests (e.g. food preferences).
 * @returns {Promise<{plan: string, generatedAt: string}>}
 * @throws {Error} If the Gemini API key is missing or the call fails.
 */
export async function generateItinerary({ seatSection, arrivalTime, interests }) {
  if (!genAI) {
    throw new Error("GEMINI_API_KEY is not configured");
  }

  const model = genAI.getGenerativeModel({ model: modelName });

  const state = getState();
  const bestGate = getBestGate();
  const interestList = Array.isArray(interests) ? interests.join(", ") : String(interests || "");

  const prompt = `You are a stadium concierge for a FIFA World Cup 2026 match. Use ONLY the live stadium data below to build a short, personalized game-day plan. Do not invent gate numbers, wait times, or stand names that aren't listed.

FAN DETAILS:
- Seat section: ${seatSection || "not specified"}
- Planned arrival time: ${arrivalTime || "not specified"}
- Interests: ${interestList || "no particular preference"}

LIVE STADIUM STATE:
${JSON.stringify(state, null, 2)}

The best gate to recommend right now, based on live wait/crowd data, is: ${bestGate.name} (${bestGate.current_wait_minutes} min wait, ${bestGate.crowd_density}% crowd density).

Write a short (4-6 sentence) personalized game-day plan: which gate to use and why, a recommended arrival buffer in minutes before kickoff, and one nearby concession stand matching their interests (only recommend items that are actually in that stand's menu). Keep tone upbeat and concise.`;

  const result = await model.generateContent(prompt);
  return { plan: result.response.text().trim(), generatedAt: new Date().toISOString() };
}
