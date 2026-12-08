import { useEffect, useRef } from "react";
import { api } from "../api";

const IDLE_TIMEOUT_MS = 15 * 60 * 1000; // 15 minutes

export default function GlobalHeartbeat({ auth }) {
  const lastActivityRef = useRef(Date.now());
  const isSystemIdleRef = useRef(false);

  useEffect(() => {
    if (!auth?.token) return;

    // In Electron desktop app, main.mjs runs an unthrottled Node-side 30s heartbeat
    // that cannot be suspended by Chromium backgroundThrottling when minimized.
    if (typeof window !== "undefined" && window.worktracker?.syncAuth) {
      window.worktracker.syncAuth(auth);
      return;
    }

    // Web browser fallback: track DOM interaction & tab visibility
    const onActivity = () => {
      lastActivityRef.current = Date.now();
      isSystemIdleRef.current = false;
    };

    const events = ["mousemove", "mousedown", "keydown", "touchstart", "scroll", "focus"];
    events.forEach((ev) => window.addEventListener(ev, onActivity, { passive: true }));

    const sendHeartbeat = async () => {
      try {
        const idleMs = Date.now() - lastActivityRef.current;
        if (isSystemIdleRef.current && idleMs > IDLE_TIMEOUT_MS) {
          return;
        }

        await api("/api/work-sessions/heartbeat", {
          method: "POST",
          token: auth.token,
        });
      } catch (err) {
        if (err?.status === 401 || err?.response?.status === 401) {
          console.warn("Heartbeat skipped: token expired or unauthorized");
          return;
        }
        console.error("Heartbeat failed:", err.message);
      }
    };

    const onVisibility = () => {
      if (!document.hidden) {
        onActivity();
        sendHeartbeat();
      }
    };
    document.addEventListener("visibilitychange", onVisibility);

    sendHeartbeat();
    const interval = setInterval(sendHeartbeat, 30000);

    return () => {
      clearInterval(interval);
      document.removeEventListener("visibilitychange", onVisibility);
      events.forEach((ev) => window.removeEventListener(ev, onActivity));
    };
  }, [auth?.token]);

  return null;
}
