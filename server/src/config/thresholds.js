/**
 * Single configuration file for all AdaptEd rule-engine thresholds and quiz settings.
 * Keeping these in one place makes the adaptation rules easy to inspect and tune.
 */
module.exports = {
  FOCUS_SCORE_THRESHOLD: 60, // Quiz score (%) strictly below this promotes topic to Focus topics
  COMPLETE_SCORE_THRESHOLD: 80, // Quiz score (%) at or above this marks topic completed & collapsed
  INACTIVITY_RECAP_DAYS: 7, // Days without activity before showing Welcome back / Recap banner
  MAX_LAYOUT_HISTORY: 10, // Maximum number of layout snapshots kept for Undo
  QUIZ_QUESTION_COUNT: 10, // Number of approved MCQs served per topic in normal study mode
  TEST_MODE_TOPIC_ID: 't3',
  TEST_MODE_QUESTION_CODES: ['T3-014', 'T3-015', 'T3-017', 'T3-022', 'T3-023'],
  DEFAULT_WIDGET_ORDER: [
    'focusTopics',
    'continueLearning',
    'dueSoon',
    'progressOverview',
  ],
};
