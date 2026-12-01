const mongoose = require('mongoose');

const resourceSchema = new mongoose.Schema(
  {
    topicId: { type: String, required: true, index: true },
    title: { type: String, required: true, trim: true },
    url: { type: String, required: true, trim: true },
    type: { type: String, enum: ['video', 'article', 'practice'], required: true },
    source: { type: String, required: true, trim: true },
    license: { type: String, required: true, trim: true },
    estimatedMinutes: { type: Number, default: 10 },
    difficulty: { type: String, enum: ['easy', 'medium', 'hard'], default: 'easy' },
    order: { type: Number, default: 1 },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Resource', resourceSchema);
