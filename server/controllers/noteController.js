const Note = require("../models/Note");

async function getNote(req, res) {
  const note = await Note.findOne({ user: req.user._id, question: req.params.questionId });
  res.json(note || null);
}

async function upsertNote(req, res) {
  const { text } = req.body;
  const note = await Note.findOneAndUpdate(
    { user: req.user._id, question: req.params.questionId },
    { text: text || "" },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );
  res.json(note);
}

async function deleteNote(req, res) {
  await Note.findOneAndDelete({ user: req.user._id, question: req.params.questionId });
  res.json({ message: "Note deleted" });
}

module.exports = { getNote, upsertNote, deleteNote };
