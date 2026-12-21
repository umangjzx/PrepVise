const mongoose = require("mongoose");

const questionSchema = new mongoose.Schema(
  {
    domain: {
      type: String,
      enum: ["DSA", "Web Development", "HR", "Aptitude", "Computer Science"],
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
    // Provenance. Imported content must always carry its source and licence so
    // we can show attribution (CC BY-SA requires it). Hand-written questions
    // leave these empty.
    source: { type: String, default: "" }, // e.g. "opentdb", "stackexchange", "mdn-llm"
    sourceUrl: { type: String, default: "" },
    license: { type: String, default: "" },
    attribution: { type: String, default: "" },
    externalId: { type: String, index: { unique: true, sparse: true } },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  },
  { timestamps: true }
);

questionSchema.index({ domain: 1, difficulty: 1, companyTags: 1 });

questionSchema.pre("validate", function enforceTypeIntegrity(next) {
  if (this.type === "mcq") {
    if (!Array.isArray(this.options) || this.options.length < 2) {
      return next(new Error("MCQ questions require at least 2 options"));
    }
    const idx = this.correctOptionIndex;
    if (!Number.isInteger(idx) || idx < 0 || idx >= this.options.length) {
      return next(new Error("MCQ questions require a valid correctOptionIndex within the options range"));
    }
  } else if (this.type === "subjective") {
    if (!this.modelAnswer || !this.modelAnswer.trim()) {
      return next(new Error("Subjective questions require a modelAnswer"));
    }
  }
  next();
});

module.exports = mongoose.model("Question", questionSchema);
