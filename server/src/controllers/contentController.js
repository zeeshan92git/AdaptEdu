const Topic = require('../models/Topic');
const Resource = require('../models/Resource');
const Question = require('../models/Question');
const QuizAttempt = require('../models/QuizAttempt');
const Event = require('../models/Event');
const LayoutState = require('../models/LayoutState');
const thresholds = require('../config/thresholds');
const { evaluateOnQuizSubmit } = require('../services/ruleEngine');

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

async function getQuiz(req, res) {
  try {
    const { topicId } = req.params;
    const isTestMode = req.query.testMode === 'true' && topicId === thresholds.TEST_MODE_TOPIC_ID;

    const topic = await Topic.findOne({ topicId }).lean();
    if (!topic) return res.status(404).json({ error: 'Topic not found.' });

    let questions = [];
    if (isTestMode) {
      const docs = await Question.find({
        questionCode: { $in: thresholds.TEST_MODE_QUESTION_CODES },
        status: 'approved',
      }).lean();
      const byCode = new Map(docs.map((q) => [q.questionCode, q]));
      questions = thresholds.TEST_MODE_QUESTION_CODES.map((c) => byCode.get(c)).filter(Boolean);
    } else {
      questions = await Question.find({ topicId, status: 'approved' })
        .sort({ questionCode: 1 })
        .limit(thresholds.QUIZ_QUESTION_COUNT)
        .lean();
    }

    if (questions.length === 0) {
      return res.status(404).json({ error: 'No approved questions available for this topic yet.' });
    }

    // Never send correctIndex before submission
    const safeQuestions = questions.map((q) => ({
      _id: q._id,
      questionCode: q.questionCode,
      text: q.text,
      options: q.options,
      difficulty: q.difficulty,
    }));

    return res.json({ topic, isTestMode, questions: safeQuestions });
  } catch {
    return res.status(500).json({ error: 'Failed to load quiz.' });
  }
}

async function submitQuiz(req, res) {
  try {
    const { topicId } = req.params;
    const { answers = [], durationSec = 0, isTestMode = false } = req.body || {};

    const topic = await Topic.findOne({ topicId }).lean();
    if (!topic) return res.status(404).json({ error: 'Topic not found.' });
    if (!Array.isArray(answers) || answers.length === 0) {
      return res.status(400).json({ error: 'Please answer at least one question before submitting.' });
    }

    const questionIds = answers.map((a) => a.questionId);
    const questionDocs = await Question.find({ _id: { $in: questionIds }, status: 'approved' }).lean();
    const byId = new Map(questionDocs.map((q) => [String(q._id), q]));

    let correctCount = 0;
    const gradedAnswers = [];
    const feedback = [];

    for (const ans of answers) {
      const q = byId.get(String(ans.questionId));
      if (!q) continue;
      const isCorrect = Number(ans.selectedIndex) === q.correctIndex;
      if (isCorrect) correctCount += 1;

      gradedAnswers.push({
        questionId: q._id,
        questionCode: q.questionCode,
        selectedIndex: Number(ans.selectedIndex),
        correctIndex: q.correctIndex,
        isCorrect,
      });

      feedback.push({
        questionId: q._id,
        questionCode: q.questionCode,
        text: q.text,
        options: q.options,
        selectedIndex: Number(ans.selectedIndex),
        correctIndex: q.correctIndex,
        isCorrect,
        explanation: q.explanation,
      });
    }

    const total = gradedAnswers.length || 1;
    const score = Math.round((correctCount / total) * 100);

    await QuizAttempt.create({
      userId: req.user._id,
      topicId,
      answers: gradedAnswers,
      score,
      durationSec,
      isTestMode: Boolean(isTestMode),
    });

    await Event.create({
      userId: req.user._id,
      type: 'quiz_submit',
      topicId,
      value: { score, correctCount, total, isTestMode: Boolean(isTestMode) },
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
