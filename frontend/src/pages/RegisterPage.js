/**
 * RegisterPage - Form to join the queue
 * Collects phone, group count, member names, emergency contact
 */
import React, { useState } from "react";
import { apiPost } from "../hooks/useApi";
import { useToast } from "../components/Toast";

export default function RegisterPage() {
  const { addToast } = useToast();
  const [form, setForm] = useState({
    phone: "",
    groupCount: 1,
    members: [""],
    emergencyContact: "",
  });
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleGroupCountChange = (e) => {
    const count = Math.max(1, Math.min(20, parseInt(e.target.value) || 1));
    const members = Array.from({ length: count }, (_, i) => form.members[i] || "");
    setForm((prev) => ({ ...prev, groupCount: count, members }));
  };

  const handleMemberChange = (i, val) => {
    const members = [...form.members];
    members[i] = val;
    setForm((prev) => ({ ...prev, members }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.phone || form.phone.length < 10) {
      addToast("Please enter a valid 10-digit phone number.", "error");
      return;
    }
    setLoading(true);
    try {
      const data = await apiPost("/queue/register", form);
      setResult(data);
      addToast(`Queue #${data.queueNumber} registered! 🎉`, "success");
    } catch (err) {
      addToast(err.message || "Registration failed. Try again.", "error");
    } finally {
      setLoading(false);
    }
  };

  const handleReset = () => {
    setResult(null);
    setForm({ phone: "", groupCount: 1, members: [""], emergencyContact: "" });
  };

  // ── Success screen ──────────────────────────────────────────
  if (result) {
    return (
      <div className="page" style={{ maxWidth: 520 }}>
        <div className="card" style={{ overflow: "visible" }}>
          {/* Red header */}
          <div style={{
            background: "linear-gradient(135deg, var(--red), var(--red-dark))",
            padding: "32px 24px",
            borderRadius: "var(--radius-lg) var(--radius-lg) 0 0",
            textAlign: "center",
            color: "white",
          }}>
            <div style={{ fontSize: "3rem", marginBottom: 8 }}>🎫</div>
            <h2 style={{ color: "white", fontSize: "1.3rem" }}>You're in the queue!</h2>
          </div>

          <div className="card-body" style={{ textAlign: "center" }}>
            {/* Big queue number */}
            <div style={{
              width: 120, height: 120, borderRadius: "50%",
              background: "var(--red-pale)",
              border: "4px solid var(--red)",
              display: "flex", alignItems: "center", justifyContent: "center",
              margin: "0 auto 20px",
            }}>
              <span style={{
                fontFamily: "Poppins", fontSize: "3rem",
                fontWeight: 900, color: "var(--red)", lineHeight: 1,
              }}>
                {result.queueNumber}
              </span>
            </div>

            <h3 style={{ marginBottom: 4 }}>Queue Number</h3>
            <p style={{ color: "var(--gray-600)", marginBottom: 24 }}>
              Your token number is confirmed
            </p>

            {/* Info grid */}
            <div style={{
              display: "grid", gridTemplateColumns: "1fr 1fr",
              gap: 12, marginBottom: 28,
            }}>
              {[
                { label: "Est. Wait", value: `${result.estimatedTime} mins`, icon: "⏱️" },
                {
                  label: "Report By",
                  value: result.reportTime
                    ? new Date(result.reportTime).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
                    : "—",
                  icon: "🕐",
                },
              ].map((item) => (
                <div key={item.label} style={{
                  background: "var(--gray-50)", borderRadius: "var(--radius)",
                  padding: "14px 12px", border: "1px solid var(--gray-100)",
                }}>
                  <div style={{ fontSize: "1.4rem", marginBottom: 4 }}>{item.icon}</div>
                  <div style={{ fontWeight: 700, fontFamily: "Poppins", color: "var(--black)" }}>
                    {item.value}
                  </div>
                  <div style={{ fontSize: "0.78rem", color: "var(--gray-400)", marginTop: 2 }}>
                    {item.label}
                  </div>
                </div>
              ))}
            </div>

            <div style={{
              background: "var(--amber-pale)", border: "1px solid var(--amber)",
              borderRadius: "var(--radius)", padding: "12px 16px",
              fontSize: "0.87rem", color: "#92400E", marginBottom: 24,
              textAlign: "left",
            }}>
              💬 An SMS has been sent to your phone with queue details. Please be present when called.
            </div>

            <button className="btn btn-primary btn-full btn-lg" onClick={handleReset}>
              ➕ Register Another
            </button>
          </div>
        </div>
      </div>
    );
  }

  // ── Registration form ───────────────────────────────────────
  return (
    <div className="page" style={{ maxWidth: 560 }}>
      <div className="page-header">
        <h1 className="page-title">Join the Queue</h1>
        <p className="page-subtitle">Fill in your details to get a queue number instantly</p>
      </div>

      <div className="card">
        <div className="card-body">
          <form onSubmit={handleSubmit}>
            {/* Phone */}
            <div className="form-group">
              <label className="form-label">📱 Phone Number *</label>
              <input
                className="form-input"
                type="tel"
                name="phone"
                value={form.phone}
                onChange={handleChange}
                placeholder="Enter 10-digit mobile number"
                maxLength={10}
                required
              />
            </div>

            {/* Group Count */}
            <div className="form-group">
              <label className="form-label">👥 Group Size *</label>
              <input
                className="form-input"
                type="number"
                name="groupCount"
                value={form.groupCount}
                onChange={handleGroupCountChange}
                min={1}
                max={20}
                required
              />
              <span style={{ fontSize: "0.8rem", color: "var(--gray-400)" }}>
                How many people in your group?
              </span>
            </div>

            {/* Member Names */}
            {form.groupCount > 1 && (
              <div className="form-group">
                <label className="form-label">👤 Member Names (optional)</label>
                <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                  {form.members.map((m, i) => (
                    <input
                      key={i}
                      className="form-input"
                      type="text"
                      placeholder={`Member ${i + 1} name`}
                      value={m}
                      onChange={(e) => handleMemberChange(i, e.target.value)}
                    />
                  ))}
                </div>
              </div>
            )}

            {/* Emergency Contact */}
            <div className="form-group">
              <label className="form-label">🆘 Emergency Contact (optional)</label>
              <input
                className="form-input"
                type="tel"
                name="emergencyContact"
                value={form.emergencyContact}
                onChange={handleChange}
                placeholder="Alternate phone number"
              />
            </div>

            <button
              type="submit"
              className="btn btn-primary btn-full btn-lg"
              disabled={loading}
              style={{ marginTop: 8 }}
            >
              {loading ? (
                <>
                  <div className="spinner" style={{ width: 20, height: 20, borderWidth: 2 }} />
                  Registering...
                </>
              ) : (
                "🎫 Get My Queue Number"
              )}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
