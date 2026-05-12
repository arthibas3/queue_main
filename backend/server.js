/**
 * Queue Management System - Backend Server
 * Express + MongoDB + Socket.io for real-time updates
 */
const mongoose = require("mongoose");
const express = require("express");

const cors = require("cors");
const http = require("http");
const { Server } = require("socket.io");

const queueRoutes = require("./routes/queueRoutes");
const authRoutes = require("./routes/authRoutes");

const app = express();
const server = http.createServer(app);

// Socket.io setup - allow all origins for dev
const io = new Server(server, {
  cors: {
    origin: "*",
    methods: ["GET", "POST", "PUT", "DELETE"],
  },
});

// Make io accessible in routes via app
app.set("io", io);

app.use(cors());
app.use(express.json());

// MongoDB connection
mongoose
  .connect("mongodb://127.0.0.1:27017/queueDB")
  .then(() => console.log("✅ MongoDB Connected"))
  .catch((err) => console.error("❌ MongoDB Error:", err));

// Routes
app.use("/api/auth", authRoutes);
app.use("/api/queue", queueRoutes);

// Health check endpoint
app.get("/api/health", (req, res) => {
  res.json({ status: "ok", timestamp: new Date() });
});

// Socket.io connection handler
io.on("connection", (socket) => {
  console.log(`🔌 Client connected: ${socket.id}`);

  // Client can request current queue state on connect
  socket.on("request_queue_state", async () => {
    try {
      const Queue = require("./models/Queue");
      const queues = await Queue.find().sort({ queueNumber: 1 });
      socket.emit("queue_state", queues);
    } catch (err) {
      console.error("Error fetching queue state:", err);
    }
  });

  socket.on("disconnect", () => {
    console.log(`🔌 Client disconnected: ${socket.id}`);
  });
});

const PORT = process.env.PORT || 5000;
server.listen(PORT, () => {
  console.log(`🚀 Server running on port ${PORT}`);
});
