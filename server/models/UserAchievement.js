const mongoose = require("mongoose");

const userAchievementSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    key: { type: String, required: true },
    earnedAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

userAchievementSchema.index({ user: 1, key: 1 }, { unique: true });

module.exports = mongoose.model("UserAchievement", userAchievementSchema);
