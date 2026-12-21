// Open Trivia DB (https://opentdb.com), licensed CC BY-SA 4.0.
// Category 18 = Science: Computers, 19 = Science: Mathematics.
// Questions are curated by the community and are real multiple-choice items,
// so they are published directly. Rate limit: 1 request per 5 seconds.
const { sleep, decodeEntities, getJson, publishQuestion } = require("./util");

const SOURCES = [
  { category: 18, domain: "Computer Science" },
  { category: 19, domain: "Aptitude" },
];
const LICENSE = "CC BY-SA 4.0";

function shuffleDeterministic(arr, seed) {
  const a = [...arr];
  let s = seed;
  for (let i = a.length - 1; i > 0; i--) {
    s = (s * 1103515245 + 12345) & 0x7fffffff;
    const j = s % (i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function toQuestion(item, domain) {
  const correct = decodeEntities(item.correct_answer);
  const wrong = item.incorrect_answers.map(decodeEntities);
  const title = decodeEntities(item.question);
  // Stable id from the content so re-imports never duplicate.
  const id = "opentdb:" + Buffer.from(title).toString("base64url").slice(0, 40) + ":" + correct.length;
  const seed = [...title].reduce((n, c) => (n * 31 + c.charCodeAt(0)) & 0x7fffffff, 7);
  const options = shuffleDeterministic([correct, ...wrong], seed);
  return {
    domain,
    type: "mcq",
    difficulty: ["easy", "medium", "hard"].includes(item.difficulty) ? item.difficulty : "medium",
    title,
    options,
    correctOptionIndex: options.indexOf(correct),
    explanation: `Correct answer: ${correct}.`,
    source: "opentdb",
    sourceUrl: "https://opentdb.com",
    license: LICENSE,
    attribution: "Open Trivia Database (opentdb.com), CC BY-SA 4.0",
    externalId: id,
  };
}

async function run({ adminId, perCategory = 150 } = {}) {
  const stats = { created: 0, skipped: 0, failed: 0 };
  for (const { category, domain } of SOURCES) {
    let remaining = perCategory;
    while (remaining > 0) {
      const amount = Math.min(50, remaining);
      remaining -= amount;
      let data;
      try {
        data = await getJson(`https://opentdb.com/api.php?amount=${amount}&category=${category}&type=multiple`);
      } catch (err) {
        console.warn(`  opentdb category ${category}: ${err.message}`);
        stats.failed++;
        break;
      }
      for (const item of data.results || []) {
        const res = await publishQuestion(toQuestion(item, domain), adminId);
        stats[res]++;
      }
      await sleep(5200);
    }
  }
  return stats;
}

module.exports = { run, toQuestion };
