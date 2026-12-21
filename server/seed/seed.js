require("dotenv").config();
const connectDB = require("../config/db");
const User = require("../models/User");
const Question = require("../models/Question");
const { generateAptitude } = require("./generators/aptitude");
const { generateDSA } = require("./generators/dsa");
const { generateWebDev } = require("./generators/webdev");
const { generateHR } = require("./generators/hr");

const BATCH_SIZE = 2000;

async function insertInBatches(docs) {
  for (let i = 0; i < docs.length; i += BATCH_SIZE) {
    const batch = docs.slice(i, i + BATCH_SIZE);
    await Question.insertMany(batch, { ordered: false });
    process.stdout.write(`\r  inserted ${Math.min(i + BATCH_SIZE, docs.length).toLocaleString()} / ${docs.length.toLocaleString()}`);
  }
  process.stdout.write("\n");
}

async function run() {
  if (process.env.NODE_ENV === "production" && process.env.ALLOW_PRODUCTION_SEED !== "true") {
    console.error("Refusing to seed in production: it creates demo accounts with known passwords and wipes all questions. Set ALLOW_PRODUCTION_SEED=true to override.");
    process.exit(1);
  }
  await connectDB();

  const adminEmail = "admin@prepwise.com";
  let admin = await User.findOne({ email: adminEmail });
  if (!admin) {
    admin = await User.create({
      name: "PrepVise Admin",
      email: adminEmail,
      password: "Admin@123",
      role: "admin",
    });
    console.log(`Created admin user: ${adminEmail} / Admin@123`);
  }

  const candidateEmail = "candidate@prepwise.com";
  let candidate = await User.findOne({ email: candidateEmail });
  if (!candidate) {
    candidate = await User.create({
      name: "Demo Candidate",
      email: candidateEmail,
      password: "Candidate@123",
      role: "candidate",
    });
    console.log(`Created candidate user: ${candidateEmail} / Candidate@123`);
  }

  console.log("Generating questions...");
  const byDomain = {
    Aptitude: generateAptitude(),
    DSA: generateDSA(),
    "Web Development": generateWebDev(),
    HR: generateHR(),
  };

  const allQuestions = [];
  for (const [domain, list] of Object.entries(byDomain)) {
    for (const q of list) {
      allQuestions.push({ ...q, domain, createdBy: admin._id });
    }
  }

  console.log(`Generated ${allQuestions.length.toLocaleString()} questions. Clearing existing questions...`);
  await Question.deleteMany({});

  console.log("Inserting in batches...");
  await insertInBatches(allQuestions);

  const summary = { total: allQuestions.length };
  for (const [domain, list] of Object.entries(byDomain)) {
    const mcq = list.filter((q) => q.type === "mcq").length;
    const subjective = list.length - mcq;
    const easy = list.filter((q) => q.difficulty === "easy").length;
    const medium = list.filter((q) => q.difficulty === "medium").length;
    const hard = list.filter((q) => q.difficulty === "hard").length;
    summary[domain] = { total: list.length, mcq, subjective, easy, medium, hard };
  }
  console.log("\nSeed summary:");
  console.log(JSON.stringify(summary, null, 2));

  process.exit(0);
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
