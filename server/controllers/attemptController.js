const Question = require("../models/Question");
const Attempt = require("../models/Attempt");
const Deck = require("../models/Deck");
const { applyReviewResult } = require("../utils/reviewLeitner");
const { bumpStreak } = require("../utils/streak");
const { getSettings } = require("../utils/settings");
const { checkAndAward } = require("../utils/achievements");
const { gradeSubjectiveAnswer } = require("../utils/ai");

const AI_ERROR_MESSAGES = {
  AI_NOT_CONFIGURED: "AI grading isn't set up on this server yet. Please rate your answer manually.",
  AI_UNAUTHORIZED: "AI grading is misconfigured (invalid API key). Please rate your answer manually.",
  AI_REQUEST_FAILED: "Couldn't reach the AI grading service. Please try again or rate manually.",
  AI_PROVIDER_ERROR: "The AI grading service had an error. Please try again or rate manually.",
  AI_EMPTY_RESPONSE: "The AI grading service returned nothing. Please try again or rate manually.",
  AI_BAD_RESPONSE: "The AI grading service returned an unexpected response. Please try again or rate manually.",
};

const VALID_DIFFICULTIES = ["easy", "medium", "hard"];
const DIFFICULTY_ORDER = ["easy", "medium", "hard"];
const DEFAULT_PAGE_SIZE = 100;
const MAX_PAGE_SIZE = 200;

function sanitizeQuestion(q) {
  return {
    _id: q._id,
    domain: q.domain,
    type: q.type,
    difficulty: q.difficulty,
    companyTags: q.companyTags,
    title: q.title,
    options: q.options,
  };
}

async function startSession(req, res) {
  const { domain, difficulty, count, mode, companyTag, deckId } = req.body;

  if (deckId) {
    const deck = await Deck.findOne({ _id: deckId, user: req.user._id }).populate("questionIds");
    if (!deck) return res.status(404).json({ message: "Deck not found" });
    if (deck.questionIds.length === 0) {
      return res.status(400).json({ message: "This deck has no questions yet" });
    }

    const domainCounts = {};
    for (const q of deck.questionIds) domainCounts[q.domain] = (domainCounts[q.domain] || 0) + 1;
    const majorityDomain = Object.entries(domainCounts).sort((a, b) => b[1] - a[1])[0][0];

    const attempt = await Attempt.create({
      user: req.user._id,
      domain: majorityDomain,
      totalQuestions: deck.questionIds.length,
      answers: [],
      questionIds: deck.questionIds.map((q) => q._id),
    });

    return res.status(201).json({ attemptId: attempt._id, questions: deck.questionIds.map(sanitizeQuestion) });
  }

  if (!domain) return res.status(400).json({ message: "domain is required" });

  const settings = await getSettings();
  const size = Math.min(
    settings.maxSessionSize,
    Math.max(settings.minSessionSize, Number(count) || settings.defaultSessionSize)
  );

  if (mode === "adaptive") {
    const startDifficulty = difficulty && VALID_DIFFICULTIES.includes(difficulty) ? difficulty : "easy";
    const firstMatch = { domain, difficulty: startDifficulty };
    if (companyTag) firstMatch.companyTags = companyTag;

    const picked = await Question.aggregate([{ $match: firstMatch }, { $sample: { size: 1 } }]);
    if (picked.length === 0) {
      return res.status(404).json({ message: `No questions found for domain: ${domain}` });
    }
    const first = picked[0];

    const attempt = await Attempt.create({
      user: req.user._id,
      domain,
      totalQuestions: size,
      answers: [],
      mode: "adaptive",
      adaptiveState: {
        currentDifficulty: startDifficulty,
        correctStreak: 0,
        wrongStreak: 0,
        askedQuestionIds: [first._id],
      },
    });

    return res.status(201).json({
      attemptId: attempt._id,
      mode: "adaptive",
      totalQuestions: size,
      question: sanitizeQuestion(first),
    });
  }

  const match = { domain };
  if (difficulty && VALID_DIFFICULTIES.includes(difficulty)) match.difficulty = difficulty;
  if (companyTag) match.companyTags = companyTag;

  const questions = await Question.aggregate([{ $match: match }, { $sample: { size } }]);
  if (questions.length === 0) {
    return res.status(404).json({ message: `No questions found for domain: ${domain}` });
  }

  const attempt = await Attempt.create({
    user: req.user._id,
    domain,
    totalQuestions: questions.length,
    answers: [],
    questionIds: questions.map((q) => q._id),
  });

  res.status(201).json({ attemptId: attempt._id, questions: questions.map(sanitizeQuestion) });
}

async function submitSession(req, res) {
  const { answers } = req.body;
  if (!Array.isArray(answers)) {
    return res.status(400).json({ message: "answers must be an array" });
  }
  const attempt = await Attempt.findOne({ _id: req.params.id, user: req.user._id });
  if (!attempt) return res.status(404).json({ message: "Attempt not found" });
  if (attempt.completedAt) return res.status(400).json({ message: "Attempt already submitted" });

  // Only accept answers for questions actually issued at session start, and only
  // once each, so a client can't submit answers for questions it was never asked.
  const allowedIds = new Set((attempt.questionIds || []).map((id) => String(id)));
  const seen = new Set();
  const validAnswers = answers.filter((a) => {
    const id = a && a.question ? String(a.question) : null;
    if (!id || !allowedIds.has(id) || seen.has(id)) return false;
    seen.add(id);
    return true;
  });

  const questions = await Question.find({ _id: { $in: [...seen] } });
  const questionMap = new Map(questions.map((q) => [String(q._id), q]));

  let correctCount = 0;
  const gradedAnswers = validAnswers.map((a) => {
    const question = questionMap.get(String(a.question));
    let isCorrect;
    if (question && question.type === "mcq") {
      const selected = a.selectedOptionIndex;
      isCorrect = selected !== undefined && selected !== null && question.correctOptionIndex === selected;
      if (isCorrect) correctCount += 1;
    }
    return {
      question: a.question,
      selectedOptionIndex: a.selectedOptionIndex,
      subjectiveResponse: a.subjectiveResponse,
      isCorrect,
      selfRated: false,
    };
  });

  attempt.answers = gradedAnswers;
  attempt.score = Math.round((correctCount / attempt.totalQuestions) * 100);
  attempt.completedAt = new Date();
  await attempt.save();

  await Promise.all(gradedAnswers.map((a) => applyReviewResult(req.user._id, a.question, a.isCorrect)));

  await bumpStreak(req.user);

  const newAchievements = await checkAndAward(req.user._id);

  const modelAnswers = questions.reduce((acc, q) => {
    acc[q._id] = { correctOptionIndex: q.correctOptionIndex, modelAnswer: q.modelAnswer };
    return acc;
  }, {});

  res.json({ attempt, modelAnswers, newAchievements });
}

async function buildFinalResult(attempt, req) {
  const correctCount = attempt.answers.filter((a) => a.isCorrect).length;
  attempt.totalQuestions = attempt.answers.length;
  attempt.score = Math.round((correctCount / attempt.totalQuestions) * 100);
  attempt.completedAt = new Date();
  await attempt.save();

  await bumpStreak(req.user);

  const newAchievements = await checkAndAward(req.user._id);

  const questions = await Question.find({ _id: { $in: attempt.answers.map((a) => a.question) } });
  const modelAnswers = questions.reduce((acc, q) => {
    acc[q._id] = { correctOptionIndex: q.correctOptionIndex, modelAnswer: q.modelAnswer };
    return acc;
  }, {});
  return { modelAnswers, newAchievements };
}

async function nextAdaptiveQuestion(req, res) {
  const { answer } = req.body;
  const settings = await getSettings();
  const attempt = await Attempt.findOne({ _id: req.params.id, user: req.user._id });
  if (!attempt) return res.status(404).json({ message: "Attempt not found" });
  if (attempt.mode !== "adaptive") return res.status(400).json({ message: "Attempt is not in adaptive mode" });
  if (attempt.completedAt) return res.status(400).json({ message: "Attempt already submitted" });

  const askedIds = attempt.adaptiveState.askedQuestionIds;
  const lastQuestionId = askedIds[askedIds.length - 1];
  if (!lastQuestionId) return res.status(400).json({ message: "No active question to answer" });

  const question = await Question.findById(lastQuestionId);
  let isCorrect;
  if (question && question.type === "mcq") {
    const selected = answer?.selectedOptionIndex;
    isCorrect = selected !== undefined && selected !== null && question.correctOptionIndex === selected;
  }

  attempt.answers.push({
    question: lastQuestionId,
    selectedOptionIndex: answer?.selectedOptionIndex,
    subjectiveResponse: answer?.subjectiveResponse,
    isCorrect,
    selfRated: false,
  });

  if (isCorrect === true) {
    attempt.adaptiveState.correctStreak += 1;
    attempt.adaptiveState.wrongStreak = 0;
  } else if (isCorrect === false) {
    attempt.adaptiveState.wrongStreak += 1;
    attempt.adaptiveState.correctStreak = 0;
  }

  let tierIndex = DIFFICULTY_ORDER.indexOf(attempt.adaptiveState.currentDifficulty);
  if (attempt.adaptiveState.correctStreak >= settings.adaptiveUpStreak && tierIndex < DIFFICULTY_ORDER.length - 1) {
    tierIndex += 1;
    attempt.adaptiveState.correctStreak = 0;
  } else if (attempt.adaptiveState.wrongStreak >= settings.adaptiveDownStreak && tierIndex > 0) {
    tierIndex -= 1;
    attempt.adaptiveState.wrongStreak = 0;
  }
  attempt.adaptiveState.currentDifficulty = DIFFICULTY_ORDER[tierIndex];

  await applyReviewResult(req.user._id, lastQuestionId, isCorrect);

  const done = attempt.answers.length >= attempt.totalQuestions;
  if (done) {
    const { modelAnswers, newAchievements } = await buildFinalResult(attempt, req);
    return res.json({ done: true, attempt, modelAnswers, newAchievements, lastResult: { isCorrect } });
  }

  const nextMatch = {
    domain: attempt.domain,
    difficulty: attempt.adaptiveState.currentDifficulty,
    _id: { $nin: askedIds },
  };
  let nextPicked = await Question.aggregate([{ $match: nextMatch }, { $sample: { size: 1 } }]);
  if (nextPicked.length === 0) {
    nextPicked = await Question.aggregate([
      { $match: { domain: attempt.domain, _id: { $nin: askedIds } } },
      { $sample: { size: 1 } },
    ]);
  }

  if (nextPicked.length === 0) {
    const { modelAnswers, newAchievements } = await buildFinalResult(attempt, req);
    return res.json({
      done: true,
      attempt,
      modelAnswers,
      newAchievements,
      lastResult: { isCorrect },
      message: "Question pool exhausted; ending session early.",
    });
  }

  const nextQuestion = nextPicked[0];
  attempt.adaptiveState.askedQuestionIds.push(nextQuestion._id);
  await attempt.save();

  res.json({
    done: false,
    isCorrect,
    currentDifficulty: attempt.adaptiveState.currentDifficulty,
    nextQuestion: sanitizeQuestion(nextQuestion),
  });
}

function buildAttemptFilter(userId, query) {
  const { domain, scoreMin, scoreMax, dateFrom, dateTo } = query;
  const filter = { user: userId };
  if (domain) filter.domain = domain;
  if (scoreMin || scoreMax) {
    filter.score = {};
    if (scoreMin) filter.score.$gte = Number(scoreMin);
    if (scoreMax) filter.score.$lte = Number(scoreMax);
  }
  if (dateFrom || dateTo) {
    filter.completedAt = {};
    if (dateFrom) filter.completedAt.$gte = new Date(dateFrom);
    if (dateTo) filter.completedAt.$lte = new Date(dateTo);
  }
  return filter;
}

async function listAttempts(req, res) {
  const filter = buildAttemptFilter(req.user._id, req.query);
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(MAX_PAGE_SIZE, Math.max(1, Number(req.query.limit) || DEFAULT_PAGE_SIZE));
  const skip = (page - 1) * limit;

  const [items, total] = await Promise.all([
    Attempt.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
    Attempt.countDocuments(filter),
  ]);

  res.json({ items, total, page, limit, totalPages: Math.max(1, Math.ceil(total / limit)) });
}

async function getAttempt(req, res) {
  const attempt = await Attempt.findOne({ _id: req.params.id, user: req.user._id }).populate(
    "answers.question"
  );
  if (!attempt) return res.status(404).json({ message: "Attempt not found" });
  res.json(attempt);
}

async function selfRateAnswer(req, res) {
  const { isCorrect } = req.body;
  if (typeof isCorrect !== "boolean") {
    return res.status(400).json({ message: "isCorrect must be a boolean" });
  }

  const attempt = await Attempt.findOne({ _id: req.params.id, user: req.user._id });
  if (!attempt) return res.status(404).json({ message: "Attempt not found" });
  if (!attempt.completedAt) {
    return res.status(400).json({ message: "Attempt must be completed before self-rating answers" });
  }

  const answer = attempt.answers.find((a) => String(a.question) === req.params.questionId);
  if (!answer) return res.status(404).json({ message: "Answer not found on this attempt" });

  const question = await Question.findById(req.params.questionId).select("type");
  if (!question || question.type !== "subjective") {
    return res.status(400).json({ message: "Only subjective answers can be self-rated" });
  }

  answer.isCorrect = isCorrect;
  answer.selfRated = true;
  answer.gradedBy = "self";
  answer.feedback = undefined;

  const correctCount = attempt.answers.filter((a) => a.isCorrect).length;
  attempt.score = Math.round((correctCount / attempt.totalQuestions) * 100);
  await attempt.save();

  await applyReviewResult(req.user._id, req.params.questionId, isCorrect);
  const newAchievements = await checkAndAward(req.user._id);

  res.json({ attempt, newAchievements });
}

async function aiGradeAnswer(req, res) {
  const attempt = await Attempt.findOne({ _id: req.params.id, user: req.user._id });
  if (!attempt) return res.status(404).json({ message: "Attempt not found" });
  if (!attempt.completedAt) {
    return res.status(400).json({ message: "Attempt must be completed before grading answers" });
  }

  const answer = attempt.answers.find((a) => String(a.question) === req.params.questionId);
  if (!answer) return res.status(404).json({ message: "Answer not found on this attempt" });
  if (!answer.subjectiveResponse || !answer.subjectiveResponse.trim()) {
    return res.status(400).json({ message: "There's no answer text to grade" });
  }

  const question = await Question.findById(req.params.questionId).select("type title modelAnswer");
  if (!question || question.type !== "subjective") {
    return res.status(400).json({ message: "Only subjective answers can be AI graded" });
  }

  let result;
  try {
    result = await gradeSubjectiveAnswer({
      question: question.title,
      modelAnswer: question.modelAnswer,
      userAnswer: answer.subjectiveResponse,
    });
  } catch (err) {
    console.error("AI grading failed:", err);
    return res.status(502).json({ message: AI_ERROR_MESSAGES[err.code] || "AI grading failed. Please rate manually." });
  }

  answer.isCorrect = result.isCorrect;
  answer.selfRated = true;
  answer.gradedBy = "ai";
  answer.feedback = result.feedback;

  const correctCount = attempt.answers.filter((a) => a.isCorrect).length;
  attempt.score = Math.round((correctCount / attempt.totalQuestions) * 100);
  await attempt.save();

  await applyReviewResult(req.user._id, req.params.questionId, result.isCorrect);
  const newAchievements = await checkAndAward(req.user._id);

  res.json({ attempt, newAchievements });
}

module.exports = {
  startSession,
  submitSession,
  nextAdaptiveQuestion,
  listAttempts,
  getAttempt,
  selfRateAnswer,
  aiGradeAnswer,
};
