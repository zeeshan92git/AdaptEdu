const User = require('../models/User');
const Topic = require('../models/Topic');
const Resource = require('../models/Resource');
const QuizAttempt = require('../models/QuizAttempt');
const Event = require('../models/Event');
const { FOCUS_SCORE_THRESHOLD, INACTIVITY_RECAP_DAYS } = require('../config/thresholds');

async function getOverview(req, res) {
  try {
    const [students, topics, resources, attempts, completes, ratings] = await Promise.all([
      User.find({ role: 'student' }).select('name email mode lastActiveAt').lean(),
      Topic.find().sort({ order: 1 }).lean(),
      Resource.find().lean(),
      QuizAttempt.find({ isTestMode: false }).sort({ createdAt: -1 }).lean(),
      Event.find({ type: 'resource_complete' }).lean(),
      Event.find({ type: 'resource_rating' }).lean(),
    ]);
    const now = Date.now();
    const dayMs = 86400000;

    const classProgress = students.map((s) => {
      const id = String(s._id);
      const mine = attempts.filter((a) => String(a.userId) === id);
      const latest = {};
      for (const a of mine) if (latest[a.topicId] === undefined) latest[a.topicId] = a.score;
      const scores = Object.values(latest);
      const done = new Set(completes.filter((e) => String(e.userId) === id).map((e) => String(e.resourceId)));
      const daysInactive = s.lastActiveAt ? Math.floor((now - new Date(s.lastActiveAt).getTime()) / dayMs) : null;
      const avg = scores.length ? Math.round(scores.reduce((x, y) => x + y, 0) / scores.length) : null;
      return {
        id, name: s.name, mode: s.mode, daysInactive,
        resourcesCompleted: done.size, totalResources: resources.length,
        quizzesTaken: mine.length, averageScore: avg,
        weakTopics: Object.entries(latest).filter(([, v]) => v < FOCUS_SCORE_THRESHOLD).map(([k]) => k),
      };
    });

    const struggling = classProgress.filter(
      (s) => s.weakTopics.length > 0 || (s.daysInactive !== null && s.daysInactive >= INACTIVITY_RECAP_DAYS)
    );

    const topicAverages = topics.map((t) => {
      const ta = attempts.filter((a) => a.topicId === t.topicId);
      return {
        topicId: t.topicId, title: t.title, attempts: ta.length,
        averageScore: ta.length ? Math.round(ta.reduce((x, a) => x + a.score, 0) / ta.length) : null,
      };
    });

    const rmap = {};
    for (const r of ratings) {
      const k = String(r.resourceId);
      rmap[k] = rmap[k] || { yes: 0, no: 0 };
      if (r.value?.helpful) rmap[k].yes += 1; else rmap[k].no += 1;
    }
    const topResources = resources
      .filter((r) => rmap[String(r._id)])
      .map((r) => ({ id: String(r._id), title: r.title, topicId: r.topicId, source: r.source, ...rmap[String(r._id)] }))
      .sort((a, b) => b.yes - a.yes || a.no - b.no)
      .slice(0, 8);

    return res.json({ classProgress, struggling, topicAverages, topResources });
  } catch {
    return res.status(500).json({ error: 'Failed to load teacher overview.' });
  }
}

module.exports = { getOverview };
