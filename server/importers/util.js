const Question = require("../models/Question");
const QuestionCandidate = require("../models/QuestionCandidate");

const UA = "PrepVise-importer/1.0 (educational project)";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const GREEK = "alpha beta gamma delta epsilon zeta eta theta iota kappa lambda mu nu xi omicron pi rho sigma tau upsilon phi chi psi omega".split(" ");
const GREEK_CHARS = "αβγδεζηθικλμνξοπρστυφχψω";
const NAMED = { times: "×", divide: "÷", deg: "°", plusmn: "±", minus: "−", le: "≤", ge: "≥", ne: "≠", infin: "∞", radic: "√", sum: "∑", sup2: "²", sup3: "³", frac12: "½", eacute: "é", amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", ldquo: '"', rdquo: '"', lsquo: "'", rsquo: "'", hellip: "...", ndash: "-", mdash: "-" };

for (const [i, name] of GREEK.entries()) {
  NAMED[name] = GREEK_CHARS[i];
  NAMED[name[0].toUpperCase() + name.slice(1)] = GREEK_CHARS[i].toUpperCase();
}

function decodeEntities(s) {
  return String(s)
    .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(parseInt(d, 10)))
    .replace(/&([a-z0-9]+);/gi, (m, n) => (NAMED[n] !== undefined ? NAMED[n] : NAMED[n.toLowerCase()] !== undefined ? NAMED[n.toLowerCase()] : m));
}

// HTML (as returned by the Stack Exchange API) -> readable plain text.
// Code blocks are kept as fenced blocks; everything else is flattened.
function htmlToText(html) {
  let s = String(html || "");
  s = s.replace(/<pre[^>]*>\s*<code[^>]*>([\s\S]*?)<\/code>\s*<\/pre>/gi, (_, c) => `\n\`\`\`\n${decodeEntities(c.replace(/<[^>]+>/g, ""))}\n\`\`\`\n`);
  s = s.replace(/<br\s*\/?>/gi, "\n").replace(/<\/(p|div|li|h[1-6]|blockquote)>/gi, "\n").replace(/<li[^>]*>/gi, "- ");
  s = s.replace(/<code[^>]*>([\s\S]*?)<\/code>/gi, (_, c) => `\`${c.replace(/<[^>]+>/g, "")}\``);
  s = s.replace(/<[^>]+>/g, "");
  s = decodeEntities(s);
  return s.replace(/[ \t]+\n/g, "\n").replace(/\n{3,}/g, "\n\n").trim();
}

// Cut at a paragraph/sentence boundary, never mid-code-fence.
function truncate(text, max, note = "\n\n[...] Read the full answer at the source link.") {
  if (text.length <= max) return text;
  let cut = text.slice(0, max);
  const lastPara = cut.lastIndexOf("\n\n");
  if (lastPara > max * 0.5) cut = cut.slice(0, lastPara);
  if ((cut.match(/```/g) || []).length % 2 === 1) cut = cut.slice(0, cut.lastIndexOf("```")).trimEnd();
  return cut.trimEnd() + note;
}

async function getJson(url, { retries = 2 } = {}) {
  for (let attempt = 0; ; attempt++) {
    try {
      const res = await fetch(url, { headers: { "User-Agent": UA, Accept: "application/json" } });
      if (res.status === 429 && attempt < retries) {
        await sleep(6000);
        continue;
      }
      if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
      return await res.json();
    } catch (err) {
      if (attempt >= retries) throw err;
      await sleep(1500);
    }
  }
}

async function getText(url) {
  const res = await fetch(url, { headers: { "User-Agent": UA } });
  if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
  return res.text();
}

// Insert a question straight into the published bank (idempotent on externalId).
async function publishQuestion(doc, createdBy) {
  const exists = await Question.exists({ externalId: doc.externalId });
  if (exists) return "skipped";
  await Question.create({ ...doc, createdBy });
  return "created";
}

// Stage a question for admin review (idempotent; a rejected item is never re-queued).
async function stageCandidate(doc) {
  const exists =
    (await QuestionCandidate.exists({ externalId: doc.externalId })) ||
    (await Question.exists({ externalId: doc.externalId }));
  if (exists) return "skipped";
  await QuestionCandidate.create(doc);
  return "created";
}

module.exports = { sleep, decodeEntities, htmlToText, truncate, getJson, getText, publishQuestion, stageCandidate };
