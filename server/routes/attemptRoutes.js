const express = require("express");
const rateLimit = require("express-rate-limit");
const {
  startSession,
  submitSession,
  nextAdaptiveQuestion,
  listAttempts,
  getAttempt,
  selfRateAnswer,
  aiGradeAnswer,
} = require("../controllers/attemptController");
const { protect } = require("../middleware/auth");
const asyncHandler = require("../middleware/asyncHandler");

const router = express.Router();

// AI grading makes a paid, slow external call — cap it separately from normal
// traffic so a runaway client (or a user mashing the button) can't run up cost.
const aiGradeLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: "Too many AI grading requests. Please wait a few minutes and try again." },
});

router.use(protect);
router.post("/start", asyncHandler(startSession));
router.post("/:id/submit", asyncHandler(submitSession));
router.post("/:id/next", asyncHandler(nextAdaptiveQuestion));
router.patch("/:id/answers/:questionId/self-rate", asyncHandler(selfRateAnswer));
router.post("/:id/answers/:questionId/ai-grade", aiGradeLimiter, asyncHandler(aiGradeAnswer));
router.get("/", asyncHandler(listAttempts));
router.get("/:id", asyncHandler(getAttempt));

module.exports = router;
