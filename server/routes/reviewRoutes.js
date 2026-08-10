const express = require("express");
const { listDue, gradeReview } = require("../controllers/reviewController");
const { protect } = require("../middleware/auth");
const asyncHandler = require("../middleware/asyncHandler");

const router = express.Router();

router.use(protect);
router.get("/due", asyncHandler(listDue));
router.post("/:questionId/grade", asyncHandler(gradeReview));

module.exports = router;
