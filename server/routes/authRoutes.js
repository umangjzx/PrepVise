const express = require("express");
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

router.post("/register", asyncHandler(register));
router.post("/login", asyncHandler(login));
router.get("/me", protect, asyncHandler(me));
router.put("/me", protect, asyncHandler(updateProfile));
router.put("/password", protect, asyncHandler(updatePassword));
router.put("/goals", protect, asyncHandler(updateGoals));

module.exports = router;
