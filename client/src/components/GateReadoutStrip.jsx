import { congestionLevel } from "../lib/congestion";

export default function GateReadoutStrip({ gates }) {
  return (
    <div className="readout-strip">
      {gates.map((gate) => {
        const level = congestionLevel(gate);
        return (
          <div key={gate.id} className={`readout-chip readout-chip--${level}`}>
            <span className="readout-chip__name">{gate.name}</span>
            <span className="readout-chip__value">
              {gate.current_wait_minutes}
              <small>min</small>
            </span>
            <span className="readout-chip__value" style={{ fontSize: "0.8rem" }}>
              {gate.crowd_density}
              <small>% density</small>
            </span>
          </div>
        );
      })}
    </div>
  );
}
