const test = require('node:test');
const assert = require('node:assert/strict');
const { evaluateOnLogin, evaluateOnQuizSubmit, selectNextStep, pushHistory } = require('../src/services/ruleEngine');
const { DEFAULT_WIDGET_ORDER } = require('../src/config/thresholds');

test('evaluateOnQuizSubmit promotes topic to Focus topics when score < 60% in adaptive mode', () => {
  const initial = { widgetOrder: ['focusTopics', 'continueLearning'], focusTopics: [], collapsedTopicIds: [], locked: false, history: [] };
  const res = evaluateOnQuizSubmit({ mode: 'adaptive', layoutState: initial, topicId: 't3', topicTitle: 'Interaction styles', score: 40 });
  assert.equal(res.changed, true);
  assert.equal(res.layoutState.focusTopics.length, 1);
  assert.equal(res.layoutState.focusTopics[0].topicId, 't3');
  assert.equal(res.layoutState.banner.active, true);
  assert.match(res.reason, /below the 60% threshold/);
});

test('evaluateOnQuizSubmit collapses topic when score >= 80% in adaptive mode', () => {
  const initial = { focusTopics: [{ topicId: 't3', score: 40, reason: 'old' }], collapsedTopicIds: [], locked: false, history: [] };
  const res = evaluateOnQuizSubmit({ mode: 'adaptive', layoutState: initial, topicId: 't3', topicTitle: 'Interaction styles', score: 80 });
  assert.equal(res.changed, true);
  assert.deepEqual(res.layoutState.collapsedTopicIds, ['t3']);
  assert.equal(res.layoutState.focusTopics.length, 0);
});

test('static mode or locked layout never changes automatically', () => {
  const initial = { focusTopics: [], collapsedTopicIds: [], locked: false, history: [] };
  const staticRes = evaluateOnQuizSubmit({ mode: 'static', layoutState: initial, topicId: 't3', score: 20 });
  assert.equal(staticRes.changed, false);

  const lockedRes = evaluateOnQuizSubmit({ mode: 'adaptive', layoutState: { ...initial, locked: true }, topicId: 't3', score: 20 });
  assert.equal(lockedRes.changed, false);
});

test('evaluateOnLogin activates Recap banner after 7+ days of inactivity', () => {
  const now = new Date('2026-11-29T12:00:00Z');
  const nineDaysAgo = new Date('2026-11-20T12:00:00Z');
  const initial = { locked: false, history: [] };
  const res = evaluateOnLogin({
    mode: 'adaptive',
    layoutState: initial,
    lastActiveAt: nineDaysAgo,
    now,
    lastResource: { _id: 'r1', topicId: 't3', title: 'UI Copy' },
  });
  assert.equal(res.changed, true);
  assert.equal(res.layoutState.recap.active, true);
  assert.equal(res.layoutState.recap.daysAway, 9);
});

test('selectNextStep picks first incomplete topic with met prerequisites and easiest unfinished resource', () => {
  const topics = [
    { topicId: 't1', order: 1, prerequisites: [] },
    { topicId: 't2', order: 2, prerequisites: ['t1'] },
  ];
  const resources = [
    { _id: 'r1', topicId: 't2', difficulty: 'medium', order: 1 },
    { _id: 'r2', topicId: 't2', difficulty: 'easy', order: 2 },
  ];
  const next = selectNextStep({ topics, resources, completedTopicIds: new Set(['t1']) });
  assert.equal(next.topic.topicId, 't2');
  assert.equal(next.resource._id, 'r2');
});

test('pushHistory caps history at 10 snapshots', () => {
  let hist = [];
  for (let i = 0; i < 15; i += 1) {
    hist = pushHistory(hist, { id: i });
  }
  assert.equal(hist.length, 10);
  assert.equal(hist[0].id, 5);
});

test('Focus topics leads the dashboard only while there is a weak topic', () => {
  const submit = (layoutState, score) =>
    evaluateOnQuizSubmit({ mode: 'adaptive', layoutState, topicId: 't3', score }).layoutState;
  assert.equal(DEFAULT_WIDGET_ORDER[0], 'continueLearning');
  const weak = submit({ widgetOrder: DEFAULT_WIDGET_ORDER, focusTopics: [], collapsedTopicIds: [], history: [] }, 40);
  assert.equal(weak.widgetOrder[0], 'focusTopics');
  assert.deepEqual(weak.history[0].widgetOrder, DEFAULT_WIDGET_ORDER);
  assert.deepEqual(submit(weak, 90).widgetOrder, DEFAULT_WIDGET_ORDER);
});
