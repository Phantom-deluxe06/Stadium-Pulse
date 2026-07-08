import { describe, it, expect, vi, beforeEach } from "vitest";
import { fetchStadiumState, sendChatMessage, handle } from "./api";

function mockFetchOnce(body, ok = true, status = ok ? 200 : 500) {
  global.fetch = vi.fn().mockResolvedValue({
    ok,
    status,
    json: async () => body,
  });
}

beforeEach(() => {
  vi.restoreAllMocks();
});

describe("fetchStadiumState", () => {
  it("calls fetch with the stadium-state URL and returns parsed JSON", async () => {
    const data = { gates: [], concessions: [], incidents: [] };
    mockFetchOnce(data);

    const result = await fetchStadiumState();

    expect(global.fetch).toHaveBeenCalledWith(expect.stringContaining("/api/stadium-state"));
    expect(result).toEqual(data);
  });
});

describe("sendChatMessage", () => {
  it("POSTs the message with the correct body and headers", async () => {
    const data = { detectedLanguage: "English", reply: "Gate 4 is fastest.", fallback: false };
    mockFetchOnce(data);

    const result = await sendChatMessage("Which gate is fastest?");

    expect(global.fetch).toHaveBeenCalledWith(
      expect.stringContaining("/api/chat"),
      expect.objectContaining({
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: "Which gate is fastest?" }),
      })
    );
    expect(result).toEqual(data);
  });
});

describe("handle", () => {
  it("throws an error with the body's message when response is not ok and has no fallback flag", async () => {
    const res = { ok: false, status: 500, json: async () => ({ error: "Server exploded" }) };

    await expect(handle(res)).rejects.toThrow("Server exploded");
  });

  it("throws a generic status-based error when not ok and the body has no error/message", async () => {
    const res = { ok: false, status: 503, json: async () => ({}) };

    await expect(handle(res)).rejects.toThrow("Request failed (503)");
  });

  it("returns the fallback body when response is not ok but has a fallback flag", async () => {
    const fallbackBody = { fallback: true, reply: "Offline tip", error: "AI down" };
    const res = { ok: false, status: 503, json: async () => fallbackBody };

    const result = await handle(res);

    expect(result).toEqual(fallbackBody);
  });

  it("returns the body as-is when the response is ok", async () => {
    const body = { gates: [] };
    const res = { ok: true, status: 200, json: async () => body };

    const result = await handle(res);

    expect(result).toEqual(body);
  });
});
