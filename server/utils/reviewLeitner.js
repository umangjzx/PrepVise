const ReviewItem = require("../models/ReviewItem");
const { getSettings } = require("./settings");

const DEFAULT_INTERVAL_DAYS = [0, 1, 2, 4, 7, 14, 30];

// Advances a review item's Leitner box atomically via an aggregation-pipeline
// update, rather than reading the document into JS, mutating it, and calling
// .save(). Two concurrent grades of the same item (e.g. a double-click retry)
// can otherwise both read the same box/streak values and one increment is lost.
async function applyReviewResult(userId, questionId, isCorrect) {
  if (isCorrect === undefined || isCorrect === null) return null;

  const settings = await getSettings();
  const intervalDays =
    Array.isArray(settings.reviewIntervalDays) && settings.reviewIntervalDays.length > 0
      ? settings.reviewIntervalDays
      : DEFAULT_INTERVAL_DAYS;
  const maxBox = intervalDays.length - 1;
  const dayMs = 24 * 60 * 60 * 1000;

  const pipeline = isCorrect
    ? [
        {
          $set: {
            box: { $min: [{ $add: [{ $ifNull: ["$box", 0] }, 1] }, maxBox] },
            correctStreak: { $add: [{ $ifNull: ["$correctStreak", 0] }, 1] },
            wrongStreak: 0,
            lastResult: "correct",
          },
        },
        {
          $set: {
            nextReviewAt: { $add: [new Date(), { $multiply: [{ $arrayElemAt: [intervalDays, "$box"] }, dayMs] }] },
          },
        },
      ]
    : [
        { $set: { box: 0, wrongStreak: { $add: [{ $ifNull: ["$wrongStreak", 0] }, 1] }, correctStreak: 0, lastResult: "wrong" } },
        { $set: { nextReviewAt: new Date(Date.now() + intervalDays[0] * dayMs) } },
      ];

  const item = await ReviewItem.findOneAndUpdate({ user: userId, question: questionId }, pipeline, {
    upsert: true,
    new: true,
  });
  return item;
}

async function ensureDueForReview(userId, questionId) {
  return ReviewItem.findOneAndUpdate(
    { user: userId, question: questionId },
    { $setOnInsert: { box: 0, wrongStreak: 0, correctStreak: 0, nextReviewAt: new Date() } },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );
}

module.exports = { DEFAULT_INTERVAL_DAYS, applyReviewResult, ensureDueForReview };
