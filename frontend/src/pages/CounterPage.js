/**
 * CounterPage - Operator panel for calling and managing queues
 * Features: Call Next button, voice announcement, real-time queue list
 */
import React, { useEffect, useState, useCallback } from "react";
import { useSocket } from "../context/SocketContext";
import { apiGet, apiPost, apiPut } from "../hooks/useApi";
import { announceQueue } from "../hooks/voiceAnnouncement";
import { useToast } from "../components/Toast";

export default function CounterPage() {
  const { socket } = useSocket();
  const { addToast } = useToast();

  const [queues, setQueues] = useState([]);
  const [loading, setLoading] = useState(true);
  const [calling, setCalling] = useState(false);
  const [counterNumber, setCounterNumber] = useState(1);
  const [justCalled, setJustCalled] = useState(null); // for animation feedback
  const [voiceEnabled, setVoiceEnabled] = useState(true);

  const fetchQueues = useCallback(async () => {
    try {
      const data = await apiGet("/queue");
      setQueues(data);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchQueues(); }, [fetchQueues]);

  useEffect(() => {
    if (!socket) return;
    socket.on("queue_updated", (data) => setQueues(data));
    return () => socket.off("queue_updated");
  }, [socket]);

  // ── Call Next Queue ─────────────────────────────────────────
  const handleCallNext = async () => {
    setCalling(true);
    try {
      const res = await apiPost("/queue/call-next", { counterNumber });

      const q = res.queue;
      setJustCalled(q.queueNumber);

      // 🔊 Voice announcement
      if (voiceEnabled) {
        announceQueue(q.queueNumber, counterNumber);
      }

      addToast(`Called Queue #${q.queueNumber} to Counter ${counterNumber} 🔔`, "success");

      // Remove highlight after 4s
      setTimeout(() => setJustCalled(null), 4000);
    } catch (err) {
      if (err.message.includes("No waiting")) {
        addToast("No waiting queues left!", "info");
      } else {
        addToast(err.message || "Failed to call next queue", "error");
      }
    } finally {
      setCalling(false);
    }
  };

  // ── Update queue status ─────────────────────────────────────
  const handleStatusChange = async (id, status) => {
    try {
      await apiPut(`/queue/${id}`, { status, counterNumber });
      addToast(
        status === "served" ? "✅ Marked as Served" : "⚠️ Marked as Missed",
        status === "served" ? "success" : "default"
      );
    } catch (err) {
      addToast("Failed to update status", "error");
    }
  };

  // Computed lists
  const serving = queues.filter((q) => q.status === "serving" && q.counter === counterNumber);
  const waiting = queues.filter((q) => q.status === "waiting");
  const recentlyServed = queues
    .filter((q) => q.status === "served")
    .slice(-5)
    .reverse();

  return (
    <div className="page">
      <div className="page-header" style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: 12 }}>
        <div>
          <h1 className="page-title">🖥️ Counter Panel</h1>
          <p className="page-subtitle">Manage and call queue numbers</p>
        </div>

        {/* Counter selector + voice toggle */}
        <div style={{ display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <label className="form-label" style={{ marginBottom: 0, whiteSpace: "nowrap" }}>Counter #</label>
            <select
              className="form-input"
              style={{ width: 80, padding: "8px 12px" }}
              value={counterNumber}
              onChange={(e) => setCounterNumber(Number(e.target.value))}
            >
              {[1, 2, 3, 4, 5].map((n) => (
                <option key={n} value={n}>{n}</option>
              ))}
            </select>
          </div>

          <button
            className={`btn ${voiceEnabled ? "btn-primary" : "btn-ghost"} btn-sm`}
            onClick={() => setVoiceEnabled((v) => !v)}
            title="Toggle voice announcement"
          >
            {voiceEnabled ? "🔊 Voice On" : "🔇 Voice Off"}
          </button>
        </div>
      </div>

      {/* ── CALL NEXT BUTTON ─────────────────────────────────── */}
      <div className="card" style={{ marginBottom: 28 }}>
        <div className="card-body" style={{
          display: "flex", alignItems: "center", justifyContent: "space-between",
          gap: 20, flexWrap: "wrap",
        }}>
          <div>
            <div style={{ fontSize: "0.85rem", color: "var(--gray-400)", fontWeight: 600, marginBottom: 4 }}>
              COUNTER {counterNumber}
            </div>
            <div style={{ fontSize: "1rem", fontWeight: 600 }}>
              {waiting.length} waiting · {serving.length > 0 ? `Serving #${serving[0]?.queueNumber}` : "Idle"}
            </div>
          </div>

          <button
            className="btn btn-primary btn-lg"
            onClick={handleCallNext}
            disabled={calling || waiting.length === 0}
            style={{ minWidth: 200, fontSize: "1.1rem", padding: "18px 36px" }}
          >
            {calling ? (
              <>
                <div className="spinner" style={{ width: 22, height: 22, borderWidth: 2, borderTopColor: "white", borderColor: "rgba(255,255,255,0.3)" }} />
                Calling...
              </>
            ) : (
              "🔔 Call Next"
            )}
          </button>
        </div>
      </div>

      <div className="grid-2" style={{ gap: 24 }}>
        {/* ── NOW SERVING ─────────────────────────────────────── */}
        <div>
          <h2 style={{ fontSize: "1rem", fontWeight: 700, marginBottom: 14, color: "var(--gray-600)" }}>
            NOW SERVING (Counter {counterNumber})
          </h2>

          {serving.length === 0 ? (
            <div className="card">
              <div style={{ textAlign: "center", padding: "40px 24px", color: "var(--gray-400)" }}>
                <div style={{ fontSize: "2.5rem", marginBottom: 8 }}>⏳</div>
                Waiting to call a queue...
              </div>
            </div>
          ) : (
            serving.map((q) => (
              <div
                key={q._id}
                className="card"
                style={{
                  border: justCalled === q.queueNumber ? "2px solid var(--red)" : "2px solid transparent",
                  transition: "border 0.3s",
                }}
              >
                <div className="card-body">
                  {/* Big number */}
                  <div style={{ textAlign: "center", marginBottom: 20 }}>
                    <div
                      className={justCalled === q.queueNumber ? "pulse" : ""}
                      style={{
                        width: 110, height: 110, borderRadius: "50%",
                        background: "var(--red-pale)",
                        border: "4px solid var(--red)",
                        display: "flex", alignItems: "center", justifyContent: "center",
                        margin: "0 auto 12px",
                      }}
                    >
                      <span style={{
                        fontFamily: "Poppins", fontSize: "3rem",
                        fontWeight: 900, color: "var(--red)", lineHeight: 1,
                      }}>
                        {q.queueNumber}
                      </span>
                    </div>
                    <span className="badge badge-serving" style={{ fontSize: "0.85rem" }}>● Now Serving</span>
                  </div>

                  {/* Details */}
                  <div style={{
                    background: "var(--gray-50)", borderRadius: "var(--radius)",
                    padding: "12px 16px", marginBottom: 16,
                    display: "flex", flexDirection: "column", gap: 6,
                  }}>
                    {[
                      ["📱 Phone", q.phone],
                      ["👥 Group", `${q.groupCount} person(s)`],
                      ...(q.members?.filter(Boolean).length ? [["👤 Members", q.members.filter(Boolean).join(", ")]] : []),
                    ].map(([label, val]) => (
                      <div key={label} style={{ display: "flex", justifyContent: "space-between", fontSize: "0.88rem" }}>
                        <span style={{ color: "var(--gray-400)" }}>{label}</span>
                        <span style={{ fontWeight: 600 }}>{val}</span>
                      </div>
                    ))}
                  </div>

                  {/* Action buttons */}
                  <div style={{ display: "flex", gap: 10 }}>
                    <button
                      className="btn btn-success btn-full"
                      onClick={() => handleStatusChange(q._id, "served")}
                    >
                      ✅ Done (Served)
                    </button>
                    <button
                      className="btn btn-ghost"
                      onClick={() => handleStatusChange(q._id, "missed")}
                      style={{ minWidth: 90 }}
                    >
                      ❌ Missed
                    </button>
                  </div>

                  {/* Re-announce button */}
                  {voiceEnabled && (
                    <button
                      className="btn btn-secondary btn-full btn-sm"
                      style={{ marginTop: 10 }}
                      onClick={() => announceQueue(q.queueNumber, counterNumber)}
                    >
                      🔊 Re-announce
                    </button>
                  )}
                </div>
              </div>
            ))
          )}
        </div>

        {/* ── WAITING LIST ─────────────────────────────────────── */}
        <div>
          <h2 style={{ fontSize: "1rem", fontWeight: 700, marginBottom: 14, color: "var(--gray-600)" }}>
            WAITING ({waiting.length})
          </h2>

          {loading ? (
            <div className="loading-screen"><div className="spinner" /></div>
          ) : waiting.length === 0 ? (
            <div className="card">
              <div style={{ textAlign: "center", padding: "40px 24px", color: "var(--gray-400)" }}>
                <div style={{ fontSize: "2.5rem", marginBottom: 8 }}>🎉</div>
                No one waiting!
              </div>
            </div>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: 10, maxHeight: 480, overflowY: "auto" }}>
              {waiting.map((q, i) => (
                <div
                  key={q._id}
                  style={{
                    background: "var(--white)", borderRadius: "var(--radius)",
                    padding: "14px 16px", boxShadow: "var(--shadow-sm)",
                    display: "flex", alignItems: "center", gap: 14,
                    border: "1px solid var(--gray-100)",
                  }}
                >
                  <div style={{
                    width: 44, height: 44, borderRadius: 10, flexShrink: 0,
                    background: i === 0 ? "var(--red)" : "var(--gray-100)",
                    color: i === 0 ? "white" : "var(--gray-600)",
                    display: "flex", alignItems: "center", justifyContent: "center",
                    fontWeight: 800, fontFamily: "Poppins", fontSize: "1.1rem",
                  }}>
                    {q.queueNumber}
                  </div>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontWeight: 600, fontSize: "0.9rem" }}>{q.phone}</div>
                    <div style={{ fontSize: "0.78rem", color: "var(--gray-400)" }}>
                      👥 {q.groupCount} · ⏱ {q.estimatedTime}m wait
                    </div>
                  </div>
                  <span className="badge badge-waiting">#{i + 1}</span>
                </div>
              ))}
            </div>
          )}

          {/* Recently Served */}
          {recentlyServed.length > 0 && (
            <>
              <h2 style={{ fontSize: "1rem", fontWeight: 700, margin: "24px 0 14px", color: "var(--gray-600)" }}>
                RECENTLY SERVED
              </h2>
              <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                {recentlyServed.map((q) => (
                  <div key={q._id} style={{
                    background: "var(--green-pale)",
                    border: "1px solid rgba(34,197,94,0.2)",
                    borderRadius: "var(--radius)", padding: "10px 14px",
                    display: "flex", alignItems: "center", gap: 10,
                  }}>
                    <span style={{ fontWeight: 800, fontFamily: "Poppins", color: "var(--green)" }}>
                      #{q.queueNumber}
                    </span>
                    <span style={{ fontSize: "0.85rem", color: "var(--gray-600)" }}>{q.phone}</span>
                    <span className="badge badge-served" style={{ marginLeft: "auto" }}>Served</span>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
