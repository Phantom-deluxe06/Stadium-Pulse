import { useEffect, useRef, useState } from "react";

// Watches the live incident feed and surfaces newly-appeared incidents as
// one-at-a-time broadcast alerts. The first snapshot seen is treated as
// already-known (no alert storm on initial page load).
export function useIncidentAlerts(incidents) {
  const [queue, setQueue] = useState([]);
  const seenIds = useRef(new Set());
  const initialized = useRef(false);

  useEffect(() => {
    if (!incidents) return;

    if (!initialized.current) {
      incidents.forEach((incident) => seenIds.current.add(incident.id));
      initialized.current = true;
      return;
    }

    const fresh = incidents.filter((incident) => !seenIds.current.has(incident.id));
    if (fresh.length) {
      fresh.forEach((incident) => seenIds.current.add(incident.id));
      setQueue((prev) => [...prev, ...fresh]);
    }
  }, [incidents]);

  function dismiss() {
    setQueue((prev) => prev.slice(1));
  }

  return { current: queue[0] || null, dismiss };
}
