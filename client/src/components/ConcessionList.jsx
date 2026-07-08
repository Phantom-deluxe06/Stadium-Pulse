function queueLevel(queueLength) {
  if (queueLength >= 15) return "high";
  if (queueLength >= 7) return "medium";
  return "low";
}

const LEVEL_COLORS = {
  low: { background: "rgba(47, 158, 110, 0.16)", color: "var(--status-low)" },
  medium: { background: "var(--floodlight-dim)", color: "var(--floodlight)" },
  high: { background: "var(--signal-dim)", color: "var(--signal)" },
};

export default function ConcessionList({ concessions }) {
  return (
    <div className="card" style={{ padding: "1rem 1.1rem" }}>
      <h2 className="section-title">Concessions</h2>
      {concessions.map((stand) => {
        const level = queueLevel(stand.queue_length);
        return (
          <div key={stand.id} className="concession-row">
            <div>
              <div className="concession-row__name">{stand.name}</div>
              <div className="concession-row__menu">{stand.item_menu.join(" · ")}</div>
            </div>
            <span className="queue-pill" style={LEVEL_COLORS[level]}>
              {stand.queue_length} in line
            </span>
          </div>
        );
      })}
    </div>
  );
}
