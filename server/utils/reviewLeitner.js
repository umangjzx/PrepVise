const ReviewItem = require("../models/ReviewItem");
const { getSettings } = require("./settings");

const DEFAULT_INTERVAL_DAYS = [0, 1, 2, 4, 7, 14, 30];

async function applyReviewResult(userId, questionId, isCorrect) {
  if (isCorrect === undefined || isCorrect === null) return null;

  const settings = await getSettings();
  const intervalDays =
    Array.isArray(settings.reviewIntervalDays) && settings.reviewIntervalDays.length > 0
      ? settings.reviewIntervalDays
      : DEFAULT_INTERVAL_DAYS;

  const item = await ReviewItem.findOneAndUpdate(
    { user: userId, question: questionId },
    { $setOnInsert: { box: 0, wrongStreak: 0, correctStreak: 0 } },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );

  if (isCorrect) {
    item.box = Math.min(item.box + 1, intervalDays.length - 1);
    item.correctStreak += 1;
    item.wrongStreak = 0;
    item.lastResult = "correct";
  } else {
    item.box = 0;
    item.wrongStreak += 1;
    item.correctStreak = 0;
    item.lastResult = "wrong";
  }
  item.nextReviewAt = new Date(Date.now() + intervalDays[item.box] * 24 * 60 * 60 * 1000);
  await item.save();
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
