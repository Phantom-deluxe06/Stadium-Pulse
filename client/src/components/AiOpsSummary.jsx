export default function AiOpsSummary({ summary, loading, error }) {
  return (
    <div className="card ai-summary-card">
      <h2 className="section-title">AI Ops Summary</h2>
      {loading && !summary && (
        <p style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
          <span className="spinner" /> Generating situation summary...
        </p>
      )}
      {error && !summary && <p style={{ color: "var(--signal)" }}>{error}</p>}
      {summary && (
        <>
          <p>{summary.summary}</p>
          {summary.actions?.map((action) => (
            <div className="action-item" key={action.rank}>
              <span className="action-rank">{action.rank}</span>
              <div className="action-body">
                <strong>{action.action}</strong>
                <span>{action.reason}</span>
              </div>
            </div>
          ))}
          {summary.fallback && (
            <p style={{ marginTop: "0.75rem", fontSize: "0.78rem", color: "var(--steel-light)" }}>
              Showing the last summary — regeneration is down right now.
            </p>
          )}
        </>
      )}
    </div>
  );
}
