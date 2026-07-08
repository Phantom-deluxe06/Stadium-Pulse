import { useEffect, useState } from "react";
import { severityLevel } from "../lib/congestion";

const AUTO_DISMISS_MS = 6000;
const EXIT_ANIMATION_MS = 300;

export default function BroadcastAlert({ incident, onDismiss }) {
  const [closing, setClosing] = useState(false);

  useEffect(() => {
    if (!incident) return;
    setClosing(false);
    const timer = setTimeout(() => setClosing(true), AUTO_DISMISS_MS);
    return () => clearTimeout(timer);
  }, [incident]);

  useEffect(() => {
    if (!closing) return;
    const timer = setTimeout(onDismiss, EXIT_ANIMATION_MS);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [closing]);

  if (!incident) return null;
  const level = severityLevel(incident.severity);
  const time = new Date(incident.timestamp).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });

  return (
    <div
      className={`lower-third lower-third--${level} ${closing ? "lower-third--exit" : "lower-third--enter"}`}
      role="alert"
      onClick={() => setClosing(true)}
    >
      <span className="lower-third__bar" aria-hidden="true" />
      <div className="lower-third__body">
        <div className="lower-third__headline">
          {level.toUpperCase()} — {incident.location}
        </div>
        <div className="lower-third__meta">
          {incident.description}
          <span className="lower-third__time">{time}</span>
        </div>
      </div>
    </div>
  );
}
