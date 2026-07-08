import { useEffect, useRef, useState } from "react";
import { fetchStadiumState } from "../lib/api";

const CONNECT_TIMEOUT_MS = 15000; // give up and show error after 15s with no data

// Derive the WebSocket URL from VITE_API_BASE_URL (Render backend) when set,
// otherwise fall back to the current page host (local dev with Vite proxy).
function getWsUrl() {
  const apiBase = import.meta.env.VITE_API_BASE_URL;
  if (apiBase) {
    try {
      const url = new URL(apiBase);
      const protocol = url.protocol === "https:" ? "wss:" : "ws:";
      return `${protocol}//${url.host}/ws`;
    } catch {
      // malformed env var — fall through to default
    }
  }
  const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
  return `${protocol}//${window.location.host}/ws`;
}

// Live stadium state via WebSocket, with automatic fallback to polling
// if the socket can't connect (e.g. restrictive proxy/network).

/**
 * React hook that maintains a live stadium-state snapshot via WebSocket,
 * automatically falling back to polling `GET /api/stadium-state` every 5 s
 * if the WebSocket cannot connect. Flips to `"error"` after 15 s with no data.
 * @returns {{state: Object|null, connection: "connecting"|"live"|"polling"|"error"}}
 */
export function useStadiumState() {
  const [state, setState] = useState(null);
  const [connection, setConnection] = useState("connecting"); // connecting | live | polling | error
  const pollRef = useRef(null);
  const timeoutRef = useRef(null);

  useEffect(() => {
    let ws;
    let cancelled = false;

    // If we haven't received any data after CONNECT_TIMEOUT_MS, flip to error
    // so the UI can show a message instead of spinning forever.
    timeoutRef.current = setTimeout(() => {
      if (!cancelled && !state) {
        setConnection("error");
      }
    }, CONNECT_TIMEOUT_MS);

    function startPolling() {
      if (pollRef.current) return;
      setConnection("polling");
      const poll = async () => {
        try {
          const data = await fetchStadiumState();
          if (!cancelled) {
            setState(data);
            clearTimeout(timeoutRef.current);
          }
        } catch {
          // keep last known state on transient poll errors
        }
      };
      poll();
      pollRef.current = setInterval(poll, 5000);
    }

    try {
      ws = new WebSocket(getWsUrl());

      ws.onopen = () => {
        if (!cancelled) setConnection("live");
      };
      ws.onmessage = (event) => {
        try {
          const msg = JSON.parse(event.data);
          if (msg.type === "stadium-state" && !cancelled) {
            setState(msg.data);
            clearTimeout(timeoutRef.current);
          }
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
      clearTimeout(timeoutRef.current);
      if (ws) ws.close();
      if (pollRef.current) clearInterval(pollRef.current);
    };
  }, []);

  return { state, connection };
}
