const ReviewItem = require("../models/ReviewItem");
const { applyReviewResult } = require("../utils/reviewLeitner");
const { checkAndAward } = require("../utils/achievements");

const DEFAULT_PAGE_SIZE = 20;
const MAX_PAGE_SIZE = 100;

async function listDue(req, res) {
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(MAX_PAGE_SIZE, Math.max(1, Number(req.query.limit) || DEFAULT_PAGE_SIZE));
  const skip = (page - 1) * limit;

  const filter = { user: req.user._id, nextReviewAt: { $lte: new Date() } };

  const [items, total] = await Promise.all([
    ReviewItem.find(filter).sort({ nextReviewAt: 1 }).skip(skip).limit(limit).populate("question").lean(),
    ReviewItem.countDocuments(filter),
  ]);

  res.json({
    items: items.filter((i) => i.question).map((i) => ({
      _id: i._id,
      question: i.question,
      box: i.box,
      wrongStreak: i.wrongStreak,
      correctStreak: i.correctStreak,
      nextReviewAt: i.nextReviewAt,
      lastResult: i.lastResult,
    })),
    total,
    page,
    limit,
    totalPages: Math.max(1, Math.ceil(total / limit)),
  });
}

async function gradeReview(req, res) {
  const { result } = req.body;
  if (!["correct", "wrong"].includes(result)) {
    return res.status(400).json({ message: "result must be 'correct' or 'wrong'" });
  }
  const item = await applyReviewResult(req.user._id, req.params.questionId, result === "correct");
  if (!item) return res.status(404).json({ message: "Could not grade review item" });
  const newAchievements = await checkAndAward(req.user._id);
  res.json({ ...item.toObject(), newAchievements });
}

module.exports = { listDue, gradeReview };
