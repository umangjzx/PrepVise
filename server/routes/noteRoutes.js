const express = require("express");
const { getNote, upsertNote, deleteNote } = require("../controllers/noteController");
const { protect } = require("../middleware/auth");
const asyncHandler = require("../middleware/asyncHandler");

const router = express.Router();

router.use(protect);
router.get("/:questionId", asyncHandler(getNote));
router.put("/:questionId", asyncHandler(upsertNote));
router.delete("/:questionId", asyncHandler(deleteNote));

module.exports = router;
