const mongoose = require('mongoose');

const questionSchema = new mongoose.Schema(
  {
    questionCode: { type: String, required: true, unique: true, trim: true },
    topicId: { type: String, required: true, index: true },
    text: { type: String, required: true },
    options: {
      type: [String],
      validate: [(arr) => arr.length === 4, 'Each question must have 4 options'],
    },
    correctIndex: { type: Number, required: true, min: 0, max: 3 },
    difficulty: { type: String, enum: ['easy', 'medium', 'hard'], default: 'medium' },
    explanation: { type: String, required: true },
    sourceChapter: { type: String, default: '' },
    lengthCue: { type: Boolean, default: false },
    status: { type: String, enum: ['draft', 'approved', 'rejected'], default: 'draft' },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Question', questionSchema);
