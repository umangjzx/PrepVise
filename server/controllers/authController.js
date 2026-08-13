const jwt = require("jsonwebtoken");
const User = require("../models/User");

function signToken(user) {
  return jwt.sign({ id: user._id, role: user.role }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || "7d",
  });
}

function sanitize(user) {
  return {
    id: user._id,
    name: user.name,
    email: user.email,
    role: user.role,
    createdAt: user.createdAt,
    dailyStreak: user.dailyStreak || 0,
    longestStreak: user.longestStreak || 0,
    goals: user.goals || {},
  };
}

function normalizedOffset(value) {
  const n = Number(value);
  return Number.isFinite(n) ? Math.max(-720, Math.min(840, n)) : undefined;
}

async function register(req, res) {
  const { name, email, password, timezoneOffsetMinutes } = req.body;
  if (!name || !email || !password) {
    return res.status(400).json({ message: "Name, email and password are required" });
  }
  if (password.length < 6) {
    return res.status(400).json({ message: "Password must be at least 6 characters" });
  }
  const existing = await User.findOne({ email: email.toLowerCase() });
  if (existing) return res.status(409).json({ message: "Email already registered" });

  const offset = normalizedOffset(timezoneOffsetMinutes);
  const user = await User.create({ name, email, password, timezoneOffsetMinutes: offset ?? 0 });
  const token = signToken(user);
  res.status(201).json({ user: sanitize(user), token });
}

async function login(req, res) {
  const { email, password, timezoneOffsetMinutes } = req.body;
  if (!email || !password) {
    return res.status(400).json({ message: "Email and password are required" });
  }
  const user = await User.findOne({ email: email.toLowerCase() }).select("+password");
  if (!user || !(await user.comparePassword(password))) {
    return res.status(401).json({ message: "Invalid email or password" });
  }
  if (user.disabled) {
    return res.status(403).json({ message: "This account has been disabled" });
  }
  const offset = normalizedOffset(timezoneOffsetMinutes);
  if (offset !== undefined && offset !== user.timezoneOffsetMinutes) {
    user.timezoneOffsetMinutes = offset;
    await user.save();
  }
  const token = signToken(user);
  res.json({ user: sanitize(user), token });
}

async function me(req, res) {
  res.json({ user: sanitize(req.user) });
}

async function updateProfile(req, res) {
  const { name } = req.body;
  if (!name || !name.trim()) return res.status(400).json({ message: "Name is required" });
  req.user.name = name.trim();
  await req.user.save();
  res.json({ user: sanitize(req.user) });
}

async function updatePassword(req, res) {
  const { currentPassword, newPassword } = req.body;
  if (!currentPassword || !newPassword) {
    return res.status(400).json({ message: "Current and new password are required" });
  }
  if (newPassword.length < 6) {
    return res.status(400).json({ message: "New password must be at least 6 characters" });
  }
  const user = await User.findById(req.user._id).select("+password");
  if (!(await user.comparePassword(currentPassword))) {
    return res.status(401).json({ message: "Current password is incorrect" });
  }
  user.password = newPassword;
  await user.save();
  res.json({ message: "Password updated" });
}

async function updateGoals(req, res) {
  const { targetStreak, targetScore, targetWeeklyAttempts } = req.body;
  req.user.goals = {
    targetStreak: targetStreak !== undefined && targetStreak !== "" ? Number(targetStreak) : undefined,
    targetScore: targetScore !== undefined && targetScore !== "" ? Number(targetScore) : undefined,
    targetWeeklyAttempts:
      targetWeeklyAttempts !== undefined && targetWeeklyAttempts !== "" ? Number(targetWeeklyAttempts) : undefined,
  };
  await req.user.save();
  res.json({ user: sanitize(req.user) });
}

module.exports = { register, login, me, updateProfile, updatePassword, updateGoals };
