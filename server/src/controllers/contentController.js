const mongoose = require('mongoose');
const Topic = require('../models/Topic');
const Resource = require('../models/Resource');
const Question = require('../models/Question');
const QuizAttempt = require('../models/QuizAttempt');
const QuizSession = require('../models/QuizSession');
const Event = require('../models/Event');
const LayoutState = require('../models/LayoutState');
const thresholds = require('../config/thresholds');
const { evaluateOnQuizSubmit } = require('../services/ruleEngine');
const { selectQuizQuestions, gradeQuiz } = require('../services/quizEngine');

const DUPLICATE_KEY = 11000;
const QUIZ_CLOSED = 'This quiz was already submitted or has expired. Load a new quiz to continue.';

async function getTopics(req, res) {
  try {
    const topics = await Topic.find().sort({ order: 1 }).lean();
    return res.json({ topics });
  } catch {
    return res.status(500).json({ error: 'Failed to load topics.' });
  }
}

async function getTopicDetail(req, res) {
  try {
    const { topicId } = req.params;
    const topic = await Topic.findOne({ topicId }).lean();
    if (!topic) return res.status(404).json({ error: 'Topic not found.' });

    const [resources, completeEvents, ratingEvents] = await Promise.all([
      Resource.find({ topicId }).sort({ order: 1 }).lean(),
      Event.find({ userId: req.user._id, topicId, type: 'resource_complete' }).lean(),
      Event.find({ userId: req.user._id, topicId, type: 'resource_rating' }).sort({ createdAt: -1 }).lean(),
    ]);

    const completedSet = new Set(completeEvents.map((e) => String(e.resourceId)));
    const ratingMap = {};
    for (const r of ratingEvents) {
      const key = String(r.resourceId);
      if (ratingMap[key] === undefined) ratingMap[key] = r.value?.helpful;
    }

    const enrichedResources = resources.map((r) => ({
      ...r,
      completed: completedSet.has(String(r._id)),
      helpful: ratingMap[String(r._id)] ?? null,
    }));

    return res.json({ topic, resources: enrichedResources });
  } catch {
    return res.status(500).json({ error: 'Failed to load topic details.' });
  }
}

/** Chooses the questions for a new quiz: the fixed script in test mode, otherwise a fresh selection. */
async function chooseQuestions(userId, topicId, isTestMode) {
  if (isTestMode) {
    const docs = await Question.find({
      questionCode: { $in: thresholds.TEST_MODE_QUESTION_CODES },
      status: 'approved',
    }).lean();
    const byCode = new Map(docs.map((q) => [q.questionCode, q]));
    return thresholds.TEST_MODE_QUESTION_CODES.map((c) => byCode.get(c)).filter(Boolean);
  }

  const [questions, attempts] = await Promise.all([
    Question.find({ topicId, status: 'approved' }).lean(),
    QuizAttempt.find({ userId, topicId }).sort({ createdAt: 1 }).select('answers.questionId createdAt').lean(),
  ]);
  const lastSeenAt = new Map();
  for (const attempt of attempts) {
    for (const a of attempt.answers) lastSeenAt.set(String(a.questionId), attempt.createdAt);
  }
  return selectQuizQuestions({ questions, lastSeenAt });
}

/** Loads a session's approved questions in the order they were served. */
async function loadSessionQuestions(session) {
  const docs = await Question.find({ _id: { $in: session.questionIds }, status: 'approved' }).lean();
  const byId = new Map(docs.map((q) => [String(q._id), q]));
  return session.questionIds.map((id) => byId.get(String(id))).filter(Boolean);
}

/** Returns the student's open quiz, or starts one. Null when the topic has no approved questions. */
async function openQuizSession(key) {
  const existing = await QuizSession.findOne(key).lean();
  if (existing) {
    const questions = await loadSessionQuestions(existing);
    if (questions.length > 0) return { session: existing, questions };
    await QuizSession.deleteOne({ _id: existing._id });
  }

  const questions = await chooseQuestions(key.userId, key.topicId, key.isTestMode);
  if (questions.length === 0) return null;
  try {
    const session = await QuizSession.create({ ...key, questionIds: questions.map((q) => q._id) });
    return { session, questions };
  } catch (err) {
    if (err.code !== DUPLICATE_KEY) throw err;
    // A simultaneous request opened the quiz first: use that one.
    const session = await QuizSession.findOne(key).lean();
    if (!session) throw err;
    return { session, questions: await loadSessionQuestions(session) };
  }
}

async function getQuiz(req, res) {
  try {
    const { topicId } = req.params;
    const isTestMode = req.query.testMode === 'true' && topicId === thresholds.TEST_MODE_TOPIC_ID;

    const topic = await Topic.findOne({ topicId }).lean();
    if (!topic) return res.status(404).json({ error: 'Topic not found.' });

    const quiz = await openQuizSession({ userId: req.user._id, topicId, isTestMode });
    if (!quiz) {
      return res.status(404).json({ error: 'No approved questions available for this topic yet.' });
    }

    // Never send correctIndex before submission
    const safeQuestions = quiz.questions.map((q) => ({
      _id: q._id,
      questionCode: q.questionCode,
      text: q.text,
      options: q.options,
      difficulty: q.difficulty,
    }));

    return res.json({ sessionId: quiz.session._id, topic, isTestMode, questions: safeQuestions });
  } catch {
    return res.status(500).json({ error: 'Failed to load quiz.' });
  }
}

async function submitQuiz(req, res) {
  try {
    const { topicId } = req.params;
    const { sessionId, answers = [], durationSec = 0 } = req.body || {};

    const topic = await Topic.findOne({ topicId }).lean();
    if (!topic) return res.status(404).json({ error: 'Topic not found.' });
    if (typeof sessionId !== 'string' || !mongoose.isValidObjectId(sessionId)) {
      return res.status(400).json({ error: 'Quiz session is missing. Please reload the quiz.' });
    }

    const session = await QuizSession.findOne({ _id: sessionId, userId: req.user._id, topicId }).lean();
    if (!session) return res.status(409).json({ error: QUIZ_CLOSED });

    const questions = await loadSessionQuestions(session);
    const { results, correctCount, total, answeredCount, score } = gradeQuiz({
      questions,
      answers: Array.isArray(answers) ? answers : [],
    });
    if (answeredCount === 0) {
      return res.status(400).json({ error: 'Please answer at least one question before submitting.' });
    }

    const { isTestMode } = session;
    const gradedAnswers = results.map(({ question: q, selectedIndex, isCorrect }) => ({
      questionId: q._id,
      questionCode: q.questionCode,
      selectedIndex,
      correctIndex: q.correctIndex,
      isCorrect,
    }));
    const feedback = results.map(({ question: q }, i) => ({
      ...gradedAnswers[i],
      text: q.text,
      options: q.options,
      explanation: q.explanation,
    }));

    try {
      // Reusing the session id makes a double submission fail instead of counting twice.
      await QuizAttempt.create({
        _id: session._id,
        userId: req.user._id,
        topicId,
        answers: gradedAnswers,
        score,
        durationSec,
        isTestMode,
      });
    } catch (err) {
      if (err.code !== DUPLICATE_KEY) throw err;
      await QuizSession.deleteOne({ _id: session._id });
      return res.status(409).json({ error: QUIZ_CLOSED });
    }
    await QuizSession.deleteOne({ _id: session._id });

    await Event.create({
      userId: req.user._id,
      type: 'quiz_submit',
      topicId,
      value: { score, correctCount, total, answeredCount, isTestMode },
    });

    let layoutState = await LayoutState.findOne({ userId: req.user._id });
    if (!layoutState) layoutState = await LayoutState.create({ userId: req.user._id });

    const ruleResult = evaluateOnQuizSubmit({
      mode: req.user.mode,
      layoutState: layoutState.toObject(),
      topicId,
      topicTitle: topic.title,
      score,
    });

    if (ruleResult.changed) {
      Object.assign(layoutState, ruleResult.layoutState);
      await layoutState.save();
      await Event.create({
        userId: req.user._id,
        type: 'layout_change',
        topicId,
        value: { trigger: 'quiz_submit', score, reason: ruleResult.reason },
      });
    }

    return res.json({
      score,
      correctCount,
      total,
      feedback,
      layoutChanged: ruleResult.changed,
      layoutReason: ruleResult.reason,
    });
  } catch {
    return res.status(500).json({ error: 'Quiz submission failed. Please try again.' });
  }
}

module.exports = { getTopics, getTopicDetail, getQuiz, submitQuiz };
