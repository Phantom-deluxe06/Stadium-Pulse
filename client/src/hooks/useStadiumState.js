import { useEffect, useRef, useState } from "react";
import { fetchStadiumState } from "../lib/api";

// Live stadium state via WebSocket, with automatic fallback to polling
// if the socket can't connect (e.g. restrictive proxy/network).
export function useStadiumState() {
  const [state, setState] = useState(null);
  const [connection, setConnection] = useState("connecting"); // connecting | live | polling
  const pollRef = useRef(null);

  useEffect(() => {
    let ws;
    let cancelled = false;

    function startPolling() {
      if (pollRef.current) return;
      setConnection("polling");
      const poll = async () => {
        try {
          const data = await fetchStadiumState();
          if (!cancelled) setState(data);
        } catch {
          // keep last known state on transient poll errors
        }
      };
      poll();
      pollRef.current = setInterval(poll, 5000);
    }

    try {
      const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
      ws = new WebSocket(`${protocol}//${window.location.host}/ws`);

      ws.onopen = () => {
        if (!cancelled) setConnection("live");
      };
      ws.onmessage = (event) => {
        try {
          const msg = JSON.parse(event.data);
          if (msg.type === "stadium-state" && !cancelled) setState(msg.data);
        } catch {
          // ignore malformed frame
        }
      };
      ws.onerror = () => {
        ws.close();
      };
      ws.onclose = () => {
        if (!cancelled) startPolling();
      };
    } catch {
      startPolling();
    }

    return () => {
      cancelled = true;
      if (ws) ws.close();
      if (pollRef.current) clearInterval(pollRef.current);
    };
  }, []);

  return { state, connection };
}
