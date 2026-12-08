import React, { useEffect, useRef, useState, useCallback } from "react";
import { api } from "../../api";
import { offlineManager } from "../../utils/offlineManager";

function getTodayYMD() {
  const d = new Date();
  const pad = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

function AdminOverlay({ auth }) {
  const [metrics, setMetrics] = useState({
    activeCount: 0,
    totalHours: "0.0",
    pendingCount: 0,
    loading: true,
  });

  async function loadMetrics() {
    if (!auth?.token) return;
    try {
      const data = await api("/api/work-sessions/admin/overlay-summary", { token: auth.token });
      setMetrics({
        activeCount: Number(data?.activeCount) || 0,
        totalHours: data?.totalHours || "0.0",
        pendingCount: Number(data?.pendingCount) || 0,
        loading: false,
      });
    } catch (err) {
      console.error("Failed to load admin overlay metrics:", err);
    }
  }

  useEffect(() => {
    // Elegant inline width for Admin overlay pill to comfortably fit all metrics
    window.worktracker?.resizeOverlay?.({
      width: 305,
      height: 30,
    });

    loadMetrics();

    // Auto-refresh metrics every 30 seconds while visible
    const interval = setInterval(() => {
      if (typeof document !== "undefined" && document.hidden) return;
      loadMetrics();
    }, 30000);

    const onVisibility = () => {
      if (!document.hidden) loadMetrics();
    };
    document.addEventListener("visibilitychange", onVisibility);

    // Refresh immediately whenever any employee starts, pauses, or stops work
    const offSessions = window.worktracker?.onSessionsChanged?.(() => loadMetrics());

    return () => {
      clearInterval(interval);
      document.removeEventListener("visibilitychange", onVisibility);
      if (typeof offSessions === "function") offSessions();
    };
  }, [auth?.token]);

  return (
    <div
      className="group flex items-center justify-between overflow-hidden select-none px-2.5 transition-all cursor-pointer rounded-full border border-slate-200 bg-white hover:border-slate-300 hover:shadow-md"
      style={{
        WebkitAppRegion: "drag",
        height: "30px",
        boxShadow: "0 2px 6px rgba(15,23,42,0.08), 0 0 0 1px rgba(15,23,42,0.04)",
      }}
      onClick={() => window.worktracker?.openMain?.()}
      title="Click to open Admin Dashboard"
    >
      <div
        className="flex items-center gap-2 text-[11px] leading-none w-full justify-between"
        style={{ WebkitAppRegion: "no-drag" }}
      >
        {/* Metric 1: Active Employees */}
        <div
          className="flex items-center gap-1.5 shrink-0"
          title={`${metrics.activeCount} employee${metrics.activeCount === 1 ? "" : "s"} currently active`}
        >
          <span className="relative flex h-2 w-2 items-center justify-center">
            <span
              className={`relative inline-flex rounded-full h-2 w-2 ${
                metrics.activeCount > 0 ? "bg-emerald-500" : "bg-slate-300"
              }`}
            />
          </span>
          <span className="font-bold text-slate-900 font-mono text-[12px]">{metrics.activeCount}</span>
          <span className="text-slate-500 text-[11px] font-medium">Active</span>
        </div>

        {/* Hairline Divider */}
        <div className="w-px h-3.5 bg-slate-200 shrink-0" />

        {/* Metric 2: Today's Total Hours */}
        <div
          className="flex items-center gap-1.5 shrink-0"
          title={`Total ${metrics.totalHours} team work hours logged today`}
        >
          <svg
            className="w-3.5 h-3.5 text-blue-500 shrink-0"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <circle cx="12" cy="12" r="10" />
            <polyline points="12 6 12 12 16 14" />
          </svg>
          <span className="font-bold text-slate-900 font-mono text-[12px]">{metrics.totalHours}h</span>
          <span className="text-slate-500 text-[11px] font-medium">Today</span>
        </div>

        {/* Hairline Divider */}
        <div className="w-px h-3.5 bg-slate-200 shrink-0" />

        {/* Metric 3: Pending Time Requests */}
        <div
          className="flex items-center gap-1.5 shrink-0"
          title={`${metrics.pendingCount} pending manual time request${metrics.pendingCount === 1 ? "" : "s"}`}
        >
          <svg
            className={`w-3.5 h-3.5 shrink-0 ${metrics.pendingCount > 0 ? "text-amber-500" : "text-slate-400"}`}
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
            <path d="M13.73 21a2 2 0 0 1-3.46 0" />
          </svg>
          {metrics.pendingCount > 0 ? (
            <span className="inline-flex items-center px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 text-amber-700 border border-amber-200/80 leading-none">
              {metrics.pendingCount} Req
            </span>
          ) : (
            <span className="text-slate-400 font-mono text-[11px]">0 Req</span>
          )}
        </div>

        {/* Hairline Divider */}
        <div className="w-px h-3.5 bg-slate-200 shrink-0" />

        {/* Reopen Action Icon */}
        <div
          className="w-5 h-5 flex items-center justify-center rounded-full text-slate-400 group-hover:text-blue-600 group-hover:bg-blue-50 transition-colors shrink-0"
          title="Open Admin Dashboard"
        >
          <svg
            className="w-3.5 h-3.5"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
            <polyline points="15 3 21 3 21 9" />
            <line x1="10" y1="14" x2="21" y2="3" />
          </svg>
        </div>
      </div>
    </div>
  );
}

export default function OverlayWidget() {
  const [auth, setAuth] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("auth") || "null");
    } catch {
      return null;
    }
  });

  useEffect(() => {
    const handleStorage = () => {
      try {
        setAuth(JSON.parse(localStorage.getItem("auth") || "null"));
      } catch {
        setAuth(null);
      }
    };
    const handleRefreshed = (e) => {
      if (e?.detail) setAuth(e.detail);
    };

    window.addEventListener("storage", handleStorage);
    window.addEventListener("auth:refreshed", handleRefreshed);
    return () => {
      window.removeEventListener("storage", handleStorage);
      window.removeEventListener("auth:refreshed", handleRefreshed);
    };
  }, []);

  if (!auth) return null;

  if (auth?.user?.role === "admin" || auth?.user?.role === "superadmin") {
    return <AdminOverlay auth={auth} />;
  }

  if (auth?.user?.role !== "employee") return null;

  return <EmployeeOverlayWidget auth={auth} />;
}

function EmployeeOverlayWidget({ auth }) {

  const [sessions, setSessions] = useState([]);
  const [activeSession, setActiveSession] = useState(null);
  const [elapsed, setElapsed] = useState(0);
  const [error, setError] = useState("");
  const [isOffline, setIsOffline] = useState(offlineManager.isOffline());

  const timerRef = useRef(null);
  const cardRef = useRef(null);
  const activeSessionRef = useRef(null);
  const sessionsRef = useRef([]);
  const lastMousePosRef = useRef({ x: 0, y: 0 });
  const pauseCooldownRef = useRef(0);
  const resumeInProgressRef = useRef(false);
  const actionLockRef = useRef(null);

  // 🔒 Mutex queue for strict sequential execution of session mutations (start/pause/resume/stop)
  const opChainRef = useRef(Promise.resolve());
  const enqueueSessionOp = useCallback((fn) => {
    const nextPromise = opChainRef.current.then(async () => {
      try {
        return await fn();
      } catch (err) {
        console.error("Session operation error in Overlay:", err);
      }
    });
    opChainRef.current = nextPromise.catch(() => {});
    return nextPromise;
  }, []);

  // Sync state with Electron main process and other windows
  useEffect(() => {
    activeSessionRef.current = activeSession;
    const isRunning = Boolean(
      activeSession && (activeSession.status === "active" || activeSession.status === "paused")
    );
    window.worktracker?.setTimerRunning?.(isRunning);

    const isTimerActive = Boolean(activeSession && activeSession.status === "active");
    window.dispatchEvent(
      new CustomEvent("timer:statusChanged", {
        detail: {
          isRunning: isTimerActive,
          status: activeSession?.status || "stopped",
        },
      })
    );
  }, [activeSession]);

  useEffect(() => {
    const unsub = offlineManager.subscribe((event, data) => {
      if (event === "networkStatus") setIsOffline(data.isOffline);
      if (event === "syncSuccess") loadSessions();
    });
    return unsub;
  }, []);

  // ---------- helpers ----------
  const fmt = (ms) => {
    const s = Math.floor(ms / 1000);
    const h = Math.floor(s / 3600);
    const m = Math.floor((s % 3600) / 60);
    const ss = s % 60;
    return `${String(h).padStart(2, "0")}:${String(m).padStart(
      2,
      "0"
    )}:${String(ss).padStart(2, "0")}`;
  };

  function clearTicker() {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
  }

  function startOverlayTicker(baseMinutes, startIso) {
    clearTicker();
    const baseMs = Math.max(0, (baseMinutes || 0) * 60000);
    const startMs = new Date(startIso).getTime();
    const tick = () => {
      if (typeof document !== "undefined" && document.hidden) return;
      setElapsed(baseMs + Math.max(0, Date.now() - startMs));
    };
    tick();
    timerRef.current = setInterval(tick, 1000);
  }

  async function loadSessions(retryCount = 0) {
    setError("");

    try {
      const now = new Date();
      const y = now.getFullYear();
      const m = String(now.getMonth() + 1).padStart(2, "0");
      const d = String(now.getDate()).padStart(2, "0");
      const today = `${y}-${m}-${d}`;

      const list = await api(`/api/work-sessions/my?from=${today}&to=${today}`, { token: auth.token });
      offlineManager.setOffline(false);
      setIsOffline(false);

      let arr = Array.isArray(list) ? [...list] : [];

      const lock = actionLockRef.current;
      if (lock) {
        if (lock.type === "start" && lock.session) {
          const hasServerActive = arr.some((s) => s.status === "active" && String(s._id) !== String(lock.tempId));
          if (!hasServerActive) {
            arr = [lock.session, ...arr.filter((s) => String(s._id) !== String(lock.tempId))];
          }
        } else if (lock.type === "stop" && lock.sessionId) {
          arr = arr.map((s) => (String(s._id) === String(lock.sessionId) || String(s._id).startsWith("temp-") ? { ...s, status: "stopped" } : s));
        } else if (lock.type === "pause" && lock.sessionId) {
          arr = arr.map((s) => (String(s._id) === String(lock.sessionId) ? { ...s, status: "paused" } : s));
        } else if (lock.type === "resume" && lock.sessionId) {
          arr = arr.map((s) => (String(s._id) === String(lock.sessionId) ? { ...s, status: "active" } : s));
        }
      } else if (activeSessionRef.current?._id && String(activeSessionRef.current._id).startsWith("temp-")) {
        const hasServerActive = arr.some((s) => s.status === "active");
        if (!hasServerActive) {
          arr = [activeSessionRef.current, ...arr.filter((s) => String(s._id) !== String(activeSessionRef.current._id))];
        }
      }

      setSessions(arr);
      sessionsRef.current = arr;

      const todayStr = getTodayYMD();
      const running = arr.find((x) => x.status === "active" && x.date === todayStr);
      const paused = arr.find((x) => x.status === "paused" && x.date === todayStr);

      // Strictly resolve to running/paused for TODAY or null
      let cur = running || paused || null;
      if (cur && cur.date && cur.date !== todayStr) {
        cur = null;
      }
      if (lock && lock.type === "stop") {
        cur = null;
      }
      const prevActive = activeSessionRef.current;
      const isAlreadyRunning =
        prevActive?.status === "active" &&
        cur?.status === "active" &&
        (String(prevActive?._id) === String(cur?._id) || String(prevActive?._id).startsWith("temp-")) &&
        timerRef.current !== null;

      setActiveSession(cur);
      activeSessionRef.current = cur;

      if (!isAlreadyRunning) {
        clearTicker();

        if (running) {
          startOverlayTicker(running.accumulatedMinutes || 0, running.currentStart || running.createdAt);
        } else if (paused) {
          setElapsed(Math.max(0, (paused.totalMinutes || 0) * 60000));
        } else {
          setElapsed(0);
        }
      }
    } catch (e) {
      console.error("Overlay: error loading sessions", e);

      // Check if offline
      if (e?.isOffline || !navigator.onLine || e?.status === 0) {
        offlineManager.setOffline(true);
        setIsOffline(true);

        const offSess = offlineManager.getOfflineSession();
        if (offSess && (offSess.status === "active" || offSess.status === "paused")) {
          const prevActive = activeSessionRef.current;
          const isAlreadyRunning =
            prevActive?.status === "active" &&
            offSess?.status === "active" &&
            (String(prevActive?._id) === String(offSess?._id) || String(prevActive?._id).startsWith("temp-")) &&
            timerRef.current !== null;

          setActiveSession(offSess);
          activeSessionRef.current = offSess;

          if (!isAlreadyRunning) {
            clearTicker();
            if (offSess.status === "active") {
              startOverlayTicker(offSess.accumulatedMinutes || 0, offSess.currentStart || offSess.createdAt);
            } else if (offSess.status === "paused") {
              setElapsed(Math.max(0, (offSess.totalMinutes || offSess.accumulatedMinutes || 0) * 60000));
            }
          }
          return;
        } else {
          setActiveSession(null);
          activeSessionRef.current = null;
          clearTicker();
          setElapsed(0);
          return;
        }
      }

      if (e?.isAuthExpired) {
        // api.js has already handled definitive expiration (401/403)
        return;
      }

      if (retryCount < 2 && !offlineManager.isOffline()) {
        setTimeout(() => loadSessions(retryCount + 1), 2000);
      }
    }
  }

  // ---------- mount / unmount ----------
  useEffect(() => {
    loadSessions();
    return () => clearTicker();
  }, []);

  // 🔄 Periodic auto-sync every 60 seconds (and on visibility restore) to keep overlay synced & recover offline state
  useEffect(() => {
    const syncInterval = setInterval(() => {
      if (typeof navigator === "undefined" || navigator.onLine) {
        if (typeof document !== "undefined" && document.hidden && !offlineManager.isOffline()) return;
        loadSessions();
      }
    }, 60000);

    const onVisibility = () => {
      if (!document.hidden) {
        const cur = activeSessionRef.current;
        if (cur?.status === "active") {
          const baseMs = Math.max(0, (cur.accumulatedMinutes || 0) * 60000);
          const start = new Date(cur.currentStart || cur.createdAt).getTime();
          setElapsed(baseMs + Math.max(0, Date.now() - start));
        }
        if (typeof navigator === "undefined" || navigator.onLine) {
          loadSessions();
        }
      }
    };
    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      clearInterval(syncInterval);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, []);

  // ---------- respond to sessions:changed from WorkTimer / main window ----------
  useEffect(() => {
    const off = window.worktracker?.onSessionsChanged?.(() => {
      loadSessions();
    });

    return () => {
      if (typeof off === "function") off();
    };
  }, []);

  useEffect(() => {
    window.worktracker?.resizeOverlay?.({
      width: 148,
      height: 30,
    });
  }, []);

  // 🖱️ Automatic resume after 15-second grace period on user activity (mouse movement, keypress, click, scroll)
  const handleUserActivity = (e) => {
    const todayStr = getTodayYMD();
    let cur = activeSessionRef.current || activeSession;
    if (cur && cur.date && cur.date !== todayStr) {
      setActiveSession(null);
      activeSessionRef.current = null;
      clearTicker();
      setElapsed(0);
      return;
    }

    // 🔒 1. STRICT: Only resume if currently paused today!
    // NEVER search or resurrect other arbitrary sessions from the list!
    if (!cur || cur.status !== "paused" || cur.date !== todayStr) return;

    // 🔒 2. 15-second protected grace period
    const cooldown = Math.max(
      pauseCooldownRef.current || 0,
      Number(localStorage.getItem("wt_pause_cooldown")) || 0
    );
    if (Date.now() < cooldown) return;

    // Filter optical sensor micro-jitter (require at least 8px movement)
    if (e && e.type === "mousemove") {
      if (!lastMousePosRef.current.initialized) {
        lastMousePosRef.current = { x: e.clientX, y: e.clientY, initialized: true };
        return;
      }
      const dist = Math.hypot(e.clientX - lastMousePosRef.current.x, e.clientY - lastMousePosRef.current.y);
      if (dist < 8) return;
      lastMousePosRef.current = { x: e.clientX, y: e.clientY, initialized: true };
    }

    const crossLock = Number(localStorage.getItem("wt_resume_lock_until") || 0);
    if (Date.now() < crossLock) return;

    if (resumeInProgressRef.current) return;
    resumeInProgressRef.current = true;
    localStorage.setItem("wt_resume_lock_until", String(Date.now() + 3000));
    const watchdog = setTimeout(() => {
      resumeInProgressRef.current = false;
    }, 5000);

    localStorage.removeItem("wt_pause_cooldown");
    localStorage.removeItem("wt_paused_session_id");
    localStorage.removeItem("wt_auto_paused");
    localStorage.removeItem("wt_idle_paused");
    localStorage.removeItem("wt_manual_paused");

    doResume().finally(() => {
      clearTimeout(watchdog);
      resumeInProgressRef.current = false;
      localStorage.removeItem("wt_resume_lock_until");
    });
  };

  useEffect(() => {
    const onMove = (e) => handleUserActivity(e);
    const onKey = (e) => handleUserActivity(e);
    const onClick = (e) => handleUserActivity(e);
    const onWheel = (e) => handleUserActivity(e);

    window.addEventListener("mousemove", onMove, { passive: true });
    window.addEventListener("keydown", onKey, { passive: true });
    window.addEventListener("mousedown", onClick, { passive: true });
    window.addEventListener("wheel", onWheel, { passive: true });

    // Also listen to system-level active (waking from 5-min idle), user-activity, and wake
    const offActive = window.worktracker?.onSystemActive?.(handleUserActivity);
    const offActivity = window.worktracker?.onUserActivity?.(handleUserActivity);
    const offWake = window.worktracker?.onSystemWake?.(() => {
      if (localStorage.getItem("wt_manual_paused") === "1") return;
      if (localStorage.getItem("wt_auto_paused") === "1" || localStorage.getItem("wt_idle_paused") === "1") {
        handleUserActivity();
      }
    });

    return () => {
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("mousedown", onClick);
      window.removeEventListener("wheel", onWheel);
      if (typeof offActive === "function") offActive();
      if (typeof offActivity === "function") offActivity();
      if (typeof offWake === "function") offWake();
    };
  }, []);
  // ---------- actions (manual buttons) with offline fallbacks ----------
  async function doStart() {
    return enqueueSessionOp(async () => {
      pauseCooldownRef.current = 0;
      localStorage.removeItem("wt_pause_cooldown");
      localStorage.removeItem("wt_paused_session_id");
      localStorage.removeItem("wt_auto_paused");
      localStorage.removeItem("wt_idle_paused");
      const lastProjectId = localStorage.getItem("lastProjectId");
      if (!lastProjectId) {
        setError("Choose project in main app first");
        setTimeout(() => setError(""), 4000);
        return;
      }

      const now = new Date();
      const tempId = "temp-" + Date.now();
      const optimisticSession = {
        _id: tempId,
        status: "active",
        currentStart: now.toISOString(),
        createdAt: now.toISOString(),
        projectId: lastProjectId,
        projectName: "Project",
        accumulatedMinutes: 0,
        totalMinutes: 0,
      };

      actionLockRef.current = { type: "start", tempId, session: optimisticSession };
      setActiveSession(optimisticSession);
      activeSessionRef.current = optimisticSession;
      startOverlayTicker(0, now.toISOString());

      try {
        const res = await api("/api/work-sessions/start", {
          method: "POST",
          token: auth.token,
          body: { projectId: lastProjectId },
        });
        offlineManager.setOffline(false);
        setIsOffline(false);
        if (res && res._id) {
          actionLockRef.current = null;
          setActiveSession(res);
          activeSessionRef.current = res;
        }
      } catch (e) {
        if (e?.isOffline || !navigator.onLine || e?.status === 0) {
          const offSess = offlineManager.startOfflineSession({
            projectId: lastProjectId,
            projectName: "Project",
          });
          actionLockRef.current = null;
          setActiveSession(offSess);
          activeSessionRef.current = offSess;
          setIsOffline(true);
        } else {
          clearTicker();
          setActiveSession(null);
          activeSessionRef.current = null;
          setElapsed(0);
          setError(e?.message || "Failed to start");
        }
      } finally {
        actionLockRef.current = null;
        window.worktracker?.notifySessionsChanged?.();
        loadSessions();
      }
    });
  }

  async function doPause() {
    return enqueueSessionOp(async () => {
      const cooldownUntil = Date.now() + 15000; // 15-second grace period
      pauseCooldownRef.current = cooldownUntil;
      localStorage.setItem("wt_pause_cooldown", String(cooldownUntil));
      localStorage.setItem("wt_manual_paused", "1");
      const cur = activeSessionRef.current || activeSession;
      if (cur?._id) {
        localStorage.setItem("wt_paused_session_id", String(cur._id));
      }
      if (!cur || cur.status !== "active") return;

      const additionalMins = cur.currentStart
        ? Math.max(0, (Date.now() - new Date(cur.currentStart).getTime()) / 60000)
        : 0;
      const newAccumulated = (cur.accumulatedMinutes || 0) + additionalMins;
      const pausedSess = {
        ...cur,
        status: "paused",
        accumulatedMinutes: newAccumulated,
        totalMinutes: newAccumulated,
        currentStart: null,
      };
      actionLockRef.current = { type: "pause", sessionId: cur._id, session: pausedSess };
      clearTicker();
      setElapsed(Math.max(0, newAccumulated * 60000));
      setActiveSession(pausedSess);
      activeSessionRef.current = pausedSess;

      try {
        await api("/api/work-sessions/pause", {
          method: "POST",
          token: auth.token,
          body: { sessionId: cur._id },
        });
        offlineManager.setOffline(false);
        setIsOffline(false);
      } catch (e) {
        if (e?.isOffline || !navigator.onLine || e?.status === 0) {
          offlineManager.pauseOfflineSession(cur);
          setIsOffline(true);
        }
      } finally {
        actionLockRef.current = null;
        window.worktracker?.notifySessionsChanged?.();
        loadSessions();
      }
    });
  }

  async function doResume() {
    return enqueueSessionOp(async () => {
      pauseCooldownRef.current = 0;
      localStorage.removeItem("wt_pause_cooldown");
      localStorage.removeItem("wt_paused_session_id");
      localStorage.removeItem("wt_auto_paused");
      localStorage.removeItem("wt_idle_paused");
      let cur = activeSessionRef.current || activeSession;
      const todayStr = getTodayYMD();
      // 🔒 STRICT: Never resurrect arbitrary past sessions!
      if (!cur || cur.date !== todayStr) return;

      const resumedSess = {
        ...cur,
        status: "active",
        currentStart: cur.currentStart || new Date().toISOString(),
      };
      actionLockRef.current = { type: "resume", sessionId: cur._id, session: resumedSess };
      setActiveSession(resumedSess);
      activeSessionRef.current = resumedSess;
      startOverlayTicker(cur.accumulatedMinutes || 0, resumedSess.currentStart);

      try {
        let res;
        try {
          res = await api("/api/work-sessions/resume", {
            method: "POST",
            token: auth.token,
            body: { sessionId: cur._id },
          });
        } catch (firstErr) {
          if (firstErr?.isOffline || firstErr?.status === 0) {
            await new Promise((r) => setTimeout(r, 1500));
            res = await api("/api/work-sessions/resume", {
              method: "POST",
              token: auth.token,
              body: { sessionId: cur._id },
            });
          } else {
            throw firstErr;
          }
        }
        if (res && res._id && (!cur || cur._id !== res._id)) {
          setActiveSession(res);
          activeSessionRef.current = res;
        }
        offlineManager.setOffline(false);
        setIsOffline(false);
      } catch (e) {
        if (e?.isOffline || !navigator.onLine || e?.status === 0) {
          offlineManager.resumeOfflineSession(cur);
          setIsOffline(true);
        }
      } finally {
        actionLockRef.current = null;
        window.worktracker?.notifySessionsChanged?.();
        loadSessions();
      }
    });
  }

  async function doStop() {
    return enqueueSessionOp(async () => {
      pauseCooldownRef.current = 0;
      localStorage.removeItem("wt_pause_cooldown");
      localStorage.removeItem("wt_paused_session_id");
      localStorage.removeItem("wt_manual_paused");
      localStorage.removeItem("wt_auto_paused");
      localStorage.removeItem("wt_idle_paused");
      const cur = activeSessionRef.current || activeSession;
      actionLockRef.current = { type: "stop", sessionId: cur?._id };
      clearTicker();
      setActiveSession(null);
      activeSessionRef.current = null;
      setElapsed(0);

      try {
        await api("/api/work-sessions/stop", {
          method: "POST",
          token: auth.token,
          body: { sessionId: cur?._id },
        });
        offlineManager.setOffline(false);
        setIsOffline(false);
      } catch (e) {
        if (e?.isOffline || !navigator.onLine || e?.status === 0) {
          offlineManager.stopOfflineSession("", cur);
          setIsOffline(true);
        }
      } finally {
        actionLockRef.current = null;
        window.worktracker?.notifySessionsChanged?.();
        loadSessions();
      }
    });
  }

  // ---------- state flags / primary button ----------
  const todayStr = getTodayYMD();
  const isTodaySession = activeSession?.date === todayStr;
  const hasRunning = activeSession?.status === "active" && isTodaySession;
  const hasPaused = activeSession?.status === "paused" && isTodaySession;
  const anyCurrent = Boolean(activeSession && isTodaySession);
  const lastProjectId = localStorage.getItem("lastProjectId");

  const primaryDisabled = !hasRunning && !hasPaused && !lastProjectId;
  const primaryAction = hasRunning ? doPause : hasPaused ? doResume : doStart;

  return (
    <div
      ref={cardRef}
      className="group flex items-center justify-between select-none px-2 transition-all rounded-full border border-slate-700/60 bg-slate-900/95 text-white shadow-lg hover:border-slate-600/80"
      style={{
        WebkitAppRegion: "drag",
        height: "30px",
        boxShadow: "0 4px 12px rgba(0,0,0,0.35), 0 0 0 1px rgba(255,255,255,0.08)",
      }}
    >
      <div
        className="flex items-center gap-1.5 w-full justify-between"
        style={{ WebkitAppRegion: "no-drag" }}
      >
        {/* Status indicator & Timer (click opens main app) */}
        <div
          className="flex items-center gap-1.5 cursor-pointer shrink-0"
          onClick={() => window.worktracker?.openMain?.()}
          title={
            isOffline
              ? "Offline Mode - Saved Locally"
              : hasRunning
              ? "Session Active - Click to open Work Tracker"
              : hasPaused
              ? "Session Paused - Click to open Work Tracker"
              : "Work Tracker - Click to open"
          }
        >
          {/* Live status dot (static to avoid 60fps DWM transparent-window repaints) */}
          <span className="relative flex h-2 w-2 items-center justify-center shrink-0">
            <span
              className={`relative inline-flex rounded-full h-2 w-2 ${
                isOffline
                  ? "bg-amber-400"
                  : hasRunning
                  ? "bg-emerald-400"
                  : hasPaused
                  ? "bg-amber-400"
                  : "bg-slate-500"
              }`}
            />
          </span>

          {/* Digital Timer */}
          <span
            className={`font-mono text-[12.5px] font-semibold tracking-tight transition-colors ${
              isOffline
                ? "text-amber-400"
                : hasRunning
                ? "text-white group-hover:text-emerald-300"
                : hasPaused
                ? "text-amber-300"
                : "text-slate-400"
            }`}
          >
            {fmt(elapsed)}
          </span>
        </div>

        {/* Hairline Divider */}
        <div className="w-px h-3 bg-slate-700/80 shrink-0" />

        {/* Action Controls */}
        <div className="flex items-center gap-1 shrink-0">
          {/* Play / Pause / Resume */}
          <button
            type="button"
            className={`w-[20px] h-[20px] flex items-center justify-center rounded-full transition-all duration-150 active:scale-95 disabled:opacity-30 disabled:pointer-events-none ${
              hasRunning
                ? "bg-amber-500/20 hover:bg-amber-500/35 text-amber-300 border border-amber-500/30"
                : hasPaused
                ? "bg-emerald-500/25 hover:bg-emerald-500/40 text-emerald-300 border border-emerald-500/40"
                : "bg-emerald-600 hover:bg-emerald-500 text-white shadow-sm"
            }`}
            disabled={primaryDisabled}
            onClick={primaryAction}
            title={hasRunning ? "Pause timer" : hasPaused ? "Resume timer" : "Start timer"}
          >
            {hasRunning ? (
              <svg className="w-2.5 h-2.5" viewBox="0 0 24 24" fill="currentColor">
                <rect x="6" y="4" width="4" height="16" rx="1.5" />
                <rect x="14" y="4" width="4" height="16" rx="1.5" />
              </svg>
            ) : (
              <svg className="w-2.5 h-2.5 translate-x-0.2" viewBox="0 0 24 24" fill="currentColor">
                <polygon points="6 3 20 12 6 21 6 3" />
              </svg>
            )}
          </button>

          {/* Stop Button */}
          <button
            type="button"
            className="w-[20px] h-[20px] flex items-center justify-center rounded-full bg-rose-500/20 hover:bg-rose-500/35 text-rose-300 border border-rose-500/30 transition-all duration-150 active:scale-95 disabled:opacity-30 disabled:pointer-events-none"
            disabled={!anyCurrent}
            onClick={doStop}
            title="Stop timer"
          >
            <svg className="w-2.5 h-2.5" viewBox="0 0 24 24" fill="currentColor">
              <rect x="5" y="5" width="14" height="14" rx="2" />
            </svg>
          </button>
        </div>
      </div>
    </div>
  );
}
