// Stack Exchange API (https://api.stackexchange.com). Content is CC BY-SA:
// 4.0 for posts created on/after 2018-05-02, 3.0 before. Attribution (author
// + link) is stored with every question and shown in the app.
// Subjective answers are staged for admin review, not published automatically.
const { htmlToText, truncate, getJson, stageCandidate, sleep } = require("./util");

const SITE = "stackoverflow";
const SETS = [
  { domain: "DSA", tags: ["algorithm", "data-structures", "big-o", "recursion", "dynamic-programming"] },
  { domain: "Web Development", tags: ["javascript", "html", "css", "http", "rest"] },
  { domain: "Computer Science", tags: ["operating-system", "computer-science", "multithreading", "sql", "networking"] },
];
const SWITCH_TO_4_0 = Date.UTC(2018, 4, 2) / 1000;

function keyParam() {
  return process.env.STACKEXCHANGE_KEY ? `&key=${encodeURIComponent(process.env.STACKEXCHANGE_KEY)}` : "";
}

function toCandidate(question, answer, domain) {
  const text = truncate(htmlToText(answer.body), 1800);
  const lic = answer.creation_date >= SWITCH_TO_4_0 ? "CC BY-SA 4.0" : "CC BY-SA 3.0";
  const author = answer.owner?.display_name || "a Stack Overflow contributor";
  return {
    domain,
    type: "subjective",
    difficulty: answer.score >= 100 ? "hard" : answer.score >= 30 ? "medium" : "easy",
    title: htmlToText(question.title),
    modelAnswer: text,
    explanation: "",
    source: "stackexchange",
    sourceUrl: question.link,
    license: lic,
    attribution: `Answer by ${author} on Stack Overflow (${question.link}), ${lic}`,
    externalId: `se:${SITE}:${answer.answer_id}`,
  };
}

async function run({ perSet = 20 } = {}) {
  const stats = { created: 0, skipped: 0, failed: 0 };
  for (const { domain, tags } of SETS) {
    for (const tag of tags) {
      try {
        const q = await getJson(
          `https://api.stackexchange.com/2.3/questions?order=desc&sort=votes&tagged=${tag}&site=${SITE}&pagesize=${perSet}&filter=default${keyParam()}`
        );
        const withAnswer = (q.items || []).filter((x) => x.accepted_answer_id && x.score >= 50);
        if (!withAnswer.length) continue;
        const ids = withAnswer.map((x) => x.accepted_answer_id).join(";");
        const a = await getJson(`https://api.stackexchange.com/2.3/answers/${ids}?site=${SITE}&filter=withbody${keyParam()}`);
        const byId = new Map((a.items || []).map((x) => [x.answer_id, x]));
        for (const question of withAnswer) {
          const answer = byId.get(question.accepted_answer_id);
          if (!answer) continue;
          stats[await stageCandidate(toCandidate(question, answer, domain))]++;
        }
        // The API asks clients to honour `backoff`; a short pause keeps us well under quota.
        await sleep((q.backoff || 0) * 1000 + 400);
      } catch (err) {
        console.warn(`  stackexchange tag ${tag}: ${err.message}`);
        stats.failed++;
      }
    }
  }
  return stats;
}

module.exports = { run, toCandidate };
