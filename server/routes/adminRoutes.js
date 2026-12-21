const express = require("express");
const {
  listUsers,
  updateUserRole,
  updateUserStatus,
  getUserAttempts,
  getAttemptDetail,
  getAnalytics,
  listFlags,
  resolveFlag,
  getQuestionQuality,
  getAppSettings,
  updateAppSettings,
} = require("../controllers/adminController");
const {
  listCandidates,
  reviewCandidate,
  triggerImport,
  listTagSuggestions,
  reviewTagSuggestion,
} = require("../controllers/contentController");
const { protect, requireRole } = require("../middleware/auth");
const asyncHandler = require("../middleware/asyncHandler");

const router = express.Router();

router.use(protect, requireRole("admin"));

router.get("/users", asyncHandler(listUsers));
router.patch("/users/:id/role", asyncHandler(updateUserRole));
router.patch("/users/:id/status", asyncHandler(updateUserStatus));
router.get("/users/:id/attempts", asyncHandler(getUserAttempts));
router.get("/attempts/:id", asyncHandler(getAttemptDetail));

router.get("/analytics", asyncHandler(getAnalytics));

router.get("/flags", asyncHandler(listFlags));
router.patch("/flags/:id", asyncHandler(resolveFlag));

router.get("/question-quality", asyncHandler(getQuestionQuality));

router.get("/settings", asyncHandler(getAppSettings));
router.put("/settings", asyncHandler(updateAppSettings));

router.get("/candidates", asyncHandler(listCandidates));
router.patch("/candidates/:id", asyncHandler(reviewCandidate));
router.post("/import", asyncHandler(triggerImport));
router.get("/company-tags", asyncHandler(listTagSuggestions));
router.patch("/company-tags/:id", asyncHandler(reviewTagSuggestion));

module.exports = router;
