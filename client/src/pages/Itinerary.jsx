import { useState } from "react";
import { submitItinerary } from "../lib/api";

const INTEREST_OPTIONS = ["Food", "Merch", "Quick in, quick out"];

export default function Itinerary() {
  const [seatSection, setSeatSection] = useState("");
  const [arrivalTime, setArrivalTime] = useState("");
  const [interests, setInterests] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [result, setResult] = useState(null);

  function toggleInterest(option) {
    setInterests((prev) => (prev.includes(option) ? prev.filter((i) => i !== option) : [...prev, option]));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setResult(null);
    try {
      const res = await submitItinerary({ seatSection, arrivalTime, interests });
      setResult(res);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="page" style={{ maxWidth: 560 }}>
      <div className="page-header-row">
        <div>
          <h1>Plan My Day</h1>
          <p>Tell us your seat and plans — we'll build a route from live gate and line data.</p>
        </div>
      </div>

      <form className="card form-card" onSubmit={handleSubmit}>
        <div className="form-field">
          <label htmlFor="seatSection">Seat section</label>
          <input
            id="seatSection"
            placeholder="e.g. Section 214"
            value={seatSection}
            onChange={(e) => setSeatSection(e.target.value)}
          />
        </div>

        <div className="form-field">
          <label htmlFor="arrivalTime">Planned arrival time</label>
          <input
            id="arrivalTime"
            type="time"
            value={arrivalTime}
            onChange={(e) => setArrivalTime(e.target.value)}
          />
        </div>

        <div className="form-field">
          <label>Interests</label>
          <div className="checkbox-group">
            {INTEREST_OPTIONS.map((option) => (
              <button
                type="button"
                key={option}
                className={"checkbox-chip" + (interests.includes(option) ? " is-selected" : "")}
                onClick={() => toggleInterest(option)}
              >
                {option}
              </button>
            ))}
          </div>
        </div>

        <button type="submit" className="btn btn--primary" disabled={loading}>
          {loading ? <span className="spinner" /> : "Generate my plan"}
        </button>
      </form>

      {error && (
        <div className="error-banner" style={{ marginTop: "1rem" }}>
          {error}
        </div>
      )}

      {result && (
        <div className="card plan-result" style={{ marginTop: "1rem" }}>
          {result.fallback && (
            <div className="error-banner" style={{ marginBottom: "0.85rem" }}>
              AI planner unavailable — showing a quick fallback tip instead.
            </div>
          )}
          {result.plan}
        </div>
      )}
    </div>
  );
}
