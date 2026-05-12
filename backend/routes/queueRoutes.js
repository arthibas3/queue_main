/**
 * Queue Routes
 * Handles all queue operations: register, list, call next, update status
 * Emits Socket.io events on every state change for real-time updates
 */

const express = require("express");
const router = express.Router();
const Queue = require("../models/Queue");
const sendSMS = require("../utils/sms");

const AVG_SERVICE_TIME = 2; // minutes per queue

// Helper: emit updated queue to all connected clients
async function broadcastQueueUpdate(io) {
  try {
    const queues = await Queue.find().sort({ queueNumber: 1 });
    io.emit("queue_updated", queues);
  } catch (err) {
    console.error("Broadcast error:", err);
  }
}

// ─── REGISTER NEW QUEUE ────────────────────────────────────────────────────
router.post("/register", async (req, res) => {
  try {
    const io = req.app.get("io");
    const { phone, groupCount, members, emergencyContact } = req.body;

    // Get the highest existing queue number
    const lastQueue = await Queue.findOne().sort({ queueNumber: -1 });
    const nextNumber = lastQueue ? lastQueue.queueNumber + 1 : 1;

    // Count waiting queues to estimate time
    const waitingCount = await Queue.countDocuments({ status: "waiting" });
    const estimatedTime = waitingCount * AVG_SERVICE_TIME;

    const newQueue = new Queue({
      phone,
      groupCount,
      members: members || [],
      emergencyContact: emergencyContact || "",
      queueNumber: nextNumber,
      estimatedTime,
    });

    await newQueue.save();

    const reportTime = new Date(Date.now() + estimatedTime * 60000);

    // Send SMS notification
    await sendSMS(
      phone,
      `Your Queue No is ${nextNumber}. Estimated wait: ${estimatedTime} mins. Report by ${reportTime.toLocaleTimeString()}.`
    );

    // Broadcast to all connected clients
    await broadcastQueueUpdate(io);
    io.emit("new_queue_registered", {
      queueNumber: nextNumber,
      estimatedTime,
    });

    res.json({
      success: true,
      queueNumber: nextNumber,
      estimatedTime,
      reportTime,
    });
  } catch (err) {
    console.error("Register error:", err);
    res.status(500).json({ error: err.message });
  }
});

// ─── GET ALL QUEUES ────────────────────────────────────────────────────────
router.get("/", async (req, res) => {
  try {
    const queues = await Queue.find().sort({ queueNumber: 1 });
    res.json(queues);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ─── CALL NEXT QUEUE (Counter Panel) ──────────────────────────────────────
router.post("/call-next", async (req, res) => {
  try {
    const io = req.app.get("io");
    const { counterNumber = 1 } = req.body;

    // Find the first waiting queue (lowest number)
    const nextQueue = await Queue.findOne({ status: "waiting" }).sort({
      queueNumber: 1,
    });

    if (!nextQueue) {
      return res.status(404).json({ error: "No waiting queues" });
    }

    // Mark any currently serving queue at this counter as served
    await Queue.updateMany(
      { status: "serving", counter: counterNumber },
      { status: "served", servedAt: new Date() }
    );

    // Update next queue to serving
    nextQueue.status = "serving";
    nextQueue.counter = counterNumber;
    await nextQueue.save();

    // Broadcast to all clients
    await broadcastQueueUpdate(io);
    io.emit("queue_called", {
      queueNumber: nextQueue.queueNumber,
      counterNumber,
      queueId: nextQueue._id,
    });

    res.json({
      success: true,
      queue: nextQueue,
    });
  } catch (err) {
    console.error("Call next error:", err);
    res.status(500).json({ error: err.message });
  }
});

// ─── UPDATE QUEUE STATUS (Serve / Missed / Waiting) ───────────────────────
router.put("/:id", async (req, res) => {
  try {
    const io = req.app.get("io");
    const { status, counterNumber } = req.body;

    const queue = await Queue.findById(req.params.id);
    if (!queue) {
      return res.status(404).json({ error: "Queue not found" });
    }

    if (status === "missed") {
      // Move the missed queue to the end with a penalty
      const lastQueue = await Queue.findOne().sort({ queueNumber: -1 });
      queue.queueNumber = (lastQueue ? lastQueue.queueNumber : 0) + 1;
      queue.status = "waiting";
      queue.counter = null;
    } else {
      queue.status = status;
      if (status === "served") {
        queue.servedAt = new Date();
      }
      if (counterNumber) {
        queue.counter = counterNumber;
      }
    }

    await queue.save();

    // Broadcast update
    await broadcastQueueUpdate(io);
    io.emit("queue_status_changed", {
      queueId: queue._id,
      queueNumber: queue.queueNumber,
      status: queue.status,
    });

    res.json({ success: true, queue });
  } catch (err) {
    console.error("Update error:", err);
    res.status(500).json({ error: err.message });
  }
});

// ─── GET CURRENT SERVING ──────────────────────────────────────────────────
router.get("/current-serving", async (req, res) => {
  try {
    const serving = await Queue.find({ status: "serving" }).sort({
      queueNumber: 1,
    });
    const waiting = await Queue.find({ status: "waiting" })
      .sort({ queueNumber: 1 })
      .limit(10);
    res.json({ serving, waiting });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ─── DELETE QUEUE (Admin only) ─────────────────────────────────────────────
router.delete("/:id", async (req, res) => {
  try {
    const io = req.app.get("io");
    await Queue.findByIdAndDelete(req.params.id);
    await broadcastQueueUpdate(io);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
