const mongoose = require("mongoose");

const questionSchema = new mongoose.Schema(
  {
    domain: {
      type: String,
      enum: ["DSA", "Web Development", "HR", "Aptitude"],
      required: true,
    },
    type: { type: String, enum: ["mcq", "subjective"], required: true },
    difficulty: { type: String, enum: ["easy", "medium", "hard"], required: true },
    companyTags: [{ type: String, trim: true }],
    title: { type: String, required: true },
    explanation: { type: String, default: "" },
    options: [{ type: String }],
    correctOptionIndex: { type: Number },
    modelAnswer: { type: String, default: "" },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  },
  { timestamps: true }
);

questionSchema.index({ domain: 1, difficulty: 1, companyTags: 1 });

module.exports = mongoose.model("Question", questionSchema);
