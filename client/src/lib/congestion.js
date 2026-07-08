// Shared thresholds so gate coloring is consistent between the dashboard
// grid and any severity badges.

/**
 * Compute a congestion tier for a gate based on its wait time and crowd density.
 * Score = `current_wait_minutes + crowd_density * 0.2`.
 * @param {{current_wait_minutes: number, crowd_density: number}} gate
 * @returns {"high" | "medium" | "low"} Congestion tier.
 */
export function congestionLevel(gate) {
  const score = gate.current_wait_minutes + gate.crowd_density * 0.2;
  if (score >= 30) return "high";
  if (score >= 16) return "medium";
  return "low";
}

/**
 * Normalize a severity string to a known tier for consistent CSS class mapping.
 * @param {string} severity - Raw severity value (e.g. "High", "medium", "LOW").
 * @returns {"high" | "medium" | "low"} Normalized severity tier.
 */
export function severityLevel(severity) {
  const s = String(severity || "").toLowerCase();
  if (s === "high") return "high";
  if (s === "medium") return "medium";
  return "low";
}
