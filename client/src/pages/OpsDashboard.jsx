import { useEffect, useRef, useState } from "react";
import { useStadiumStateContext } from "../context/StadiumStateContext.jsx";
import { fetchOpsSummary } from "../lib/api";
import StadiumBowl from "../components/StadiumBowl.jsx";
import GateReadoutStrip from "../components/GateReadoutStrip.jsx";
import ConcessionList from "../components/ConcessionList.jsx";
import IncidentList from "../components/IncidentList.jsx";
import AiOpsSummary from "../components/AiOpsSummary.jsx";

const REFRESH_MS = 15000;

function fastestGate(gates) {
  return [...gates].sort(
    (a, b) => a.current_wait_minutes + a.crowd_density * 0.2 - (b.current_wait_minutes + b.crowd_density * 0.2)
  )[0];
}

export default function OpsDashboard() {
  const { state, connection } = useStadiumStateContext();
  const [summary, setSummary] = useState(null);
  const [summaryLoading, setSummaryLoading] = useState(true);
  const [summaryError, setSummaryError] = useState(null);
  const intervalRef = useRef(null);

  async function loadSummary(refresh = false) {
    setSummaryLoading(true);
    setSummaryError(null);
    try {
      const res = await fetchOpsSummary(refresh);
      setSummary(res);
    } catch (err) {
      setSummaryError(err.message);
    } finally {
      setSummaryLoading(false);
    }
  }

  useEffect(() => {
    loadSummary();
    intervalRef.current = setInterval(() => loadSummary(), REFRESH_MS);
    return () => clearInterval(intervalRef.current);
  }, []);

  if (!state) {
    const isError = connection === "error";
    return (
      <div className="page">
        {isError ? (
          <div className="error-banner" style={{ maxWidth: 480 }}>
            <p><strong>Unable to reach the stadium data server.</strong></p>
            <p style={{ marginTop: "0.35rem", fontSize: "0.9rem" }}>
              Check that the backend is running and that <code>VITE_API_BASE_URL</code> is set correctly.
            </p>
            <button
              className="btn btn--ghost"
              style={{ marginTop: "0.75rem" }}
              onClick={() => window.location.reload()}
            >
              Retry
            </button>
          </div>
        ) : (
          <p style={{ display: "flex", alignItems: "center", gap: "0.5rem", color: "var(--steel-light)" }}>
            <span className="spinner spinner--dark" /> Pulling live gate data...
          </p>
        )}
      </div>
    );
  }

  const fastest = fastestGate(state.gates);

  return (
    <div className="page">
      <div className="page-header-row">
        <div>
          <h1>Ops Command</h1>
          <p>Gates, lines, and incidents, live.</p>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
          <span className="live-dot">{connection === "live" ? "Live feed" : "Polling"}</span>
          <button className="btn btn--ghost" onClick={() => loadSummary(true)} disabled={summaryLoading}>
            Refresh summary
          </button>
        </div>
      </div>

      <div className="callout-strip">
        {fastest.name} is fastest right now — <span className="mono">{fastest.current_wait_minutes} min</span>
      </div>

      <div className="dashboard-columns">
        <div>
          <div className="card bowl-card">
            <h2 className="section-title">Stadium bowl</h2>
            <StadiumBowl gates={state.gates} concessions={state.concessions} />
            <div className="bowl-legend">
              <span className="bowl-legend__item">
                <span className="bowl-legend__dot" style={{ background: "var(--status-low)" }} />
                Moving fast
              </span>
              <span className="bowl-legend__item">
                <span className="bowl-legend__dot" style={{ background: "var(--status-medium)" }} />
                Building up
              </span>
              <span className="bowl-legend__item">
                <span className="bowl-legend__dot" style={{ background: "var(--status-high)" }} />
                Backed up
              </span>
            </div>
          </div>
          <div className="card" style={{ padding: "1rem 1.1rem", marginBottom: "1rem" }}>
            <h2 className="section-title">Gate readout</h2>
            <GateReadoutStrip gates={state.gates} />
          </div>
          <ConcessionList concessions={state.concessions} />
        </div>
        <div>
          <AiOpsSummary summary={summary} loading={summaryLoading} error={summaryError} />
          <IncidentList incidents={state.incidents} />
        </div>
      </div>

      <p className="stale-note">Last updated {new Date(state.lastUpdated).toLocaleTimeString()}</p>
    </div>
  );
}
