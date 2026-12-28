const Topic = require('../models/Topic');
const Resource = require('../models/Resource');
const Event = require('../models/Event');
const QuizAttempt = require('../models/QuizAttempt');
const LayoutState = require('../models/LayoutState');
const { DEFAULT_WIDGET_ORDER } = require('../config/thresholds');
const { createSnapshot, pushHistory, selectNextStep, widgetOrderFor } = require('../services/ruleEngine');

async function getDashboard(req, res) {
  try {
    const userId = req.user._id;
    const [topics, resources, completeEvents, attempts, layoutDoc] = await Promise.all([
      Topic.find().sort({ order: 1 }).lean(),
      Resource.find().sort({ order: 1 }).lean(),
      Event.find({ userId, type: 'resource_complete' }).lean(),
      QuizAttempt.find({ userId }).sort({ createdAt: -1 }).lean(),
      LayoutState.findOne({ userId }),
    ]);

    const layoutState = layoutDoc || (await LayoutState.create({ userId }));
    const completedResourceIds = new Set(completeEvents.map((e) => String(e.resourceId)));

    // A topic is considered completed if it's in collapsedTopicIds or has a quiz attempt >= 80%
    const completedTopicIds = new Set(layoutState.collapsedTopicIds || []);

    // Add any topic where the student scored 80% or higher in either mode of adaptive or static
    for (const a of attempts) {
      if (a.score >= 80) {
        completedTopicIds.add(a.topicId);
      }
    }
    const latestScores = {};
    for (const a of attempts) {
      if (latestScores[a.topicId] === undefined) {
        latestScores[a.topicId] = a.score;
      }
    }

    const progressOverview = topics.map((t) => {
      const topicResources = resources.filter((r) => r.topicId === t.topicId);
      const doneCount = topicResources.filter((r) => completedResourceIds.has(String(r._id))).length;
      const percent = topicResources.length > 0 ? Math.round((doneCount / topicResources.length) * 100) : 0;
      return {
        topicId: t.topicId,
        title: t.title,
        order: t.order,
        completedResources: doneCount,
        totalResources: topicResources.length,
        percent,
        latestScore: latestScores[t.topicId] ?? null,
        isCompleted: completedTopicIds.has(t.topicId),
      };
    });

    const continueLearning = selectNextStep({
      topics,
      resources,
      completedResourceIds,
      completedTopicIds,
    });

    const dueSoon = topics
      .filter((t) => t.dueDate && !completedTopicIds.has(t.topicId))
      .sort((a, b) => new Date(a.dueDate) - new Date(b.dueDate))
      .slice(0, 3)
      .map((t) => ({ topicId: t.topicId, title: t.title, dueDate: t.dueDate }));

    return res.json({
      mode: req.user.mode,
      layout: {
        widgetOrder: req.user.mode === 'static' ? DEFAULT_WIDGET_ORDER : widgetOrderFor(layoutState.focusTopics),
        focusTopics: req.user.mode === 'static' ? [] : layoutState.focusTopics,
        collapsedTopicIds: req.user.mode === 'static' ? [] : layoutState.collapsedTopicIds,
        locked: layoutState.locked,
        autoPromoteWeak: layoutState.autoPromoteWeak,
        recap: req.user.mode === 'static' ? { active: false } : layoutState.recap,
        banner: req.user.mode === 'static' ? { active: false, message: '' } : layoutState.banner,
        canUndo: (layoutState.history || []).length > 0,
      },
      continueLearning,
      dueSoon,
      progressOverview,
    });
  } catch {
    return res.status(500).json({ error: 'Failed to load dashboard.' });
  }
}

async function toggleLock(req, res) {
  try {
    const layoutState = await LayoutState.findOne({ userId: req.user._id });
    if (!layoutState) return res.status(404).json({ error: 'Layout state not found.' });

    layoutState.locked = !layoutState.locked;
    await layoutState.save();

    await Event.create({
      userId: req.user._id,
      type: 'layout_change',
      value: { action: layoutState.locked ? 'lock' : 'unlock' },
    });

    return res.json({ locked: layoutState.locked });
  } catch {
    return res.status(500).json({ error: 'Could not update lock state.' });
  }
}

async function undoLayout(req, res) {
  try {
    const layoutState = await LayoutState.findOne({ userId: req.user._id });
    if (!layoutState || layoutState.history.length === 0) {
      return res.status(400).json({ error: 'Nothing to undo.' });
    }

    const previous = layoutState.history.pop();
    layoutState.widgetOrder = previous.widgetOrder;
    layoutState.focusTopics = previous.focusTopics;
    layoutState.collapsedTopicIds = previous.collapsedTopicIds;
    layoutState.recap = previous.recap;
    layoutState.banner = { active: false, message: '' };
    await layoutState.save();

    await Event.create({
      userId: req.user._id,
      type: 'layout_change',
      value: { action: 'undo' },
    });

    return res.json({ message: 'Previous layout restored.' });
  } catch {
    return res.status(500).json({ error: 'Could not undo layout change.' });
  }
}

async function resetLayout(req, res) {
  try {
    const layoutState = await LayoutState.findOne({ userId: req.user._id });
    if (!layoutState) return res.status(404).json({ error: 'Layout state not found.' });

    const snapshot = createSnapshot(layoutState.toObject());
    layoutState.history = pushHistory(layoutState.history, snapshot);
    layoutState.widgetOrder = [...DEFAULT_WIDGET_ORDER];
    layoutState.focusTopics = [];
    layoutState.collapsedTopicIds = [];
    layoutState.recap = { active: false, topicId: null, resourceId: null, resourceTitle: null, daysAway: 0 };
    layoutState.banner = { active: false, message: '' };
    await layoutState.save();

    await Event.create({
      userId: req.user._id,
      type: 'layout_change',
      value: { action: 'reset' },
    });

    return res.json({ message: 'Layout reset to default course order.' });
  } catch {
    return res.status(500).json({ error: 'Could not reset layout.' });
  }
}

async function dismissBanner(req, res) {
  await LayoutState.updateOne({ userId: req.user._id }, { $set: { 'banner.active': false } });
  return res.json({ ok: true });
}

async function dismissRecap(req, res) {
  await LayoutState.updateOne({ userId: req.user._id }, { $set: { 'recap.active': false } });
  return res.json({ ok: true });
}

async function updatePreferences(req, res) {
  const { autoPromoteWeak } = req.body || {};
  if (typeof autoPromoteWeak !== 'boolean') {
    return res.status(400).json({ error: 'autoPromoteWeak must be a boolean.' });
  }
  await LayoutState.updateOne({ userId: req.user._id }, { $set: { autoPromoteWeak } });
  return res.json({ autoPromoteWeak });
}

module.exports = {
  getDashboard,
  toggleLock,
  undoLayout,
  resetLayout,
  dismissBanner,
  dismissRecap,
  updatePreferences,
};
