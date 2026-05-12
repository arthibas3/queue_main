const mongoose = require("mongoose");

const QueueSchema = new mongoose.Schema({
  phone: { type: String, required: true },
  groupCount: { type: Number, required: true },
  members: [String],
  emergencyContact: String,
  queueNumber: { type: Number, required: true },
  status: {
    type: String,
    enum: ["waiting", "serving", "served", "missed"],
    default: "waiting",
  },
  estimatedTime: Number, // in minutes
  counter: { type: Number, default: null }, // which counter is serving
  createdAt: { type: Date, default: Date.now },
  servedAt: { type: Date, default: null },
});

module.exports = mongoose.model("Queue", QueueSchema);
