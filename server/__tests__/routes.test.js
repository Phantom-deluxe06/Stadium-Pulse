import request from "supertest";
import { createApp } from "../app.js";

// Mock the Gemini layer entirely so tests never hit the network or burn
// real API quota — routes are exercised end-to-end, Gemini is not.
jest.mock("../lib/gemini.js", () => ({
  isConfigured: () => true,
  chatWithAssistant: jest.fn().mockResolvedValue({
    detectedLanguage: "English",
    reply: "Gate 4 is fastest right now.",
  }),
  generateOpsSummary: jest.fn().mockResolvedValue({
    summary: "Stadium is operating normally with light congestion at most gates.",
    actions: [{ rank: 1, action: "Monitor Gate 5", reason: "Slightly elevated wait time." }],
  }),
  generateItinerary: jest.fn().mockResolvedValue({
    plan: "Use Gate 4 - West Atrium, arrive 30 minutes before kickoff, and grab a bite at West Atrium Cafe.",
  }),
}));

const app = createApp();

describe("GET /api/stadium-state", () => {
  it("returns 200 with gates, concessions, and incidents", async () => {
    const res = await request(app).get("/api/stadium-state");

    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty("gates");
    expect(res.body).toHaveProperty("concessions");
    expect(res.body).toHaveProperty("incidents");
    expect(Array.isArray(res.body.gates)).toBe(true);
    expect(res.body.gates.length).toBeGreaterThan(0);
  });
});

describe("POST /api/chat", () => {
  it("returns 200 with a reply for a valid message", async () => {
    const res = await request(app).post("/api/chat").send({ message: "Which gate is fastest?" });

    expect(res.status).toBe(200);
    expect(res.body.fallback).toBe(false);
    expect(res.body.reply).toBeTruthy();
  });

  it("returns 400 when the message is missing", async () => {
    const res = await request(app).post("/api/chat").send({});

    expect(res.status).toBe(400);
    expect(res.body).toHaveProperty("error");
  });

  it("returns 400 when the message is empty/whitespace", async () => {
    const res = await request(app).post("/api/chat").send({ message: "   " });

    expect(res.status).toBe(400);
  });
});

describe("GET /api/ops-summary", () => {
  it("returns 200 with a summary field", async () => {
    const res = await request(app).get("/api/ops-summary");

    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty("summary");
    expect(typeof res.body.summary).toBe("string");
  });
});

describe("POST /api/itinerary", () => {
  it("returns 200 for a valid payload", async () => {
    const res = await request(app)
      .post("/api/itinerary")
      .send({ seatSection: "Section 214", arrivalTime: "18:30", interests: ["Food"] });

    expect(res.status).toBe(200);
    expect(res.body.fallback).toBe(false);
    expect(res.body).toHaveProperty("plan");
  });
});
