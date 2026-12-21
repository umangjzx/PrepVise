// Creates the demo accounts and pulls real content from the open sources.
//   npm run seed                 demo users + import (needs internet)
//   npm run seed -- --users-only demo users only
// Questions come from importers/ (Open Trivia DB, Stack Overflow, MDN); this
// script no longer generates synthetic questions or wipes the question bank.
require("dotenv").config();
const connectDB = require("../config/db");
const User = require("../models/User");
const { runImporters } = require("../importers");

async function ensureUser({ name, email, password, role }) {
  let user = await User.findOne({ email });
  if (!user) {
    user = await User.create({ name, email, password, role });
    console.log(`Created ${role} user: ${email} / ${password}`);
  }
  return user;
}

async function run() {
  if (process.env.NODE_ENV === "production" && process.env.ALLOW_PRODUCTION_SEED !== "true") {
    console.error("Refusing to seed in production: it creates demo accounts with known passwords. Set ALLOW_PRODUCTION_SEED=true to override.");
    process.exit(1);
  }
  await connectDB();

  await ensureUser({ name: "PrepVise Admin", email: "admin@prepwise.com", password: "Admin@123", role: "admin" });
  await ensureUser({ name: "Demo Candidate", email: "candidate@prepwise.com", password: "Candidate@123", role: "candidate" });

  if (!process.argv.includes("--users-only")) {
    console.log("Importing real content (this takes a few minutes: Open Trivia DB allows 1 request per 5 s)...");
    const results = await runImporters();
    console.log("\nImport summary:");
    console.log(JSON.stringify(results, null, 2));
    console.log("\nStack Overflow and MDN-generated items wait in Admin > Content Review until you approve them.");
  }
  process.exit(0);
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
