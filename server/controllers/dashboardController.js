const Attempt = require("../models/Attempt");
const Question = require("../models/Question");
const User = require("../models/User");
const { listAchievements } = require("../utils/achievements");

const DIFFICULTY_WEIGHT = { easy: 1, medium: 2, hard: 3 };

async function getAchievements(req, res) {
  const achievements = await listAchievements(req.user._id);
  res.json(achievements);
}

async function getDashboard(req, res) {
  const attempts = await Attempt.find({ user: req.user._id, completedAt: { $ne: null } });

  const totalAttempts = attempts.length;
  const averageScore = totalAttempts
    ? Math.round(attempts.reduce((sum, a) => sum + a.score, 0) / totalAttempts)
    : 0;

  const byDomain = {};
  for (const a of attempts) {
    if (!byDomain[a.domain]) byDomain[a.domain] = { domain: a.domain, attempts: 0, totalScore: 0 };
    byDomain[a.domain].attempts += 1;
    byDomain[a.domain].totalScore += a.score;
  }
  const topicBreakdown = Object.values(byDomain).map((d) => ({
    domain: d.domain,
    attempts: d.attempts,
    averageScore: Math.round(d.totalScore / d.attempts),
  }));

  const recentAttempts = attempts
    .sort((a, b) => b.createdAt - a.createdAt)
    .slice(0, 5)
    .map((a) => ({ id: a._id, domain: a.domain, score: a.score, completedAt: a.completedAt }));

  res.json({ totalAttempts, averageScore, topicBreakdown, recentAttempts });
}

async function getAdminStats(req, res) {
  const [userCount, questionCount, attemptCount] = await Promise.all([
    User.countDocuments(),
    Question.countDocuments(),
    Attempt.countDocuments({ completedAt: { $ne: null } }),
  ]);
  const byDomain = await Question.aggregate([
    { $group: { _id: "$domain", count: { $sum: 1 } } },
  ]);
  res.json({
    userCount,
    questionCount,
    attemptCount,
    questionsByDomain: byDomain.map((d) => ({ domain: d._id, count: d.count })),
  });
}

async function getLeaderboard(req, res) {
  const rows = await Attempt.aggregate([
    { $match: { completedAt: { $ne: null } } },
    {
      $group: {
        _id: "$user",
        averageScore: { $avg: "$score" },
        totalAttempts: { $sum: 1 },
      },
    },
    { $sort: { averageScore: -1, totalAttempts: -1 } },
    { $limit: 20 },
    {
      $lookup: {
        from: "users",
        localField: "_id",
        foreignField: "_id",
        as: "user",
      },
    },
    { $unwind: "$user" },
    { $match: { "user.role": "candidate" } },
    {
      $project: {
        _id: 0,
        userId: "$user._id",
        name: "$user.name",
        averageScore: { $round: ["$averageScore", 0] },
        totalAttempts: 1,
      },
    },
  ]);

  res.json(
    rows.map((r, i) => ({
      rank: i + 1,
      ...r,
      isCurrentUser: String(r.userId) === String(req.user._id),
    }))
  );
}

async function getMastery(req, res) {
  const rows = await Attempt.aggregate([
    { $match: { user: req.user._id, completedAt: { $ne: null } } },
    { $unwind: "$answers" },
    {
      $lookup: {
        from: "questions",
        localField: "answers.question",
        foreignField: "_id",
        as: "q",
      },
    },
    { $unwind: "$q" },
    {
      $group: {
        _id: { domain: "$q.domain", difficulty: "$q.difficulty" },
        correct: { $sum: { $cond: [{ $eq: ["$answers.isCorrect", true] }, 1, 0] } },
        total: { $sum: { $cond: [{ $ne: ["$answers.isCorrect", null] }, 1, 0] } },
      },
    },
  ]);

  const byDomain = {};
  for (const row of rows) {
    const { domain, difficulty } = row._id;
    const weight = DIFFICULTY_WEIGHT[difficulty] || 1;
    if (!byDomain[domain]) byDomain[domain] = { correctWeighted: 0, totalWeighted: 0, totalAnswered: 0 };
    byDomain[domain].correctWeighted += row.correct * weight;
    byDomain[domain].totalWeighted += row.total * weight;
    byDomain[domain].totalAnswered += row.total;
  }

  const mastery = Object.entries(byDomain).map(([domain, d]) => ({
    domain,
    masteryPct: d.totalWeighted ? Math.round((d.correctWeighted / d.totalWeighted) * 100) : 0,
    totalAnswered: d.totalAnswered,
  }));

  res.json(mastery);
}

async function getPercentile(req, res) {
  const rows = await Attempt.aggregate([
    { $match: { completedAt: { $ne: null } } },
    { $group: { _id: { user: "$user", domain: "$domain" }, avgScore: { $avg: "$score" } } },
    {
      $lookup: {
        from: "users",
        localField: "_id.user",
        foreignField: "_id",
        as: "user",
      },
    },
    { $unwind: "$user" },
    { $match: { "user.role": "candidate" } },
    { $project: { _id: 0, userId: "$_id.user", domain: "$_id.domain", avgScore: 1 } },
  ]);

  const byDomain = {};
  for (const row of rows) {
    if (!byDomain[row.domain]) byDomain[row.domain] = [];
    byDomain[row.domain].push(row);
  }

  const result = [];
  for (const [domain, entries] of Object.entries(byDomain)) {
    const sorted = [...entries].sort((a, b) => a.avgScore - b.avgScore);
    const mine = entries.find((e) => String(e.userId) === String(req.user._id));
    if (!mine) continue;
    const total = sorted.length;
    const countBelow = sorted.filter((e) => e.avgScore < mine.avgScore).length;
    const rank = total - sorted.filter((e) => e.avgScore >= mine.avgScore).length + 1;
    result.push({
      domain,
      percentile: total > 1 ? Math.round((countBelow / (total - 1)) * 100) : 100,
      rank,
      totalCandidates: total,
    });
  }

  res.json(result);
}

module.exports = { getDashboard, getAdminStats, getLeaderboard, getMastery, getPercentile, getAchievements };
