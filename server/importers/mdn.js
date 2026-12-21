// MDN Web Docs (https://github.com/mdn/content). Prose is CC BY-SA 2.5 and code
// examples are CC0. We store a short excerpt as teaching material with a link
// and attribution, and (optionally, when OPENROUTER_API_KEY is set) ask an LLM
// to write multiple-choice questions grounded ONLY in that excerpt. Generated
// questions are staged for admin review, never published automatically.
const Material = require("../models/Material");
const { getText, truncate, stageCandidate, sleep } = require("./util");
const { callOpenRouterJSON } = require("../utils/ai");

const RAW = "https://raw.githubusercontent.com/mdn/content/main/files/en-us";
const LICENSE = "CC BY-SA 2.5";

// Curated list: [slug under files/en-us, domain]
const PAGES = [
  ["web/javascript/guide/closures", "Web Development"],
  ["web/javascript/reference/global_objects/promise", "Web Development"],
  ["web/javascript/reference/global_objects/array/map", "Web Development"],
  ["web/javascript/reference/operators/this", "Web Development"],
  ["web/javascript/reference/execution_model", "Web Development"],
  ["web/javascript/guide/inheritance_and_the_prototype_chain", "Web Development"],
  ["web/javascript/reference/statements/async_function", "Web Development"],
  ["web/css/guides/cascade/specificity", "Web Development"],
  ["web/css/guides/flexible_box_layout/basic_concepts", "Web Development"],
  ["web/css/guides/box_model/introduction", "Web Development"],
  ["web/html/reference/elements/button", "Web Development"],
  ["web/http/guides/overview", "Web Development"],
  ["web/http/reference/methods", "Web Development"],
  ["web/http/reference/status", "Web Development"],
  ["web/http/guides/cors", "Web Development"],
  ["web/http/guides/caching", "Web Development"],
  ["web/api/fetch_api/using_fetch", "Web Development"],
  ["web/security/defenses/same-origin_policy", "Web Development"],
];

function parseMarkdown(md) {
  const fm = md.match(/^---\n([\s\S]*?)\n---\n?/);
  const title = (fm && fm[1].match(/^title:\s*(.+)$/m)?.[1]?.replace(/^["']|["']$/g, "")) || "";
  const slug = (fm && fm[1].match(/^slug:\s*(.+)$/m)?.[1]?.trim()) || "";
  let body = fm ? md.slice(fm[0].length) : md;
  body = body
    .replace(/\{\{[\s\S]*?\}\}/g, "") // MDN macros
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1") // links -> text
    .replace(/<[^>]+>/g, "")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
  return { title, slug, body };
}

async function generateQuestions(material) {
  const result = await callOpenRouterJSON({
    system:
      "You write interview-practice multiple-choice questions. Use ONLY facts stated in the provided text. Never invent facts. Respond with only JSON.",
    user: [
      `Text (from MDN, topic "${material.title}"):`,
      material.excerpt,
      "",
      'Write 3 multiple-choice questions. Respond as {"questions":[{"question":"...","options":["a","b","c","d"],"correctIndex":0,"difficulty":"easy|medium|hard","explanation":"..."}]}.',
      "Each question must have exactly 4 options, one correct, and be answerable from the text.",
    ].join("\n"),
  });
  return Array.isArray(result.questions) ? result.questions : [];
}

async function run({ generate = true } = {}) {
  const stats = { materials: 0, created: 0, skipped: 0, failed: 0 };
  const canGenerate = generate && !!process.env.OPENROUTER_API_KEY;
  if (generate && !canGenerate) console.log("  (OPENROUTER_API_KEY not set: importing material only, no question generation)");

  for (const [slug, domain] of PAGES) {
    let page;
    try {
      page = parseMarkdown(await getText(`${RAW}/${slug}/index.md`));
    } catch (err) {
      console.warn(`  mdn ${slug}: ${err.message}`);
      stats.failed++;
      continue;
    }
    if (!page.title || page.body.length < 200) {
      stats.failed++;
      continue;
    }
    const sourceUrl = `https://developer.mozilla.org/en-US/docs/${page.slug || slug}`;
    const material = {
      domain,
      title: page.title,
      excerpt: truncate(page.body, 2600, "\n\n[...] Continue reading on MDN."),
      source: "mdn",
      sourceUrl,
      license: LICENSE,
      attribution: `"${page.title}" by Mozilla contributors, MDN Web Docs (${sourceUrl}), ${LICENSE}`,
    };
    const existing = await Material.findOne({ sourceUrl });
    if (existing) {
      stats.skipped++;
    } else {
      await Material.create(material);
      stats.materials++;
    }

    if (canGenerate && !existing) {
      try {
        const qs = await generateQuestions(material);
        for (const [i, q] of qs.entries()) {
          if (!q?.question || !Array.isArray(q.options) || q.options.length !== 4 || !Number.isInteger(q.correctIndex)) continue;
          if (q.correctIndex < 0 || q.correctIndex > 3) continue;
          const res = await stageCandidate({
            domain,
            type: "mcq",
            difficulty: ["easy", "medium", "hard"].includes(q.difficulty) ? q.difficulty : "medium",
            title: String(q.question),
            options: q.options.map(String),
            correctOptionIndex: q.correctIndex,
            explanation: String(q.explanation || ""),
            source: "mdn-llm",
            sourceUrl,
            license: LICENSE,
            attribution: `Generated by an LLM from "${page.title}" (MDN Web Docs, ${sourceUrl}), ${LICENSE}`,
            externalId: `mdn-llm:${slug}:${i}`,
          });
          stats[res]++;
        }
      } catch (err) {
        console.warn(`  mdn question generation for ${slug}: ${err.message}`);
        stats.failed++;
      }
      await sleep(500);
    }
  }
  return stats;
}

module.exports = { run, parseMarkdown, PAGES };
