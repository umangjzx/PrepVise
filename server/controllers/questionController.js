const Question = require("../models/Question");
const Bookmark = require("../models/Bookmark");
const QuestionFlag = require("../models/QuestionFlag");
const { ensureDueForReview } = require("../utils/reviewLeitner");
const { parseCSV } = require("../utils/csvParse");
const { checkAndAward } = require("../utils/achievements");
const { explainQuestion } = require("../utils/ai");

const VALID_DOMAINS = ["DSA", "Web Development", "HR", "Aptitude", "Computer Science"];
const VALID_TYPES = ["mcq", "subjective"];
const VALID_DIFFICULTIES = ["easy", "medium", "hard"];

const AI_ERROR_MESSAGES = {
  AI_NOT_CONFIGURED: "AI explanations aren't set up on this server yet.",
  AI_UNAUTHORIZED: "AI explanations are misconfigured (invalid API key).",
  AI_REQUEST_FAILED: "Couldn't reach the AI service. Please try again.",
  AI_PROVIDER_ERROR: "The AI service had an error. Please try again.",
  AI_EMPTY_RESPONSE: "The AI service returned nothing. Please try again.",
  AI_BAD_RESPONSE: "The AI service returned an unexpected response. Please try again.",
};

const DEFAULT_PAGE_SIZE = 20;
const MAX_PAGE_SIZE = 100;

async function listQuestions(req, res) {
  const { domain, difficulty, companyTag, type, search } = req.query;
  const filter = {};
  if (domain) filter.domain = domain;
  if (difficulty) filter.difficulty = difficulty;
  if (type) filter.type = type;
  if (companyTag) filter.companyTags = companyTag;
  if (search && search.trim()) {
    filter.title = { $regex: search.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), $options: "i" };
  }

  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(MAX_PAGE_SIZE, Math.max(1, Number(req.query.limit) || DEFAULT_PAGE_SIZE));
  const skip = (page - 1) * limit;

  const [questions, total] = await Promise.all([
    Question.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
    Question.countDocuments(filter),
  ]);

  let bookmarkedIds = new Set();
  if (req.user) {
    const bookmarks = await Bookmark.find({
      user: req.user._id,
      question: { $in: questions.map((q) => q._id) },
    }).select("question");
    bookmarkedIds = new Set(bookmarks.map((b) => String(b.question)));
  }

  res.json({
    items: questions.map((q) => ({
      ...q,
      isBookmarked: bookmarkedIds.has(String(q._id)),
    })),
    total,
    page,
    limit,
    totalPages: Math.max(1, Math.ceil(total / limit)),
  });
}

async function getQuestion(req, res) {
  const question = await Question.findById(req.params.id);
  if (!question) return res.status(404).json({ message: "Question not found" });
  res.json(question);
}

async function createQuestion(req, res) {
  const question = await Question.create({ ...req.body, createdBy: req.user._id });
  res.status(201).json(question);
}

async function updateQuestion(req, res) {
  const question = await Question.findByIdAndUpdate(req.params.id, req.body, {
    new: true,
    runValidators: true,
  });
  if (!question) return res.status(404).json({ message: "Question not found" });
  res.json(question);
}

async function deleteQuestion(req, res) {
  const question = await Question.findByIdAndDelete(req.params.id);
  if (!question) return res.status(404).json({ message: "Question not found" });
  res.json({ message: "Question deleted" });
}

async function toggleBookmark(req, res) {
  const existing = await Bookmark.findOne({ user: req.user._id, question: req.params.id });
  if (existing) {
    await existing.deleteOne();
    return res.json({ bookmarked: false });
  }
  await Bookmark.create({ user: req.user._id, question: req.params.id });
  await ensureDueForReview(req.user._id, req.params.id);
  const newAchievements = await checkAndAward(req.user._id);
  res.json({ bookmarked: true, newAchievements });
}

async function listBookmarks(req, res) {
  const bookmarks = await Bookmark.find({ user: req.user._id }).populate("question");
  res.json(bookmarks.map((b) => b.question).filter(Boolean));
}

function dayOfYear(date) {
  const start = new Date(date.getFullYear(), 0, 0);
  const diff = date - start;
  return Math.floor(diff / (1000 * 60 * 60 * 24));
}

async function getDailyQuestion(req, res) {
  const total = await Question.countDocuments();
  if (total === 0) return res.status(404).json({ message: "No questions available" });

  const index = dayOfYear(new Date()) % total;
  const question = await Question.findOne().sort({ _id: 1 }).skip(index);
  if (!question) return res.status(404).json({ message: "No questions available" });

  const bookmark = await Bookmark.findOne({ user: req.user._id, question: question._id });
  res.json({ ...question.toObject(), isBookmarked: !!bookmark });
}

async function flagQuestion(req, res) {
  const { reason } = req.body;
  if (!reason || !reason.trim()) return res.status(400).json({ message: "reason is required" });
  const question = await Question.findById(req.params.id);
  if (!question) return res.status(404).json({ message: "Question not found" });
  const existingOpen = await QuestionFlag.findOne({ user: req.user._id, question: req.params.id, status: "open" });
  if (existingOpen) {
    return res.status(409).json({ message: "You already have an open report for this question" });
  }
  const flag = await QuestionFlag.create({ user: req.user._id, question: req.params.id, reason: reason.trim() });
  res.status(201).json(flag);
}

async function aiExplainQuestion(req, res) {
  const { userAnswer } = req.body;
  const question = await Question.findById(req.params.id);
  if (!question) return res.status(404).json({ message: "Question not found" });

  let result;
  try {
    result = await explainQuestion({
      title: question.title,
      type: question.type,
      options: question.options,
      correctOptionIndex: question.correctOptionIndex,
      modelAnswer: question.modelAnswer,
      explanation: question.explanation,
      userAnswer,
    });
  } catch (err) {
    console.error("AI explain failed:", err);
    return res.status(502).json({ message: AI_ERROR_MESSAGES[err.code] || "AI explanation failed. Please try again." });
  }

  res.json({ explanation: result.explanation });
}

async function listCompanies(req, res) {
  const rows = await Question.aggregate([
    { $unwind: "$companyTags" },
    { $group: { _id: "$companyTags", count: { $sum: 1 } } },
    { $sort: { count: -1 } },
  ]);
  res.json(rows.map((r) => ({ company: r._id, count: r.count })));
}

function validateAndNormalizeRow(raw, rowNumber) {
  const domain = (raw.domain || "").trim();
  const type = (raw.type || "").trim();
  const difficulty = (raw.difficulty || "").trim();
  const title = (raw.title || "").trim();

  if (!VALID_DOMAINS.includes(domain)) return { error: `row ${rowNumber}: invalid domain "${domain}"` };
  if (!VALID_TYPES.includes(type)) return { error: `row ${rowNumber}: invalid type "${type}"` };
  if (!VALID_DIFFICULTIES.includes(difficulty)) {
    return { error: `row ${rowNumber}: invalid difficulty "${difficulty}"` };
  }
  if (!title) return { error: `row ${rowNumber}: title is required` };

  const companyTags = Array.isArray(raw.companyTags)
    ? raw.companyTags
    : String(raw.companyTags || "")
        .split(/[;,]/)
        .map((t) => t.trim())
        .filter(Boolean);

  const doc = { domain, type, difficulty, title, companyTags, explanation: (raw.explanation || "").trim() };

  if (type === "mcq") {
    const options = Array.isArray(raw.options)
      ? raw.options
      : String(raw.options || "")
          .split(";")
          .map((o) => o.trim())
          .filter(Boolean);
    const correctOptionIndex = Number(raw.correctOptionIndex);
    if (options.length < 2) return { error: `row ${rowNumber}: mcq requires at least 2 options` };
    if (!Number.isInteger(correctOptionIndex) || correctOptionIndex < 0 || correctOptionIndex >= options.length) {
      return { error: `row ${rowNumber}: correctOptionIndex must be a valid index into options` };
    }
    doc.options = options;
    doc.correctOptionIndex = correctOptionIndex;
  } else {
    const modelAnswer = (raw.modelAnswer || "").trim();
    if (!modelAnswer) return { error: `row ${rowNumber}: subjective questions require modelAnswer` };
    doc.modelAnswer = modelAnswer;
  }

  return { doc };
}

async function bulkImport(req, res) {
  const { format, content } = req.body;
  if (!content || !content.trim()) return res.status(400).json({ message: "content is required" });

  let rawRows;
  if (format === "csv") {
    rawRows = parseCSV(content);
  } else {
    let parsed;
    try {
      parsed = JSON.parse(content);
    } catch (err) {
      return res.status(400).json({ message: `Invalid JSON: ${err.message}` });
    }
    rawRows = Array.isArray(parsed) ? parsed : parsed.questions;
    if (!Array.isArray(rawRows)) {
      return res.status(400).json({ message: "JSON content must be an array or { questions: [...] }" });
    }
  }

  const valid = [];
  const failed = [];
  rawRows.forEach((raw, i) => {
    const { doc, error } = validateAndNormalizeRow(raw, i + 1);
    if (error) failed.push({ row: i + 1, reason: error });
    else valid.push({ ...doc, createdBy: req.user._id });
  });

  let inserted = 0;
  if (valid.length > 0) {
    const result = await Question.insertMany(valid, { ordered: false });
    inserted = result.length;
  }

  res.json({ inserted, failed });
}

module.exports = {
  listQuestions,
  getQuestion,
  createQuestion,
  updateQuestion,
  deleteQuestion,
  toggleBookmark,
  listBookmarks,
  getDailyQuestion,
  listCompanies,
  bulkImport,
  flagQuestion,
  aiExplainQuestion,
};
