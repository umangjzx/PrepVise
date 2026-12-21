const mongoose = require("mongoose");
const Question = require("../models/Question");
const QuestionCandidate = require("../models/QuestionCandidate");
const CompanyTagSuggestion = require("../models/CompanyTagSuggestion");
const Material = require("../models/Material");

const DEFAULT_PAGE_SIZE = 20;
const MAX_PAGE_SIZE = 100;
const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

function pagination(query) {
  const page = Math.max(1, Number(query.page) || 1);
  const limit = Math.min(MAX_PAGE_SIZE, Math.max(1, Number(query.limit) || DEFAULT_PAGE_SIZE));
  return { page, limit, skip: (page - 1) * limit };
}

const isValidId = (id) => mongoose.isValidObjectId(id);

// ---------- admin: imported question review queue ----------

async function listCandidates(req, res) {
  const status = ["pending", "approved", "rejected"].includes(req.query.status) ? req.query.status : "pending";
  const filter = { status };
  if (req.query.source) filter.source = String(req.query.source);
  if (req.query.domain) filter.domain = String(req.query.domain);
  const { page, limit, skip } = pagination(req.query);
  const [items, total, pendingTotal] = await Promise.all([
    QuestionCandidate.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
    QuestionCandidate.countDocuments(filter),
    QuestionCandidate.countDocuments({ status: "pending" }),
  ]);
  res.json({ items, total, pendingTotal, page, limit, totalPages: Math.max(1, Math.ceil(total / limit)) });
}

// body: { action: "approve" | "reject", edits?: { title, modelAnswer, difficulty, domain, explanation } }
async function reviewCandidate(req, res) {
  if (!isValidId(req.params.id)) return res.status(404).json({ message: "Candidate not found" });
  const candidate = await QuestionCandidate.findById(req.params.id);
  if (!candidate) return res.status(404).json({ message: "Candidate not found" });
  if (candidate.status !== "pending") {
    return res.status(409).json({ message: `Candidate was already ${candidate.status}` });
  }
  const { action, edits } = req.body || {};
  if (!["approve", "reject"].includes(action)) {
    return res.status(400).json({ message: 'action must be "approve" or "reject"' });
  }

  if (action === "approve") {
    const allowed = ["title", "modelAnswer", "difficulty", "domain", "explanation"];
    for (const key of allowed) {
      if (edits && typeof edits[key] === "string" && edits[key].trim()) candidate[key] = edits[key].trim();
    }
    const question = await Question.create({
      domain: candidate.domain,
      type: candidate.type,
      difficulty: candidate.difficulty,
      title: candidate.title,
      explanation: candidate.explanation,
      options: candidate.options,
      correctOptionIndex: candidate.correctOptionIndex,
      modelAnswer: candidate.modelAnswer,
      source: candidate.source,
      sourceUrl: candidate.sourceUrl,
      license: candidate.license,
      attribution: candidate.attribution,
      externalId: candidate.externalId,
      createdBy: req.user._id,
    });
    candidate.status = "approved";
    candidate.reviewedBy = req.user._id;
    candidate.reviewedAt = new Date();
    await candidate.save();
    return res.json({ candidate, question });
  }

  candidate.status = "rejected";
  candidate.reviewedBy = req.user._id;
  candidate.reviewedAt = new Date();
  await candidate.save();
  res.json({ candidate });
}

// Trigger an import run without waiting for the nightly job. Returns immediately.
let importRunning = false;
async function triggerImport(req, res) {
  const { runImporters, REGISTRY } = require("../importers");
  const requested = Array.isArray(req.body?.sources) ? req.body.sources.filter((s) => REGISTRY[s]) : undefined;
  if (importRunning) return res.status(409).json({ message: "An import is already running" });
  importRunning = true;
  runImporters(requested && requested.length ? requested : undefined)
    .catch((err) => console.error("Manual import failed:", err.message))
    .finally(() => {
      importRunning = false;
    });
  res.status(202).json({ message: "Import started. Check the review queue in a few minutes." });
}

// ---------- company tag suggestions ----------

async function suggestCompanyTag(req, res) {
  if (!isValidId(req.params.id)) return res.status(404).json({ message: "Question not found" });
  const tag = String(req.body?.tag || "").trim();
  if (!tag || tag.length > 60) return res.status(400).json({ message: "tag is required (max 60 characters)" });
  const question = await Question.findById(req.params.id).select("_id companyTags");
  if (!question) return res.status(404).json({ message: "Question not found" });
  if (question.companyTags.some((t) => t.toLowerCase() === tag.toLowerCase())) {
    return res.status(409).json({ message: "This question already has that company tag" });
  }
  try {
    const s = await CompanyTagSuggestion.create({ question: question._id, user: req.user._id, tag });
    res.status(201).json({ message: "Thanks! An admin will review your suggestion.", id: s._id });
  } catch (err) {
    if (err.code === 11000) return res.status(409).json({ message: "You already suggested that tag" });
    throw err;
  }
}

async function listTagSuggestions(req, res) {
  const status = ["pending", "approved", "rejected"].includes(req.query.status) ? req.query.status : "pending";
  const { page, limit, skip } = pagination(req.query);
  const [items, total] = await Promise.all([
    CompanyTagSuggestion.find({ status })
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate("question", "title domain")
      .populate("user", "name email")
      .lean(),
    CompanyTagSuggestion.countDocuments({ status }),
  ]);
  res.json({ items, total, page, limit, totalPages: Math.max(1, Math.ceil(total / limit)) });
}

async function reviewTagSuggestion(req, res) {
  if (!isValidId(req.params.id)) return res.status(404).json({ message: "Suggestion not found" });
  const s = await CompanyTagSuggestion.findById(req.params.id);
  if (!s) return res.status(404).json({ message: "Suggestion not found" });
  if (s.status !== "pending") return res.status(409).json({ message: `Suggestion was already ${s.status}` });
  const { action } = req.body || {};
  if (!["approve", "reject"].includes(action)) {
    return res.status(400).json({ message: 'action must be "approve" or "reject"' });
  }
  if (action === "approve") {
    await Question.updateOne({ _id: s.question }, { $addToSet: { companyTags: s.tag } });
    s.status = "approved";
  } else {
    s.status = "rejected";
  }
  await s.save();
  res.json(s);
}

// ---------- teaching material (read-only, any signed-in user) ----------

async function listMaterials(req, res) {
  const filter = {};
  if (req.query.domain) filter.domain = String(req.query.domain);
  if (req.query.search && String(req.query.search).trim()) {
    filter.title = { $regex: escapeRe(String(req.query.search).trim()), $options: "i" };
  }
  const items = await Material.find(filter).sort({ title: 1 }).select("-excerpt").lean();
  res.json({ items, total: items.length });
}

async function getMaterial(req, res) {
  if (!isValidId(req.params.id)) return res.status(404).json({ message: "Material not found" });
  const m = await Material.findById(req.params.id).lean();
  if (!m) return res.status(404).json({ message: "Material not found" });
  res.json(m);
}

module.exports = {
  listCandidates,
  reviewCandidate,
  triggerImport,
  suggestCompanyTag,
  listTagSuggestions,
  reviewTagSuggestion,
  listMaterials,
  getMaterial,
};
