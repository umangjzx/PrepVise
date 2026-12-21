const express = require("express");
const rateLimit = require("express-rate-limit");
const {
  listQuestions,
  getQuestion,
  createQuestion,
  updateQuestion,
  deleteQuestion,
  toggleBookmark,
  listBookmarks,
  getDailyQuestion,
  listCompanies,
  bulkImport,
  flagQuestion,
  aiExplainQuestion,
} = require("../controllers/questionController");
const { suggestCompanyTag } = require("../controllers/contentController");
const { protect, requireRole } = require("../middleware/auth");
const asyncHandler = require("../middleware/asyncHandler");

const router = express.Router();

// AI explanations make a paid, slow external call — cap it separately from
// normal traffic so a runaway client can't run up cost.
const aiExplainLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: "Too many AI explanation requests. Please wait a few minutes and try again." },
});

router.get("/bookmarks", protect, asyncHandler(listBookmarks));
router.get("/daily/today", protect, asyncHandler(getDailyQuestion));
router.get("/companies", protect, asyncHandler(listCompanies));
router.post("/import", protect, requireRole("admin"), asyncHandler(bulkImport));
router.get("/", protect, asyncHandler(listQuestions));
router.get("/:id", protect, asyncHandler(getQuestion));
router.post("/", protect, requireRole("admin"), asyncHandler(createQuestion));
router.put("/:id", protect, requireRole("admin"), asyncHandler(updateQuestion));
router.delete("/:id", protect, requireRole("admin"), asyncHandler(deleteQuestion));
router.post("/:id/bookmark", protect, asyncHandler(toggleBookmark));
router.post("/:id/company-tags", protect, asyncHandler(suggestCompanyTag));
router.post("/:id/flag", protect, asyncHandler(flagQuestion));
router.post("/:id/ai-explain", protect, aiExplainLimiter, asyncHandler(aiExplainQuestion));

module.exports = router;
