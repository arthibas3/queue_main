/**
 * DisplayPage - TV/Public Display Screen
 * Fullscreen board showing currently serving and next queues.
 * Auto-updates via Socket.io. Designed for large public displays.
 */
import React, { useEffect, useState, useCallback, useRef } from "react";
import { useSocket } from "../context/SocketContext";
import { apiGet } from "../hooks/useApi";
import { announceQueue } from "../hooks/voiceAnnouncement";

export default function DisplayPage() {
  const { socket } = useSocket();
  const [queues, setQueues] = useState([]);
  const [loading, setLoading] = useState(true);
  const [flashNumber, setFlashNumber] = useState(null);
  const [time, setTime] = useState(new Date());
  const prevServingRef = useRef([]);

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

  // Live clock
  useEffect(() => {
    const t = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(t);
  }, []);

  // Socket real-time updates
  useEffect(() => {
    if (!socket) return;

    socket.on("queue_updated", (data) => {
      setQueues(data);
    });

    socket.on("queue_called", ({ queueNumber, counterNumber }) => {
      // Flash animation + voice for new calls
      setFlashNumber(queueNumber);
      announceQueue(queueNumber, counterNumber);
      setTimeout(() => setFlashNumber(null), 3000);
    });

    return () => {
      socket.off("queue_updated");
      socket.off("queue_called");
    };
  }, [socket]);

  // Detect newly serving queues for auto-announce on page refresh
  useEffect(() => {
    const serving = queues.filter((q) => q.status === "serving");
    const prevIds = prevServingRef.current.map((q) => q._id);
    const newlyServing = serving.filter((q) => !prevIds.includes(q._id));
    if (newlyServing.length > 0) {
      setFlashNumber(newlyServing[0].queueNumber);
      setTimeout(() => setFlashNumber(null), 3000);
    }
    prevServingRef.current = serving;
  }, [queues]);

  const serving = queues.filter((q) => q.status === "serving");
  const waiting = queues.filter((q) => q.status === "waiting").slice(0, 6);

  const timeStr = time.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" });
  const dateStr = time.toLocaleDateString([], { weekday: "long", year: "numeric", month: "long", day: "numeric" });

  return (
    <div style={{
      minHeight: "100vh",
      background: "linear-gradient(160deg, #1a1a2e 0%, #16213e 50%, #0f3460 100%)",
      color: "white",
      display: "flex",
      flexDirection: "column",
      padding: "24px 32px",
      fontFamily: "Poppins, sans-serif",
    }}>

      {/* ── TOP BAR ──────────────────────────────────────────── */}
      <div style={{
        display: "flex", justifyContent: "space-between", alignItems: "center",
        marginBottom: 32,
      }}>
        <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
          <div style={{
            width: 52, height: 52, borderRadius: 14,
            background: "var(--red)", display: "flex",
            alignItems: "center", justifyContent: "center", fontSize: "1.8rem",
          }}>🎫</div>
          <div>
            <div style={{ fontSize: "1.6rem", fontWeight: 900, lineHeight: 1 }}>QueuePro</div>
            <div style={{ fontSize: "0.8rem", opacity: 0.6 }}>Live Queue Display</div>
          </div>
        </div>

        <div style={{ textAlign: "right" }}>
          <div style={{ fontSize: "2.2rem", fontWeight: 900, letterSpacing: "0.05em", lineHeight: 1 }}>
            {timeStr}
          </div>
          <div style={{ fontSize: "0.8rem", opacity: 0.6, marginTop: 4 }}>{dateStr}</div>
        </div>
      </div>

      {/* ── FLASH OVERLAY when queue is called ───────────────── */}
      {flashNumber && (
        <div style={{
          position: "fixed", inset: 0, background: "rgba(226,55,68,0.15)",
          display: "flex", alignItems: "center", justifyContent: "center",
          zIndex: 50, animation: "fadeFlash 3s ease-out forwards",
          pointerEvents: "none",
        }}>
          <style>{`
            @keyframes fadeFlash {
              0%   { opacity: 1; }
              70%  { opacity: 0.6; }
              100% { opacity: 0; }
            }
          `}</style>
          <div style={{
            textAlign: "center",
            animation: "scaleIn 0.4s cubic-bezier(0.34,1.56,0.64,1)",
          }}>
            <style>{`
              @keyframes scaleIn {
                from { transform: scale(0.4); opacity: 0; }
                to   { transform: scale(1);   opacity: 1; }
              }
            `}</style>
            <div style={{ fontSize: "1.2rem", fontWeight: 600, opacity: 0.9, marginBottom: 8 }}>
              🔔 NOW CALLING
            </div>
            <div style={{
              fontSize: "min(20vw, 260px)", fontWeight: 900, lineHeight: 1,
              color: "var(--red-light)", textShadow: "0 0 60px rgba(226,55,68,0.6)",
            }}>
              {flashNumber}
            </div>
          </div>
        </div>
      )}

      {/* ── MAIN CONTENT ─────────────────────────────────────── */}
      {loading ? (
        <div style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center" }}>
          <div className="spinner" style={{ borderTopColor: "var(--red)", borderColor: "rgba(255,255,255,0.2)" }} />
        </div>
      ) : (
        <div style={{ flex: 1, display: "grid", gridTemplateColumns: "1.2fr 1fr", gap: 24 }}>

          {/* ── NOW SERVING (left, large) ───────────────────── */}
          <div>
            <div style={{
              fontSize: "0.85rem", fontWeight: 700, letterSpacing: "0.12em",
              opacity: 0.5, marginBottom: 16,
            }}>
              NOW SERVING
            </div>

            {serving.length === 0 ? (
              <div style={{
                height: 260, display: "flex", alignItems: "center", justifyContent: "center",
                background: "rgba(255,255,255,0.04)", borderRadius: 24,
                border: "1px solid rgba(255,255,255,0.08)",
                fontSize: "1.1rem", opacity: 0.4,
              }}>
                No active queue
              </div>
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
                {serving.map((q) => (
                  <div
                    key={q._id}
                    style={{
                      background: "rgba(226,55,68,0.12)",
                      border: "2px solid rgba(226,55,68,0.4)",
                      borderRadius: 24, padding: "28px 32px",
                      display: "flex", alignItems: "center", gap: 28,
                    }}
                  >
                    {/* Giant number */}
                    <div style={{
                      width: 160, height: 160, borderRadius: "50%",
                      background: "var(--red)",
                      display: "flex", alignItems: "center", justifyContent: "center",
                      boxShadow: "var(--shadow-red)",
                      flexShrink: 0,
                    }}>
                      <span style={{ fontSize: "4.5rem", fontWeight: 900, lineHeight: 1, color: "white" }}>
                        {q.queueNumber}
                      </span>
                    </div>

                    <div>
                      <div style={{
                        fontSize: "3rem", fontWeight: 900, lineHeight: 1, marginBottom: 8,
                      }}>
                        Token #{q.queueNumber}
                      </div>
                      <div style={{ fontSize: "1.3rem", opacity: 0.7, marginBottom: 6 }}>
                        Please proceed to
                      </div>
                      <div style={{
                        display: "inline-block",
                        background: "var(--red)", borderRadius: 12,
                        padding: "6px 20px", fontSize: "1.5rem", fontWeight: 800,
                      }}>
                        Counter {q.counter || 1}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Stats row */}
            <div style={{
              display: "flex", gap: 16, marginTop: 20,
            }}>
              {[
                { label: "Waiting",   val: queues.filter(q => q.status === "waiting").length,  color: "#F59E0B" },
                { label: "Served",    val: queues.filter(q => q.status === "served").length,   color: "#22C55E" },
                { label: "Total",     val: queues.length,                                       color: "white" },
              ].map((s) => (
                <div key={s.label} style={{
                  flex: 1, background: "rgba(255,255,255,0.06)",
                  borderRadius: 16, padding: "16px 12px", textAlign: "center",
                }}>
                  <div style={{ fontSize: "2rem", fontWeight: 900, color: s.color }}>{s.val}</div>
                  <div style={{ fontSize: "0.8rem", opacity: 0.5, marginTop: 2 }}>{s.label}</div>
                </div>
              ))}
            </div>
          </div>

          {/* ── WAITING LIST (right) ────────────────────────── */}
          <div>
            <div style={{
              fontSize: "0.85rem", fontWeight: 700, letterSpacing: "0.12em",
              opacity: 0.5, marginBottom: 16,
            }}>
              QUEUE LINE ({queues.filter(q => q.status === "waiting").length} waiting)
            </div>

            {waiting.length === 0 ? (
              <div style={{
                height: 200, display: "flex", alignItems: "center", justifyContent: "center",
                background: "rgba(255,255,255,0.04)", borderRadius: 24,
                border: "1px solid rgba(255,255,255,0.08)",
                fontSize: "1.1rem", opacity: 0.4,
              }}>
                🎉 Queue is clear!
              </div>
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                {waiting.map((q, i) => (
                  <div
                    key={q._id}
                    style={{
                      background: i === 0
                        ? "rgba(255,255,255,0.12)"
                        : "rgba(255,255,255,0.05)",
                      border: i === 0
                        ? "1px solid rgba(255,255,255,0.3)"
                        : "1px solid rgba(255,255,255,0.08)",
                      borderRadius: 16, padding: "16px 20px",
                      display: "flex", alignItems: "center", gap: 16,
                      transition: "all 0.3s",
                    }}
                  >
                    {/* Position badge */}
                    <div style={{
                      width: 44, height: 44, borderRadius: 12, flexShrink: 0,
                      background: i === 0 ? "rgba(226,55,68,0.8)" : "rgba(255,255,255,0.1)",
                      display: "flex", alignItems: "center", justifyContent: "center",
                      fontSize: "1.2rem", fontWeight: 900,
                    }}>
                      {i === 0 ? "▶" : i + 1}
                    </div>

                    <div style={{ flex: 1 }}>
                      <div style={{ fontSize: "1.5rem", fontWeight: 900, lineHeight: 1 }}>
                        #{q.queueNumber}
                      </div>
                      <div style={{ fontSize: "0.8rem", opacity: 0.5, marginTop: 3 }}>
                        {i === 0 ? "🎯 You're next!" : `~${q.estimatedTime || ((i + 1) * 2)} min wait`}
                      </div>
                    </div>

                    <div style={{
                      fontSize: "0.85rem", opacity: 0.5,
                      fontWeight: 600,
                    }}>
                      {q.groupCount > 1 ? `👥 ${q.groupCount}` : "👤 1"}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ── FOOTER ───────────────────────────────────────────── */}
      <div style={{
        marginTop: 24, textAlign: "center",
        fontSize: "0.8rem", opacity: 0.3,
      }}>
        QueuePro — Live updates via Socket.io · Refresh anytime
      </div>
    </div>
  );
}
