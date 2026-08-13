const mongoose = require("mongoose");

const appSettingsSchema = new mongoose.Schema(
  {
    adaptiveUpStreak: { type: Number, default: 3, min: 1 },
    adaptiveDownStreak: { type: Number, default: 2, min: 1 },
    reviewIntervalDays: {
      type: [Number],
      default: [0, 1, 2, 4, 7, 14, 30],
      validate: {
        validator: (arr) => Array.isArray(arr) && arr.length > 0 && arr.every((n) => Number.isFinite(n) && n >= 0),
        message: "reviewIntervalDays must be a non-empty array of non-negative numbers",
      },
    },
    defaultSessionSize: { type: Number, default: 10, min: 1 },
    minSessionSize: { type: Number, default: 5, min: 1 },
    maxSessionSize: { type: Number, default: 20, min: 1 },
  },
  { timestamps: true }
);

appSettingsSchema.pre("validate", function enforceSessionBounds(next) {
  if (this.minSessionSize > this.maxSessionSize) {
    return next(new Error("minSessionSize cannot be greater than maxSessionSize"));
  }
  next();
});

module.exports = mongoose.model("AppSettings", appSettingsSchema);
