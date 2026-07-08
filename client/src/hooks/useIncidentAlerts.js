import { useEffect, useRef, useState } from "react";

// Watches the live incident feed and surfaces newly-appeared incidents as
// one-at-a-time broadcast alerts. The first snapshot seen is treated as
// already-known (no alert storm on initial page load).

/**
 * React hook that diffs the live incident feed and queues newly-appeared
 * incidents for display as broadcast alerts. The first snapshot is treated
 * as "already known" to avoid an alert storm on page load.
 * @param {Array<{id: string, location: string, severity: string, description: string}>|null} incidents
 *   Live incident array from the stadium state feed.
 * @returns {{current: Object|null, dismiss: () => void}} The next alert to
 *   show (or null), and a function to dismiss it and advance the queue.
 */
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
