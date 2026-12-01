const mongoose = require('mongoose');
const { DEFAULT_WIDGET_ORDER } = require('../config/thresholds');

const snapshotSchema = new mongoose.Schema(
  {
    widgetOrder: [String],
    focusTopics: [
      {
        topicId: String,
        score: Number,
        reason: String,
      },
    ],
    collapsedTopicIds: [String],
    recap: {
      active: { type: Boolean, default: false },
      topicId: { type: String, default: null },
      resourceId: { type: String, default: null },
      resourceTitle: { type: String, default: null },
      daysAway: { type: Number, default: 0 },
    },
    banner: {
      active: { type: Boolean, default: false },
      message: { type: String, default: '' },
    },
  },
  { _id: false }
);

const layoutStateSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
    widgetOrder: { type: [String], default: () => [...DEFAULT_WIDGET_ORDER] },
    focusTopics: {
      type: [
        {
          topicId: String,
          score: Number,
          reason: String,
        },
      ],
      default: [],
    },
    collapsedTopicIds: { type: [String], default: [] },
    locked: { type: Boolean, default: false },
    autoPromoteWeak: { type: Boolean, default: true },
    recap: {
      active: { type: Boolean, default: false },
      topicId: { type: String, default: null },
      resourceId: { type: String, default: null },
      resourceTitle: { type: String, default: null },
      daysAway: { type: Number, default: 0 },
    },
    banner: {
      active: { type: Boolean, default: false },
      message: { type: String, default: '' },
    },
    history: { type: [snapshotSchema], default: [] },
  },
  { timestamps: true }
);

module.exports = mongoose.model('LayoutState', layoutStateSchema);
