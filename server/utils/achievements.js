const User = require("../models/User");
const Attempt = require("../models/Attempt");
const Bookmark = require("../models/Bookmark");
const ReviewItem = require("../models/ReviewItem");
const UserAchievement = require("../models/UserAchievement");

const DEFINITIONS = [
  { key: "first_attempt", label: "First Steps", description: "Complete your first mock interview.", check: (s) => s.totalAttempts >= 1 },
  { key: "attempts_10", label: "Getting Serious", description: "Complete 10 mock interviews.", check: (s) => s.totalAttempts >= 10 },
  { key: "attempts_50", label: "Grinder", description: "Complete 50 mock interviews.", check: (s) => s.totalAttempts >= 50 },
  { key: "attempts_100", label: "Century Club", description: "Complete 100 mock interviews.", check: (s) => s.totalAttempts >= 100 },
  { key: "streak_3", label: "Warming Up", description: "Reach a 3-day practice streak.", check: (s) => s.dailyStreak >= 3 },
  { key: "streak_7", label: "One Week Strong", description: "Reach a 7-day practice streak.", check: (s) => s.dailyStreak >= 7 },
  { key: "streak_30", label: "Unstoppable", description: "Reach a 30-day practice streak.", check: (s) => s.dailyStreak >= 30 },
  { key: "century_score", label: "Perfect Score", description: "Score 100% on a mock interview.", check: (s) => s.hasCentury },
  { key: "adaptive_master", label: "Adaptive Master", description: "Complete an adaptive session with zero wrong answers.", check: (s) => s.hasPerfectAdaptive },
  { key: "bookworm", label: "Bookworm", description: "Bookmark 10 questions.", check: (s) => s.bookmarkCount >= 10 },
  { key: "reviewer", label: "Dedicated Reviewer", description: "Grade 25 spaced-repetition reviews.", check: (s) => s.reviewCount >= 25 },
];

async function checkAndAward(userId) {
  const [user, totalAttempts, bookmarkCount, reviewCount, hasCentury, hasPerfectAdaptive, earned] = await Promise.all([
    User.findById(userId).select("dailyStreak"),
    Attempt.countDocuments({ user: userId, completedAt: { $ne: null } }),
    Bookmark.countDocuments({ user: userId }),
    ReviewItem.countDocuments({ user: userId, lastResult: { $exists: true } }),
    Attempt.exists({ user: userId, score: 100 }),
    Attempt.exists({
      user: userId,
      mode: "adaptive",
      completedAt: { $ne: null },
      answers: { $not: { $elemMatch: { isCorrect: false } } },
    }),
    UserAchievement.find({ user: userId }).select("key"),
  ]);

  const stats = {
    totalAttempts,
    bookmarkCount,
    reviewCount,
    dailyStreak: user?.dailyStreak || 0,
    hasCentury: !!hasCentury,
    hasPerfectAdaptive: !!hasPerfectAdaptive,
  };

  const earnedKeys = new Set(earned.map((e) => e.key));
  const newlyEarned = [];

  for (const def of DEFINITIONS) {
    if (earnedKeys.has(def.key)) continue;
    if (!def.check(stats)) continue;
    try {
      await UserAchievement.create({ user: userId, key: def.key });
      newlyEarned.push({ key: def.key, label: def.label, description: def.description });
    } catch (err) {
      // duplicate-key race from a concurrent trigger; ignore
    }
  }

  return newlyEarned;
}

async function listAchievements(userId) {
  const earned = await UserAchievement.find({ user: userId });
  const earnedMap = new Map(earned.map((e) => [e.key, e.earnedAt]));
  return DEFINITIONS.map((def) => ({
    key: def.key,
    label: def.label,
    description: def.description,
    earned: earnedMap.has(def.key),
    earnedAt: earnedMap.get(def.key) || null,
  }));
}

module.exports = { DEFINITIONS, checkAndAward, listAchievements };
