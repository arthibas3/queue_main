/**
 * Navbar - Top navigation bar with links to all pages
 */
import React from "react";
import { NavLink } from "react-router-dom";
import { useSocket } from "../context/SocketContext";

export default function Navbar() {
  const { connected } = useSocket();

  return (
    <nav className="navbar">
      <div className="navbar-inner">
        <NavLink to="/" className="navbar-brand">
          <div className="navbar-logo">🎫</div>
          <span className="navbar-title">
            Queue<span>Pro</span>
          </span>
        </NavLink>

        <div className="navbar-links">
          <NavLink to="/" className={({ isActive }) => "navbar-link" + (isActive ? " active" : "")} end>
            🏠 Home
          </NavLink>
          <NavLink to="/register" className={({ isActive }) => "navbar-link" + (isActive ? " active" : "")}>
            ➕ Join Queue
          </NavLink>
          <NavLink to="/counter" className={({ isActive }) => "navbar-link" + (isActive ? " active" : "")}>
            🖥️ Counter
          </NavLink>
          <NavLink to="/display" className={({ isActive }) => "navbar-link" + (isActive ? " active" : "")}>
            📺 Display
          </NavLink>
          <NavLink to="/admin" className={({ isActive }) => "navbar-link" + (isActive ? " active" : "")}>
            ⚙️ Admin
          </NavLink>

          {/* Live connection indicator */}
          <div
            title={connected ? "Live" : "Reconnecting..."}
            style={{
              width: 10,
              height: 10,
              borderRadius: "50%",
              background: connected ? "var(--green)" : "var(--amber)",
              marginLeft: 8,
              transition: "background 0.3s",
              flexShrink: 0,
            }}
          />
        </div>
      </div>
    </nav>
  );
}
