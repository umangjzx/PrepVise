const Deck = require("../models/Deck");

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
  res.json(deck);
}

async function addQuestion(req, res) {
  const { questionId } = req.body;
  const deck = await Deck.findOne({ _id: req.params.id, user: req.user._id });
  if (!deck) return res.status(404).json({ message: "Deck not found" });
  if (!deck.questionIds.some((id) => String(id) === questionId)) {
    deck.questionIds.push(questionId);
    await deck.save();
  }
  res.json(deck);
}

async function removeQuestion(req, res) {
  const deck = await Deck.findOne({ _id: req.params.id, user: req.user._id });
  if (!deck) return res.status(404).json({ message: "Deck not found" });
  deck.questionIds = deck.questionIds.filter((id) => String(id) !== req.params.questionId);
  await deck.save();
  res.json(deck);
}

async function deleteDeck(req, res) {
  const deck = await Deck.findOneAndDelete({ _id: req.params.id, user: req.user._id });
  if (!deck) return res.status(404).json({ message: "Deck not found" });
  res.json({ message: "Deck deleted" });
}

module.exports = { listDecks, createDeck, getDeck, addQuestion, removeQuestion, deleteDeck };
