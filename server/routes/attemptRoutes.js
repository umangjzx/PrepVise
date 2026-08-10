const express = require("express");
const {
  startSession,
  submitSession,
  nextAdaptiveQuestion,
  listAttempts,
  getAttempt,
  selfRateAnswer,
} = require("../controllers/attemptController");
const { protect } = require("../middleware/auth");
const asyncHandler = require("../middleware/asyncHandler");

const router = express.Router();

router.use(protect);
router.post("/start", asyncHandler(startSession));
router.post("/:id/submit", asyncHandler(submitSession));
router.post("/:id/next", asyncHandler(nextAdaptiveQuestion));
router.patch("/:id/answers/:questionId/self-rate", asyncHandler(selfRateAnswer));
router.get("/", asyncHandler(listAttempts));
router.get("/:id", asyncHandler(getAttempt));

module.exports = router;
