/**
 * AdaptEdu rule engine: pure functions (no database access) so the adaptation
 * rules are easy to read, test and explain. Thresholds live in config/thresholds.js.
 */
const {
  FOCUS_SCORE_THRESHOLD,
  COMPLETE_SCORE_THRESHOLD,
  INACTIVITY_RECAP_DAYS,
  MAX_LAYOUT_HISTORY,
  DEFAULT_WIDGET_ORDER,
} = require('../config/thresholds');

const DAY_MS = 24 * 60 * 60 * 1000;
const DIFFICULTY_RANK = { easy: 0, medium: 1, hard: 2 };
const EMPTY_RECAP = { active: false, topicId: null, resourceId: null, resourceTitle: null, daysAway: 0 };
const EMPTY_BANNER = { active: false, message: '' };

function clone(v) {
  return v === undefined ? undefined : JSON.parse(JSON.stringify(v));
}

/** Copy of the parts of a layout that Undo restores. */
function createSnapshot(layoutState = {}) {
  return {
    widgetOrder: clone(layoutState.widgetOrder) || [...DEFAULT_WIDGET_ORDER],
    focusTopics: clone(layoutState.focusTopics) || [],
    collapsedTopicIds: clone(layoutState.collapsedTopicIds) || [],
    recap: clone(layoutState.recap) || { ...EMPTY_RECAP },
    banner: clone(layoutState.banner) || { ...EMPTY_BANNER },
  };
}

/** Appends a snapshot, keeping only the newest MAX_LAYOUT_HISTORY entries. */
function pushHistory(history = [], snapshot) {
  const next = [...(history || []), snapshot];
  return next.length > MAX_LAYOUT_HISTORY ? next.slice(next.length - MAX_LAYOUT_HISTORY) : next;
}

/** Focus topics leads the dashboard only while there is a weak topic; otherwise course order. */
function widgetOrderFor(focusTopics) {
  if (!focusTopics || focusTopics.length === 0) return [...DEFAULT_WIDGET_ORDER];
  return ['focusTopics', ...DEFAULT_WIDGET_ORDER.filter((w) => w !== 'focusTopics')];
}

function canAdapt(mode, layoutState) {
  return mode === 'adaptive' && !(layoutState && layoutState.locked);
}

function unchanged(layoutState) {
  return { changed: false, layoutState, reason: null };
}

/**
 * After a quiz: score < 60% moves the topic to Focus topics; score >= 80% marks it
 * completed (collapsed) and removes it from Focus topics. Static or locked layouts never change.
 */
function evaluateOnQuizSubmit({ mode, layoutState = {}, topicId, topicTitle, score }) {
  if (!canAdapt(mode, layoutState)) return unchanged(layoutState);

  const title = topicTitle || topicId;
  const focusTopics = clone(layoutState.focusTopics) || [];
  const collapsed = clone(layoutState.collapsedTopicIds) || [];
  let reason = null;
  let nextFocus = focusTopics;
  let nextCollapsed = collapsed;

  if (score < FOCUS_SCORE_THRESHOLD) {
    if (layoutState.autoPromoteWeak === false) return unchanged(layoutState);
    const why = `quiz score below ${FOCUS_SCORE_THRESHOLD}%`;
    nextFocus = [{ topicId, score, reason: why }, ...focusTopics.filter((f) => f.topicId !== topicId)];
    nextCollapsed = collapsed.filter((id) => id !== topicId);
    reason = `${title} moved to Focus topics. Why? Your last quiz score was ${score}%, below the ${FOCUS_SCORE_THRESHOLD}% threshold.`;
  } else if (score >= COMPLETE_SCORE_THRESHOLD) {
    const wasFocus = focusTopics.some((f) => f.topicId === topicId);
    const wasCollapsed = collapsed.includes(topicId);
    if (wasCollapsed && !wasFocus) return unchanged(layoutState);
    nextFocus = focusTopics.filter((f) => f.topicId !== topicId);
    nextCollapsed = wasCollapsed ? collapsed : [...collapsed, topicId];
    reason = `${title} is marked as completed. Why? Your last quiz score was ${score}%, at or above the ${COMPLETE_SCORE_THRESHOLD}% threshold.`;
  } else {
    return unchanged(layoutState);
  }

  const history = pushHistory(layoutState.history, createSnapshot(layoutState));
  return {
    changed: true,
    reason,
    layoutState: {
      ...layoutState,
      widgetOrder: widgetOrderFor(nextFocus),
      focusTopics: nextFocus,
      collapsedTopicIds: nextCollapsed,
      banner: { active: true, message: reason },
      history,
    },
  };
}

/** On login: 7+ days away shows a "Welcome back" recap pointing at the last opened resource. */
function evaluateOnLogin({ mode, layoutState = {}, lastActiveAt, now = new Date(), lastResource = null }) {
  if (!canAdapt(mode, layoutState) || !lastActiveAt) return unchanged(layoutState);

  const daysAway = Math.floor((new Date(now).getTime() - new Date(lastActiveAt).getTime()) / DAY_MS);
  if (daysAway < INACTIVITY_RECAP_DAYS) return unchanged(layoutState);

  const reason = `Welcome back after ${daysAway} days. A recap is shown first so you can continue where you stopped.`;
  return {
    changed: true,
    reason,
    layoutState: {
      ...layoutState,
      recap: {
        active: true,
        topicId: lastResource ? lastResource.topicId : null,
        resourceId: lastResource ? String(lastResource._id) : null,
        resourceTitle: lastResource ? lastResource.title : null,
        daysAway,
      },
      history: pushHistory(layoutState.history, createSnapshot(layoutState)),
    },
  };
}

/**
 * Next step: the first not-completed topic (course order) whose prerequisites are complete
 * (falls back to the first not-completed topic), and its easiest unfinished resource.
 */
function selectNextStep({ topics = [], resources = [], completedResourceIds = new Set(), completedTopicIds = new Set() }) {
  const ordered = [...topics].sort((a, b) => a.order - b.order);
  const remaining = ordered.filter((t) => !completedTopicIds.has(t.topicId));
  if (remaining.length === 0) return null;

  const topic =
    remaining.find((t) => (t.prerequisites || []).every((p) => completedTopicIds.has(p))) || remaining[0];

  const resource =
    resources
      .filter((r) => r.topicId === topic.topicId && !completedResourceIds.has(String(r._id)))
      .sort(
        (a, b) =>
          (DIFFICULTY_RANK[a.difficulty] ?? 1) - (DIFFICULTY_RANK[b.difficulty] ?? 1) || (a.order || 0) - (b.order || 0)
      )[0] || null;

  return { topic, resource };
}

module.exports = { widgetOrderFor, createSnapshot, pushHistory, evaluateOnQuizSubmit, evaluateOnLogin, selectNextStep };
