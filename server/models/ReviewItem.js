const mongoose = require("mongoose");

const reviewItemSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    question: { type: mongoose.Schema.Types.ObjectId, ref: "Question", required: true },
    box: { type: Number, default: 0 },
    wrongStreak: { type: Number, default: 0 },
    correctStreak: { type: Number, default: 0 },
    nextReviewAt: { type: Date, default: Date.now },
    lastResult: { type: String, enum: ["correct", "wrong"] },
  },
  { timestamps: true }
);

reviewItemSchema.index({ user: 1, question: 1 }, { unique: true });
reviewItemSchema.index({ user: 1, nextReviewAt: 1 });

module.exports = mongoose.model("ReviewItem", reviewItemSchema);
