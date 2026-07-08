import { severityLevel } from "../lib/congestion";

export default function IncidentList({ incidents }) {
  return (
    <div className="card" style={{ padding: "1rem 1.1rem" }}>
      <h2 className="section-title">Incidents</h2>
      {incidents.length === 0 && (
        <p style={{ color: "var(--steel-light)", fontSize: "0.88rem" }}>No incidents right now.</p>
      )}
      {incidents.map((incident) => (
        <div key={incident.id} className="incident-item">
          <span className={`badge badge--${severityLevel(incident.severity)}`}>{incident.severity}</span>
          <div>
            <div style={{ fontWeight: 700, fontSize: "0.88rem", color: "var(--chalk)" }}>{incident.location}</div>
            <div style={{ fontSize: "0.85rem", color: "var(--steel-light)" }}>{incident.description}</div>
            <div className="incident-item__meta">
              {new Date(incident.timestamp).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
