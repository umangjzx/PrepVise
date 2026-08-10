const mongoose = require("mongoose");

const appSettingsSchema = new mongoose.Schema(
  {
    adaptiveUpStreak: { type: Number, default: 3 },
    adaptiveDownStreak: { type: Number, default: 2 },
    reviewIntervalDays: { type: [Number], default: [0, 1, 2, 4, 7, 14, 30] },
    defaultSessionSize: { type: Number, default: 10 },
    minSessionSize: { type: Number, default: 5 },
    maxSessionSize: { type: Number, default: 20 },
  },
  { timestamps: true }
);

module.exports = mongoose.model("AppSettings", appSettingsSchema);
