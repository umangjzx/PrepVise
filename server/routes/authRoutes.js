const express = require("express");
const rateLimit = require("express-rate-limit");
const {
  register,
  login,
  me,
  updateProfile,
  updatePassword,
  updateGoals,
} = require("../controllers/authController");
const { protect } = require("../middleware/auth");
const asyncHandler = require("../middleware/asyncHandler");

const router = express.Router();

// Brute-force / credential-stuffing guard on the unauthenticated auth endpoints.
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: "Too many attempts. Please try again in a few minutes." },
});

router.post("/register", authLimiter, asyncHandler(register));
router.post("/login", authLimiter, asyncHandler(login));
router.get("/me", protect, asyncHandler(me));
router.put("/me", protect, asyncHandler(updateProfile));
router.put("/password", protect, asyncHandler(updatePassword));
router.put("/goals", protect, asyncHandler(updateGoals));

module.exports = router;
