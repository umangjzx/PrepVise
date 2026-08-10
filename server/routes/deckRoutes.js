const express = require("express");
const {
  listDecks,
  createDeck,
  getDeck,
  addQuestion,
  removeQuestion,
  deleteDeck,
} = require("../controllers/deckController");
const { protect } = require("../middleware/auth");
const asyncHandler = require("../middleware/asyncHandler");

const router = express.Router();

router.use(protect);
router.get("/", asyncHandler(listDecks));
router.post("/", asyncHandler(createDeck));
router.get("/:id", asyncHandler(getDeck));
router.post("/:id/questions", asyncHandler(addQuestion));
router.delete("/:id/questions/:questionId", asyncHandler(removeQuestion));
router.delete("/:id", asyncHandler(deleteDeck));

module.exports = router;
