import { annularSectorPath, midpoint } from "../lib/arc";
import { congestionLevel } from "../lib/congestion";

const CX = 200;
const CY = 200;
const GATE_OUTER_R = 192;
const GATE_INNER_R = 132;
const ZONE_OUTER_R = 112;
const ZONE_INNER_R = 82;
const PITCH_R = 72;

function queueLevel(queueLength) {
  if (queueLength >= 15) return "high";
  if (queueLength >= 7) return "medium";
  return "low";
}

function shortGateLabel(name) {
  const match = name.match(/gate\s*\d+/i);
  return (match ? match[0] : name).toUpperCase();
}

export default function StadiumBowl({ gates, concessions }) {
  const gateSlice = 360 / gates.length;
  const zoneSlice = 360 / concessions.length;

  return (
    <div className="stadium-bowl-wrap">
      <svg
        className="stadium-bowl"
        viewBox="0 0 400 400"
        role="img"
        aria-label="Stadium bowl showing live gate wait times and concession queues"
      >
        <circle className="bowl-pitch" cx={CX} cy={CY} r={PITCH_R} />
        <circle className="bowl-pitch-line" cx={CX} cy={CY} r={PITCH_R * 0.55} />
        <line className="bowl-pitch-line" x1={CX - PITCH_R} y1={CY} x2={CX + PITCH_R} y2={CY} />

        {concessions.map((stand, i) => {
          const start = i * zoneSlice - 45;
          const end = start + zoneSlice;
          const level = queueLevel(stand.queue_length);
          const labelPos = midpoint(CX, CY, (ZONE_OUTER_R + ZONE_INNER_R) / 2, start, end);
          return (
            <g key={stand.id}>
              <path
                className={`bowl-concession-segment bowl-concession-segment--${level}`}
                d={annularSectorPath(CX, CY, ZONE_INNER_R, ZONE_OUTER_R, start, end)}
              >
                <title>
                  {stand.name}: {stand.queue_length} in line
                </title>
              </path>
              <text className="bowl-zone-label" x={labelPos.x} y={labelPos.y + 3}>
                {stand.queue_length}
              </text>
            </g>
          );
        })}

        {gates.map((gate, i) => {
          const start = i * gateSlice;
          const end = start + gateSlice;
          const level = congestionLevel(gate);
          const labelPos = midpoint(CX, CY, (GATE_OUTER_R + GATE_INNER_R) / 2, start, end);
          return (
            <g key={gate.id} className={level === "high" ? "bowl-segment-group--high" : ""}>
              <path
                className={`bowl-gate-segment bowl-gate-segment--${level}`}
                d={annularSectorPath(CX, CY, GATE_INNER_R, GATE_OUTER_R, start, end)}
              >
                <title>
                  {gate.name}: {gate.current_wait_minutes} min wait, {gate.crowd_density}% crowd density
                </title>
              </path>
              <text className="bowl-label" x={labelPos.x} y={labelPos.y - 6}>
                {shortGateLabel(gate.name)}
              </text>
              <text className="bowl-value" x={labelPos.x} y={labelPos.y + 12}>
                {gate.current_wait_minutes}m
              </text>
            </g>
          );
        })}
      </svg>

      <ul className="visually-hidden">
        {gates.map((gate) => (
          <li key={gate.id}>
            {gate.name}: {gate.current_wait_minutes} minute wait, {gate.crowd_density} percent crowd density.
          </li>
        ))}
        {concessions.map((stand) => (
          <li key={stand.id}>
            {stand.name}: {stand.queue_length} people in line.
          </li>
        ))}
      </ul>
    </div>
  );
}
