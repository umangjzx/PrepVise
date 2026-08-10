const express = require("express");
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
} = require("../controllers/questionController");
const { protect, requireRole } = require("../middleware/auth");
const asyncHandler = require("../middleware/asyncHandler");

const router = express.Router();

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
router.post("/:id/flag", protect, asyncHandler(flagQuestion));

module.exports = router;
