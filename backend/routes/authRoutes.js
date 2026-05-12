const express = require("express");
const router = express.Router();
const User = require("../models/user");

// Login / auto-register
router.post("/login", async (req, res) => {
  try {
    const { phone, role, counterNumber } = req.body;

    let user = await User.findOne({ phone });

    if (!user) {
      user = new User({ phone, role: role || "counter", counterNumber: counterNumber || 1 });
      await user.save();
    } else {
      // Update role/counter if provided
      if (role) user.role = role;
      if (counterNumber) user.counterNumber = counterNumber;
      await user.save();
    }

    res.json({ success: true, user });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
