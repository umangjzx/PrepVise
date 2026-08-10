const mongoose = require("mongoose");

const answerSchema = new mongoose.Schema(
  {
    question: { type: mongoose.Schema.Types.ObjectId, ref: "Question", required: true },
    selectedOptionIndex: { type: Number },
    subjectiveResponse: { type: String },
    isCorrect: { type: Boolean },
    selfRated: { type: Boolean, default: false },
  },
  { _id: false }
);

const adaptiveStateSchema = new mongoose.Schema(
  {
    currentDifficulty: { type: String, enum: ["easy", "medium", "hard"] },
    correctStreak: { type: Number, default: 0 },
    wrongStreak: { type: Number, default: 0 },
    askedQuestionIds: [{ type: mongoose.Schema.Types.ObjectId, ref: "Question" }],
  },
  { _id: false }
);

const attemptSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    domain: {
      type: String,
      enum: ["DSA", "Web Development", "HR", "Aptitude"],
      required: true,
    },
    answers: [answerSchema],
    totalQuestions: { type: Number, required: true },
    score: { type: Number, default: 0 },
    mode: { type: String, enum: ["standard", "adaptive"], default: "standard" },
    adaptiveState: adaptiveStateSchema,
    startedAt: { type: Date, default: Date.now },
    completedAt: { type: Date },
  },
  { timestamps: true }
);

attemptSchema.index({ user: 1, createdAt: -1 });

module.exports = mongoose.model("Attempt", attemptSchema);
