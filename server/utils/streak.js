const User = require("../models/User");

function dayKey(date = new Date(), offsetMinutes = 0) {
  // JS getTimezoneOffset()-style value: local = UTC - offsetMinutes.
  const shifted = new Date(date.getTime() - offsetMinutes * 60 * 1000);
  return shifted.toISOString().slice(0, 10);
}

// Atomically advances a user's daily streak. Uses a conditional findOneAndUpdate
// (rather than read-modify-write on the in-memory req.user doc) so two concurrent
// requests for the same user can't both read the same lastActiveDate and silently
// drop one increment.
async function bumpStreak(user) {
  const offset = user.timezoneOffsetMinutes || 0;
  const today = dayKey(new Date(), offset);
  const yesterday = dayKey(new Date(Date.now() - 24 * 60 * 60 * 1000), offset);

  const continued = await User.findOneAndUpdate(
    { _id: user._id, lastActiveDate: yesterday },
    [
      { $set: { dailyStreak: { $add: [{ $ifNull: ["$dailyStreak", 0] }, 1] }, lastActiveDate: today } },
      { $set: { longestStreak: { $max: [{ $ifNull: ["$longestStreak", 0] }, "$dailyStreak"] } } },
    ],
    { new: true }
  );
  if (continued) return continued;

  // Not a same-day repeat and not a yesterday-continuation: start (or restart) at 1.
  // The lastActiveDate !== today guard keeps this a no-op if another concurrent
  // request already recorded today's activity.
  return User.findOneAndUpdate(
    { _id: user._id, lastActiveDate: { $ne: today } },
    [
      { $set: { dailyStreak: 1, lastActiveDate: today } },
      { $set: { longestStreak: { $max: [{ $ifNull: ["$longestStreak", 0] }, 1] } } },
    ],
    { new: true }
  );
}

module.exports = { dayKey, bumpStreak };
