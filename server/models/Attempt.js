const mongoose = require("mongoose");

const answerSchema = new mongoose.Schema(
  {
    question: { type: mongoose.Schema.Types.ObjectId, ref: "Question", required: true },
    selectedOptionIndex: { type: Number },
    subjectiveResponse: { type: String, maxlength: 8000 },
    isCorrect: { type: Boolean },
    selfRated: { type: Boolean, default: false },
    gradedBy: { type: String, enum: ["self", "ai"] },
    feedback: { type: String, maxlength: 1500 },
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
      enum: ["DSA", "Web Development", "HR", "Aptitude", "Computer Science"],
      required: true,
    },
    answers: [answerSchema],
    // The exact set of questions issued at session start. Submitted answers are
    // validated against this so a client can't inject arbitrary question IDs.
    questionIds: [{ type: mongoose.Schema.Types.ObjectId, ref: "Question" }],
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
