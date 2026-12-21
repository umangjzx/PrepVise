const mongoose = require("mongoose");

// Company tags are user-suggested and admin-approved instead of being assigned
// by the seed script, so a tag means a real person reported it.
const schema = new mongoose.Schema(
  {
    question: { type: mongoose.Schema.Types.ObjectId, ref: "Question", required: true },
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    tag: { type: String, required: true, trim: true, maxlength: 60 },
    status: { type: String, enum: ["pending", "approved", "rejected"], default: "pending", index: true },
  },
  { timestamps: true }
);
schema.index({ question: 1, user: 1, tag: 1 }, { unique: true });

module.exports = mongoose.model("CompanyTagSuggestion", schema);
