// Runs the content importers.
//   node importers/index.js                    -> all sources
//   node importers/index.js opentdb mdn        -> selected sources
// Also used by the nightly job (see jobs/nightly.js).
require("dotenv").config();
const mongoose = require("mongoose");
const connectDB = require("../config/db");
const User = require("../models/User");

const REGISTRY = {
  opentdb: require("./opentdb"),
  stackexchange: require("./stackexchange"),
  mdn: require("./mdn"),
};

async function runImporters(names = Object.keys(REGISTRY)) {
  const admin = await User.findOne({ role: "admin" }).select("_id");
  const results = {};
  for (const name of names) {
    const imp = REGISTRY[name];
    if (!imp) {
      console.warn(`Unknown importer: ${name}`);
      continue;
    }
    console.log(`Importing ${name}...`);
    try {
      results[name] = await imp.run({ adminId: admin?._id });
    } catch (err) {
      results[name] = { error: err.message };
    }
    console.log(`  ${name}:`, JSON.stringify(results[name]));
  }
  return results;
}

module.exports = { runImporters, REGISTRY };

if (require.main === module) {
  (async () => {
    await connectDB();
    const names = process.argv.slice(2);
    await runImporters(names.length ? names : undefined);
    await mongoose.disconnect();
  })().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}
