function dayKey(date = new Date()) {
  return date.toISOString().slice(0, 10);
}

function updateStreak(user) {
  const today = dayKey();
  if (user.lastActiveDate === today) return;

  const yesterday = dayKey(new Date(Date.now() - 24 * 60 * 60 * 1000));
  user.dailyStreak = user.lastActiveDate === yesterday ? user.dailyStreak + 1 : 1;
  user.longestStreak = Math.max(user.longestStreak || 0, user.dailyStreak);
  user.lastActiveDate = today;
}

module.exports = { updateStreak, dayKey };
