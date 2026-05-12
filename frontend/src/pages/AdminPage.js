/**
 * AdminPage - Full queue list with management controls
 * View all queues, filter by status, delete entries
 */
import React, { useEffect, useState, useCallback } from "react";
import { useSocket } from "../context/SocketContext";
import { apiGet, apiPut, apiDelete } from "../hooks/useApi";
import { useToast } from "../components/Toast";

const STATUS_FILTERS = ["all", "waiting", "serving", "served", "missed"];

export default function AdminPage() {
  const { socket } = useSocket();
  const { addToast } = useToast();
  const [queues, setQueues] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState("all");
  const [search, setSearch] = useState("");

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

  const handleStatusChange = async (id, status) => {
    try {
      await apiPut(`/queue/${id}`, { status });
      addToast(`Status updated to "${status}"`, "success");
    } catch {
      addToast("Failed to update", "error");
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Delete this queue entry?")) return;
    try {
      await apiDelete(`/queue/${id}`);
      addToast("Deleted successfully", "success");
    } catch {
      addToast("Delete failed", "error");
    }
  };

  const filtered = queues
    .filter((q) => filter === "all" || q.status === filter)
    .filter((q) =>
      search === "" ||
      q.phone.includes(search) ||
      String(q.queueNumber).includes(search)
    );

  const stats = {
    waiting: queues.filter((q) => q.status === "waiting").length,
    serving: queues.filter((q) => q.status === "serving").length,
    served:  queues.filter((q) => q.status === "served").length,
    missed:  queues.filter((q) => q.status === "missed").length,
  };

  return (
    <div className="page">
      <div className="page-header">
        <h1 className="page-title">⚙️ Admin Panel</h1>
        <p className="page-subtitle">Full queue management and monitoring</p>
      </div>

      {/* Stats */}
      <div className="grid-4" style={{ marginBottom: 28 }}>
        {[
          { label: "Waiting", val: stats.waiting, icon: "⏳", color: "var(--amber)",  bg: "var(--amber-pale)" },
          { label: "Serving", val: stats.serving, icon: "🔔", color: "var(--blue)",   bg: "var(--blue-pale)" },
          { label: "Served",  val: stats.served,  icon: "✅", color: "var(--green)",  bg: "var(--green-pale)" },
          { label: "Missed",  val: stats.missed,  icon: "❌", color: "var(--red)",    bg: "var(--red-pale)" },
        ].map((s) => (
          <div key={s.label} className="card">
            <div className="card-body" style={{ padding: "18px 20px", display: "flex", gap: 14, alignItems: "center" }}>
              <div style={{
                width: 46, height: 46, borderRadius: 12, background: s.bg,
                display: "flex", alignItems: "center", justifyContent: "center", fontSize: "1.3rem",
              }}>{s.icon}</div>
              <div>
                <div style={{ fontSize: "1.7rem", fontWeight: 900, fontFamily: "Poppins", color: s.color, lineHeight: 1 }}>
                  {s.val}
                </div>
                <div style={{ fontSize: "0.82rem", color: "var(--gray-400)" }}>{s.label}</div>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Filters & search */}
      <div className="card" style={{ marginBottom: 20 }}>
        <div className="card-body" style={{
          display: "flex", gap: 14, flexWrap: "wrap", alignItems: "center", padding: "16px 20px"
        }}>
          {/* Search */}
          <input
            className="form-input"
            style={{ maxWidth: 220, margin: 0 }}
            placeholder="🔍 Search phone / queue #"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />

          {/* Status filter pills */}
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            {STATUS_FILTERS.map((f) => (
              <button
                key={f}
                onClick={() => setFilter(f)}
                className={`btn btn-sm ${filter === f ? "btn-primary" : "btn-ghost"}`}
                style={{ textTransform: "capitalize" }}
              >
                {f}
              </button>
            ))}
          </div>

          <span style={{ marginLeft: "auto", color: "var(--gray-400)", fontSize: "0.85rem" }}>
            Showing {filtered.length} of {queues.length}
          </span>
        </div>
      </div>

      {/* Table */}
      <div className="card">
        {loading ? (
          <div className="loading-screen"><div className="spinner" /></div>
        ) : filtered.length === 0 ? (
          <div style={{ textAlign: "center", padding: "48px 24px", color: "var(--gray-400)" }}>
            <div style={{ fontSize: "2.5rem", marginBottom: 8 }}>🗂️</div>
            No queues found
          </div>
        ) : (
          <div style={{ overflowX: "auto" }}>
            <table style={{ width: "100%", borderCollapse: "collapse" }}>
              <thead>
                <tr style={{ borderBottom: "2px solid var(--gray-100)" }}>
                  {["#", "Phone", "Group", "Status", "Est. Wait", "Counter", "Joined", "Actions"].map((h) => (
                    <th key={h} style={{
                      padding: "12px 16px", textAlign: "left",
                      fontSize: "0.78rem", fontWeight: 700,
                      color: "var(--gray-400)", textTransform: "uppercase",
                      letterSpacing: "0.05em",
                    }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filtered.map((q, i) => (
                  <tr
                    key={q._id}
                    style={{
                      borderBottom: "1px solid var(--gray-100)",
                      background: i % 2 === 0 ? "transparent" : "var(--gray-50)",
                      transition: "background 0.15s",
                    }}
                    onMouseEnter={(e) => e.currentTarget.style.background = "var(--red-pale)"}
                    onMouseLeave={(e) => e.currentTarget.style.background = i % 2 === 0 ? "transparent" : "var(--gray-50)"}
                  >
                    <td style={{ padding: "14px 16px" }}>
                      <span style={{
                        fontFamily: "Poppins", fontWeight: 800, fontSize: "1.1rem", color: "var(--red)"
                      }}>
                        {q.queueNumber}
                      </span>
                    </td>
                    <td style={{ padding: "14px 16px", fontWeight: 500 }}>{q.phone}</td>
                    <td style={{ padding: "14px 16px" }}>{q.groupCount}</td>
                    <td style={{ padding: "14px 16px" }}>
                      <span className={`badge badge-${q.status}`}>{q.status}</span>
                    </td>
                    <td style={{ padding: "14px 16px", color: "var(--gray-600)" }}>
                      {q.estimatedTime} min
                    </td>
                    <td style={{ padding: "14px 16px", color: "var(--gray-600)" }}>
                      {q.counter ? `Counter ${q.counter}` : "—"}
                    </td>
                    <td style={{ padding: "14px 16px", color: "var(--gray-400)", fontSize: "0.85rem" }}>
                      {new Date(q.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                    </td>
                    <td style={{ padding: "14px 16px" }}>
                      <div style={{ display: "flex", gap: 6 }}>
                        {q.status === "waiting" && (
                          <button
                            className="btn btn-sm btn-success"
                            onClick={() => handleStatusChange(q._id, "serving")}
                          >Serve</button>
                        )}
                        {q.status === "serving" && (
                          <>
                            <button
                              className="btn btn-sm btn-success"
                              onClick={() => handleStatusChange(q._id, "served")}
                            >Done</button>
                            <button
                              className="btn btn-sm btn-ghost"
                              onClick={() => handleStatusChange(q._id, "missed")}
                            >Miss</button>
                          </>
                        )}
                        <button
                          className="btn btn-sm"
                          style={{ background: "#FEF2F2", color: "#B91C1C", border: "none" }}
                          onClick={() => handleDelete(q._id)}
                        >🗑</button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
