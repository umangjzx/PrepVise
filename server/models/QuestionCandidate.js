const mongoose = require("mongoose");

// Staging area for imported/generated questions. Nothing here is shown to
// candidates: an admin approves a candidate, which copies it into the Question
// collection. Keeping this separate means every existing Question query stays
// untouched and unreviewed content can never leak into mock interviews.
const candidateSchema = new mongoose.Schema(
  {
    domain: { type: String, required: true },
    type: { type: String, enum: ["mcq", "subjective"], required: true },
    difficulty: { type: String, enum: ["easy", "medium", "hard"], default: "medium" },
    title: { type: String, required: true },
    explanation: { type: String, default: "" },
    options: [{ type: String }],
    correctOptionIndex: { type: Number },
    modelAnswer: { type: String, default: "" },
    source: { type: String, required: true },
    sourceUrl: { type: String, default: "" },
    license: { type: String, default: "" },
    attribution: { type: String, default: "" },
    externalId: { type: String, required: true, unique: true },
    status: { type: String, enum: ["pending", "approved", "rejected"], default: "pending", index: true },
    reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    reviewedAt: { type: Date },
  },
  { timestamps: true }
);

module.exports = mongoose.model("QuestionCandidate", candidateSchema);
