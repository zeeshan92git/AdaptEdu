const mongoose = require('mongoose');

const answerSchema = new mongoose.Schema(
  {
    questionId: { type: mongoose.Schema.Types.ObjectId, ref: 'Question', required: true },
    questionCode: { type: String, required: true },
    selectedIndex: { type: Number, default: null }, // null = not answered
    correctIndex: { type: Number, required: true },
    isCorrect: { type: Boolean, required: true },
  },
  { _id: false }
);

const quizAttemptSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    topicId: { type: String, required: true, index: true },
    answers: [answerSchema],
    score: { type: Number, required: true, min: 0, max: 100 },
    durationSec: { type: Number, default: 0 },
    isTestMode: { type: Boolean, default: false },
  },
  { timestamps: true }
);

module.exports = mongoose.model('QuizAttempt', quizAttemptSchema);
