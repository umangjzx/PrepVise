const Deck = require("../models/Deck");
const Question = require("../models/Question");

async function listDecks(req, res) {
  const decks = await Deck.find({ user: req.user._id }).sort({ createdAt: -1 });
  res.json(
    decks.map((d) => ({
      _id: d._id,
      name: d.name,
      questionCount: d.questionIds.length,
      createdAt: d.createdAt,
    }))
  );
}

async function createDeck(req, res) {
  const { name } = req.body;
  if (!name || !name.trim()) return res.status(400).json({ message: "name is required" });
  const deck = await Deck.create({ user: req.user._id, name: name.trim(), questionIds: [] });
  res.status(201).json(deck);
}

async function getDeck(req, res) {
  const deck = await Deck.findOne({ _id: req.params.id, user: req.user._id }).populate("questionIds");
  if (!deck) return res.status(404).json({ message: "Deck not found" });
  // Questions can be deleted (e.g. by an admin) after being added to a deck;
  // populate() leaves a null entry in that slot, so drop those before responding.
  if (deck.questionIds.some((q) => !q)) {
    deck.questionIds = deck.questionIds.filter(Boolean);
  }
  res.json(deck);
}

async function addQuestion(req, res) {
  const { questionId } = req.body;
  if (!questionId) return res.status(400).json({ message: "questionId is required" });
  const exists = await Question.exists({ _id: questionId });
  if (!exists) return res.status(404).json({ message: "Question not found" });

  // $addToSet on a targeted findOneAndUpdate is atomic, unlike fetch-mutate-save,
  // so two concurrent adds to the same deck can't clobber each other.
  const deck = await Deck.findOneAndUpdate(
    { _id: req.params.id, user: req.user._id },
    { $addToSet: { questionIds: questionId } },
    { new: true }
  );
  if (!deck) return res.status(404).json({ message: "Deck not found" });
  res.json(deck);
}

async function removeQuestion(req, res) {
  const deck = await Deck.findOneAndUpdate(
    { _id: req.params.id, user: req.user._id },
    { $pull: { questionIds: req.params.questionId } },
    { new: true }
  );
  if (!deck) return res.status(404).json({ message: "Deck not found" });
  res.json(deck);
}

async function deleteDeck(req, res) {
  const deck = await Deck.findOneAndDelete({ _id: req.params.id, user: req.user._id });
  if (!deck) return res.status(404).json({ message: "Deck not found" });
  res.json({ message: "Deck deleted" });
}

module.exports = { listDecks, createDeck, getDeck, addQuestion, removeQuestion, deleteDeck };
