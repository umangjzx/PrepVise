const User = require("../models/User");
const Attempt = require("../models/Attempt");
const Question = require("../models/Question");
const QuestionFlag = require("../models/QuestionFlag");
const { getSettings } = require("../utils/settings");

const DEFAULT_PAGE_SIZE = 20;
const MAX_PAGE_SIZE = 100;

function pagination(query, defaultSize = DEFAULT_PAGE_SIZE) {
  const page = Math.max(1, Number(query.page) || 1);
  const limit = Math.min(MAX_PAGE_SIZE, Math.max(1, Number(query.limit) || defaultSize));
  return { page, limit, skip: (page - 1) * limit };
}

// ---------- users ----------

async function listUsers(req, res) {
  const { search, role, status } = req.query;
  const filter = {};
  if (search && search.trim()) {
    const re = new RegExp(search.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
    filter.$or = [{ name: re }, { email: re }];
  }
  if (["candidate", "admin"].includes(role)) filter.role = role;
  if (status === "disabled") filter.disabled = true;
  else if (status === "enabled") filter.disabled = { $ne: true };
  const { page, limit, skip } = pagination(req.query);
  const [items, total] = await Promise.all([
    User.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
    User.countDocuments(filter),
  ]);
  res.json({ items, total, page, limit, totalPages: Math.max(1, Math.ceil(total / limit)) });
}

async function updateUserRole(req, res) {
  const { role } = req.body;
  if (!["candidate", "admin"].includes(role)) {
    return res.status(400).json({ message: "role must be 'candidate' or 'admin'" });
  }
  if (String(req.params.id) === String(req.user._id)) {
    return res.status(400).json({ message: "You cannot change your own role" });
  }
  const user = await User.findByIdAndUpdate(req.params.id, { role }, { new: true });
  if (!user) return res.status(404).json({ message: "User not found" });
  res.json(user);
}

async function updateUserStatus(req, res) {
  const { disabled } = req.body;
  if (typeof disabled !== "boolean") return res.status(400).json({ message: "disabled must be a boolean" });
  if (String(req.params.id) === String(req.user._id)) {
    return res.status(400).json({ message: "You cannot disable your own account" });
  }
  const user = await User.findByIdAndUpdate(req.params.id, { disabled }, { new: true });
  if (!user) return res.status(404).json({ message: "User not found" });
  res.json(user);
}

async function getUserAttempts(req, res) {
  const { page, limit, skip } = pagination(req.query);
  const filter = { user: req.params.id };
  if (req.query.domain) filter.domain = req.query.domain;
  const [items, total] = await Promise.all([
    Attempt.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
    Attempt.countDocuments(filter),
  ]);
  res.json({ items, total, page, limit, totalPages: Math.max(1, Math.ceil(total / limit)) });
}

async function getAttemptDetail(req, res) {
  const attempt = await Attempt.findById(req.params.id).populate("answers.question").populate("user", "name email");
  if (!attempt) return res.status(404).json({ message: "Attempt not found" });
  res.json(attempt);
}

// ---------- analytics ----------

async function getAnalytics(req, res) {
  const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
  const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);

  const [attemptsPerDay, domainBreakdown, totalStarted, totalCompleted, activeUsersPerDayRaw] = await Promise.all([
    Attempt.aggregate([
      { $match: { completedAt: { $gte: thirtyDaysAgo } } },
      { $group: { _id: { $dateToString: { format: "%Y-%m-%d", date: "$completedAt" } }, count: { $sum: 1 } } },
      { $sort: { _id: 1 } },
    ]),
    Attempt.aggregate([
      { $match: { completedAt: { $ne: null } } },
      { $group: { _id: "$domain", count: { $sum: 1 }, avgScore: { $avg: "$score" } } },
      { $project: { _id: 0, domain: "$_id", count: 1, avgScore: { $round: ["$avgScore", 0] } } },
    ]),
    Attempt.countDocuments({}),
    Attempt.countDocuments({ completedAt: { $ne: null } }),
    Attempt.aggregate([
      { $match: { startedAt: { $gte: sevenDaysAgo } } },
      {
        $group: {
          _id: { day: { $dateToString: { format: "%Y-%m-%d", date: "$startedAt" } }, user: "$user" },
        },
      },
      { $group: { _id: "$_id.day", count: { $sum: 1 } } },
      { $sort: { _id: 1 } },
    ]),
  ]);

  res.json({
    attemptsPerDay: attemptsPerDay.map((r) => ({ date: r._id, count: r.count })),
    domainBreakdown,
    completionRate: totalStarted ? Math.round((totalCompleted / totalStarted) * 100) : 0,
    totalStarted,
    totalCompleted,
    activeUsersPerDay: activeUsersPerDayRaw.map((r) => ({ date: r._id, count: r.count })),
  });
}

// ---------- moderation ----------

async function listFlags(req, res) {
  const status = req.query.status && ["open", "resolved"].includes(req.query.status) ? req.query.status : "open";
  const { page, limit, skip } = pagination(req.query);
  const filter = { status };
  const [items, total] = await Promise.all([
    QuestionFlag.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate("question", "title domain difficulty")
      .populate("user", "name email"),
    QuestionFlag.countDocuments(filter),
  ]);
  res.json({ items, total, page, limit, totalPages: Math.max(1, Math.ceil(total / limit)) });
}

async function resolveFlag(req, res) {
  const { status } = req.body;
  if (!["open", "resolved"].includes(status)) {
    return res.status(400).json({ message: "status must be 'open' or 'resolved'" });
  }
  const flag = await QuestionFlag.findByIdAndUpdate(req.params.id, { status }, { new: true });
  if (!flag) return res.status(404).json({ message: "Flag not found" });
  res.json(flag);
}

// ---------- question quality ----------

async function getQuestionQuality(req, res) {
  const referencedIds = await Attempt.distinct("answers.question");

  const [zeroAttemptTotal, zeroAttempt, lowAccuracy, duplicateTitles] = await Promise.all([
    Question.countDocuments({ _id: { $nin: referencedIds } }),
    Question.find({ _id: { $nin: referencedIds } }).select("title domain difficulty").limit(50),
    Attempt.aggregate([
      { $match: { completedAt: { $ne: null } } },
      { $unwind: "$answers" },
      { $match: { "answers.isCorrect": { $ne: null } } },
      {
        $group: {
          _id: "$answers.question",
          correct: { $sum: { $cond: ["$answers.isCorrect", 1, 0] } },
          total: { $sum: 1 },
        },
      },
      { $match: { total: { $gte: 3 } } },
      { $addFields: { accuracy: { $divide: ["$correct", "$total"] } } },
      { $match: { accuracy: { $lt: 0.3 } } },
      { $sort: { accuracy: 1 } },
      { $limit: 50 },
      { $lookup: { from: "questions", localField: "_id", foreignField: "_id", as: "question" } },
      { $unwind: "$question" },
      {
        $project: {
          _id: 0,
          questionId: "$_id",
          title: "$question.title",
          domain: "$question.domain",
          correct: 1,
          total: 1,
          accuracyPct: { $round: [{ $multiply: ["$accuracy", 100] }, 0] },
        },
      },
    ]),
    Question.aggregate([
      { $group: { _id: "$title", count: { $sum: 1 } } },
      { $match: { count: { $gt: 1 } } },
      { $sort: { count: -1 } },
      { $limit: 50 },
      { $project: { _id: 0, title: "$_id", count: 1 } },
    ]),
  ]);

  res.json({ zeroAttempt, zeroAttemptTotal, lowAccuracy, duplicateTitles });
}

// ---------- settings ----------

async function getAppSettings(req, res) {
  const settings = await getSettings();
  res.json(settings);
}

async function updateAppSettings(req, res) {
  const { adaptiveUpStreak, adaptiveDownStreak, reviewIntervalDays, defaultSessionSize, minSessionSize, maxSessionSize } =
    req.body;
  const settings = await getSettings();

  const positiveInt = (v) => Number.isInteger(v) && v > 0;

  if (adaptiveUpStreak !== undefined) {
    if (!positiveInt(Number(adaptiveUpStreak))) return res.status(400).json({ message: "adaptiveUpStreak must be a positive integer" });
    settings.adaptiveUpStreak = Number(adaptiveUpStreak);
  }
  if (adaptiveDownStreak !== undefined) {
    if (!positiveInt(Number(adaptiveDownStreak))) return res.status(400).json({ message: "adaptiveDownStreak must be a positive integer" });
    settings.adaptiveDownStreak = Number(adaptiveDownStreak);
  }
  if (defaultSessionSize !== undefined) {
    if (!positiveInt(Number(defaultSessionSize))) return res.status(400).json({ message: "defaultSessionSize must be a positive integer" });
    settings.defaultSessionSize = Number(defaultSessionSize);
  }
  if (minSessionSize !== undefined) {
    if (!positiveInt(Number(minSessionSize))) return res.status(400).json({ message: "minSessionSize must be a positive integer" });
    settings.minSessionSize = Number(minSessionSize);
  }
  if (maxSessionSize !== undefined) {
    if (!positiveInt(Number(maxSessionSize))) return res.status(400).json({ message: "maxSessionSize must be a positive integer" });
    settings.maxSessionSize = Number(maxSessionSize);
  }
  if (reviewIntervalDays !== undefined) {
    const arr = Array.isArray(reviewIntervalDays) ? reviewIntervalDays.map(Number) : null;
    if (!arr || arr.length === 0 || arr.some((n) => Number.isNaN(n) || n < 0)) {
      return res.status(400).json({ message: "reviewIntervalDays must be an array of non-negative numbers" });
    }
    settings.reviewIntervalDays = arr;
  }

  if (settings.minSessionSize > settings.maxSessionSize) {
    return res.status(400).json({ message: "minSessionSize cannot be greater than maxSessionSize" });
  }

  await settings.save();
  res.json(settings);
}

module.exports = {
  listUsers,
  updateUserRole,
  updateUserStatus,
  getUserAttempts,
  getAttemptDetail,
  getAnalytics,
  listFlags,
  resolveFlag,
  getQuestionQuality,
  getAppSettings,
  updateAppSettings,
};
