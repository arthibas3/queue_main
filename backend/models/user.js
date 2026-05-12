const mongoose = require("mongoose");

const UserSchema = new mongoose.Schema({
  phone: { type: String, required: true, unique: true },
  role: {
    type: String,
    enum: ["admin", "counter"],
    default: "counter",
  },
  counterNumber: { type: Number, default: 1 }, // which counter they operate
  createdAt: { type: Date, default: Date.now },
});

module.exports = mongoose.model("User", UserSchema);
