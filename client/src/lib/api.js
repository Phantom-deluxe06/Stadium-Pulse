async function handle(res) {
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

export async function fetchStadiumState() {
  const res = await fetch("/api/stadium-state");
  return handle(res);
}

export async function sendChatMessage(message) {
  const res = await fetch("/api/chat", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ message }),
  });
  return handle(res);
}

export async function fetchOpsSummary(refresh = false) {
  const res = await fetch(`/api/ops-summary${refresh ? "?refresh=true" : ""}`);
  return handle(res);
}

export async function submitItinerary(payload) {
  const res = await fetch("/api/itinerary", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  return handle(res);
}
