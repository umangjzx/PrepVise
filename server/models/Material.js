const mongoose = require("mongoose");

// Teaching material: short, attributed excerpts of openly licensed docs
// (currently MDN) with a link back to the full page.
const materialSchema = new mongoose.Schema(
  {
    domain: { type: String, required: true, index: true },
    title: { type: String, required: true },
    excerpt: { type: String, required: true },
    source: { type: String, required: true },
    sourceUrl: { type: String, required: true, unique: true },
    license: { type: String, required: true },
    attribution: { type: String, required: true },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Material", materialSchema);
