const express = require("express");
const {
  getDashboard,
  getAdminStats,
  getLeaderboard,
  getMastery,
  getPercentile,
  getAchievements,
} = require("../controllers/dashboardController");
const { protect, requireRole } = require("../middleware/auth");
const asyncHandler = require("../middleware/asyncHandler");

const router = express.Router();

router.get("/", protect, asyncHandler(getDashboard));
router.get("/leaderboard", protect, asyncHandler(getLeaderboard));
router.get("/mastery", protect, asyncHandler(getMastery));
router.get("/percentile", protect, asyncHandler(getPercentile));
router.get("/achievements", protect, asyncHandler(getAchievements));
router.get("/admin", protect, requireRole("admin"), asyncHandler(getAdminStats));

module.exports = router;
