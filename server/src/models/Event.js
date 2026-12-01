const mongoose = require('mongoose');

const eventSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    type: {
      type: String,
      enum: [
        'resource_open',
        'resource_complete',
        'resource_rating',
        'quiz_submit',
        'topic_revisit',
        'widget_click',
        'layout_change',
        'video_play',
        'video_pause',
      ],
      required: true,
    },
    topicId: { type: String, default: null },
    resourceId: { type: mongoose.Schema.Types.ObjectId, ref: 'Resource', default: null },
    value: { type: mongoose.Schema.Types.Mixed, default: null },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Event', eventSchema);
