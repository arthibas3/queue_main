/**
 * HomePage - Landing dashboard showing live queue stats
 */
import React, { useEffect, useState, useCallback } from "react";
import { Link } from "react-router-dom";
import { useSocket } from "../context/SocketContext";
import { apiGet } from "../hooks/useApi";

export default function HomePage() {
  const { socket } = useSocket();
  const [queues, setQueues] = useState([]);
  const [loading, setLoading] = useState(true);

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

  useEffect(() => {
    fetchQueues();
  }, [fetchQueues]);

  useEffect(() => {
    if (!socket) return;
    socket.on("queue_updated", (data) => setQueues(data));
    return () => socket.off("queue_updated");
  }, [socket]);

  const stats = {
    waiting: queues.filter((q) => q.status === "waiting").length,
    serving: queues.filter((q) => q.status === "serving").length,
    served: queues.filter((q) => q.status === "served").length,
    total: queues.length,
  };

  const currentServing = queues.find((q) => q.status === "serving");
  const nextWaiting = queues.filter((q) => q.status === "waiting").slice(0, 3);

  return (
    <div className="page">
      {/* Hero */}
      <div
        style={{
          background: "linear-gradient(135deg, var(--red) 0%, var(--red-dark) 100%)",
          borderRadius: "var(--radius-lg)",
          padding: "40px 32px",
          color: "white",
          marginBottom: 32,
          position: "relative",
          overflow: "hidden",
        }}
      >
        {/* Decorative circles */}
        <div style={{
          position: "absolute", right: -40, top: -40,
          width: 220, height: 220, borderRadius: "50%",
          background: "rgba(255,255,255,0.07)",
        }} />
        <div style={{
          position: "absolute", right: 60, bottom: -60,
          width: 150, height: 150, borderRadius: "50%",
          background: "rgba(255,255,255,0.05)",
        }} />

        <div style={{ position: "relative", zIndex: 1 }}>
          <p style={{ fontSize: "0.85rem", fontWeight: 600, letterSpacing: "0.1em", opacity: 0.8, marginBottom: 8 }}>
            QUEUE MANAGEMENT SYSTEM
          </p>
          <h1 style={{ fontFamily: "Poppins", fontSize: "2.2rem", fontWeight: 900, color: "white", marginBottom: 12 }}>
            Smart Queuing,<br />Zero Wait Stress
          </h1>
          <p style={{ opacity: 0.85, maxWidth: 400, marginBottom: 28 }}>
            Join the queue digitally, track your position live, and get called when it's your turn.
          </p>
          <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
            <Link to="/register" className="btn btn-lg"
              style={{ background: "white", color: "var(--red)", boxShadow: "0 4px 20px rgba(0,0,0,0.15)" }}>
              ➕ Join Queue Now
            </Link>
            <Link to="/display" className="btn btn-lg btn-secondary"
              style={{ borderColor: "rgba(255,255,255,0.5)", color: "white", background: "rgba(255,255,255,0.1)" }}>
              📺 Live Display
            </Link>
          </div>
        </div>
      </div>

      {/* Stats Row */}
      <div className="grid-4" style={{ marginBottom: 32 }}>
        {[
          { label: "Waiting",  value: stats.waiting,  icon: "⏳", color: "var(--amber)",  bg: "var(--amber-pale)" },
          { label: "Serving",  value: stats.serving,  icon: "🔔", color: "var(--blue)",   bg: "var(--blue-pale)" },
          { label: "Served",   value: stats.served,   icon: "✅", color: "var(--green)",  bg: "var(--green-pale)" },
          { label: "Total",    value: stats.total,    icon: "🎫", color: "var(--red)",    bg: "var(--red-pale)" },
        ].map((s) => (
          <div key={s.label} className="card">
            <div className="card-body" style={{ display: "flex", alignItems: "center", gap: 16, padding: "20px 24px" }}>
              <div style={{
                width: 52, height: 52, borderRadius: 14,
                background: s.bg, display: "flex", alignItems: "center",
                justifyContent: "center", fontSize: "1.5rem", flexShrink: 0,
              }}>
                {s.icon}
              </div>
              <div>
                <div style={{ fontSize: "1.8rem", fontWeight: 900, fontFamily: "Poppins", color: s.color, lineHeight: 1 }}>
                  {loading ? "—" : s.value}
                </div>
                <div style={{ fontSize: "0.85rem", color: "var(--gray-600)", marginTop: 2 }}>{s.label}</div>
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="grid-2">
        {/* Current Serving */}
        <div className="card">
          <div className="card-header">
            <h3 style={{ fontSize: "1rem", fontWeight: 700 }}>🔔 Now Serving</h3>
          </div>
          <div className="card-body" style={{ textAlign: "center", padding: "32px 24px" }}>
            {loading ? (
              <div className="loading-screen"><div className="spinner" /></div>
            ) : currentServing ? (
              <>
                <div
                  className="pulse"
                  style={{
                    width: 100, height: 100, borderRadius: "50%",
                    background: "var(--red-pale)", display: "flex",
                    alignItems: "center", justifyContent: "center",
                    margin: "0 auto 16px",
                  }}
                >
                  <span style={{ fontSize: "2.8rem", fontWeight: 900, fontFamily: "Poppins", color: "var(--red)" }}>
                    {currentServing.queueNumber}
                  </span>
                </div>
                <div style={{ fontWeight: 600, color: "var(--gray-800)" }}>
                  Counter {currentServing.counter || 1}
                </div>
                <span className="badge badge-serving" style={{ marginTop: 8 }}>● Serving</span>
              </>
            ) : (
              <div style={{ color: "var(--gray-400)", padding: "20px 0" }}>
                <div style={{ fontSize: "2.5rem", marginBottom: 8 }}>😴</div>
                No queue currently being served
              </div>
            )}
          </div>
        </div>

        {/* Next Up */}
        <div className="card">
          <div className="card-header">
            <h3 style={{ fontSize: "1rem", fontWeight: 700 }}>⏭️ Up Next</h3>
          </div>
          <div className="card-body" style={{ padding: "16px 24px" }}>
            {loading ? (
              <div className="loading-screen"><div className="spinner" /></div>
            ) : nextWaiting.length === 0 ? (
              <div style={{ textAlign: "center", color: "var(--gray-400)", padding: "20px 0" }}>
                <div style={{ fontSize: "2.5rem", marginBottom: 8 }}>🎉</div>
                No one waiting!
              </div>
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                {nextWaiting.map((q, i) => (
                  <div key={q._id} style={{
                    display: "flex", alignItems: "center", gap: 14,
                    padding: "12px 16px", borderRadius: "var(--radius)",
                    background: i === 0 ? "var(--red-pale)" : "var(--gray-50)",
                    border: i === 0 ? "1px solid rgba(226,55,68,0.2)" : "1px solid var(--gray-100)",
                  }}>
                    <div style={{
                      width: 40, height: 40, borderRadius: 10,
                      background: i === 0 ? "var(--red)" : "var(--gray-200)",
                      color: i === 0 ? "white" : "var(--gray-600)",
                      display: "flex", alignItems: "center", justifyContent: "center",
                      fontWeight: 800, fontFamily: "Poppins", fontSize: "1rem",
                    }}>
                      {q.queueNumber}
                    </div>
                    <div>
                      <div style={{ fontWeight: 600, fontSize: "0.9rem" }}>
                        {i === 0 ? "🎯 You're next!" : `Position ${i + 1}`}
                      </div>
                      <div style={{ fontSize: "0.8rem", color: "var(--gray-400)" }}>
                        Group of {q.groupCount}
                      </div>
                    </div>
                    <div style={{ marginLeft: "auto" }}>
                      <span className="badge badge-waiting">{q.estimatedTime}m</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Quick Links */}
      <div style={{
        display: "flex", gap: 12, flexWrap: "wrap", marginTop: 24, justifyContent: "center",
      }}>
        <Link to="/counter" className="btn btn-secondary">🖥️ Counter Panel</Link>
        <Link to="/admin" className="btn btn-ghost">⚙️ Admin Panel</Link>
      </div>
    </div>
  );
}
