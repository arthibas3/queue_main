/**
 * App.js - Root component with routing
 */
import React from "react";
import { BrowserRouter as Router, Routes, Route, useLocation } from "react-router-dom";
import { SocketProvider } from "./context/SocketContext";
import { ToastProvider } from "./components/Toast";
import Navbar from "./components/Navbar";
import HomePage from "./pages/HomePage";
import RegisterPage from "./pages/RegisterPage";
import CounterPage from "./pages/CounterPage";
import DisplayPage from "./pages/DisplayPage";
import AdminPage from "./pages/AdminPage";
import "./index.css";

// Navbar hidden on display screen (it's fullscreen TV mode)
function AppLayout() {
  const location = useLocation();
  const isDisplay = location.pathname === "/display";

  return (
    <>
      {!isDisplay && <Navbar />}
      <Routes>
        <Route path="/"        element={<HomePage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/counter"  element={<CounterPage />} />
        <Route path="/display"  element={<DisplayPage />} />
        <Route path="/admin"    element={<AdminPage />} />
      </Routes>
    </>
  );
}

export default function App() {
  return (
    <SocketProvider>
      <ToastProvider>
        <Router>
          <AppLayout />
        </Router>
      </ToastProvider>
    </SocketProvider>
  );
}
