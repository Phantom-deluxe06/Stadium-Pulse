// Shared thresholds so gate coloring is consistent between the dashboard
// grid and any severity badges.
export function congestionLevel(gate) {
  const score = gate.current_wait_minutes + gate.crowd_density * 0.2;
  if (score >= 30) return "high";
  if (score >= 16) return "medium";
  return "low";
}

export function severityLevel(severity) {
  const s = String(severity || "").toLowerCase();
  if (s === "high") return "high";
  if (s === "medium") return "medium";
  return "low";
}
