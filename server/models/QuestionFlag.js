const mongoose = require("mongoose");

const questionFlagSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    question: { type: mongoose.Schema.Types.ObjectId, ref: "Question", required: true },
    reason: { type: String, required: true, trim: true },
    status: { type: String, enum: ["open", "resolved"], default: "open" },
  },
  { timestamps: true }
);

questionFlagSchema.index({ status: 1, createdAt: -1 });

module.exports = mongoose.model("QuestionFlag", questionFlagSchema);
