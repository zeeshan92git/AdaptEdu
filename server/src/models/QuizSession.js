const mongoose = require('mongoose');

/**
 * The exact questions served for a quiz in progress. Grading uses this list, so skipped
 * questions count as wrong and a page refresh shows the same quiz. Deleted on submission.
 */
const quizSessionSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    topicId: { type: String, required: true },
    isTestMode: { type: Boolean, default: false },
    questionIds: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Question' }],
  },
  { timestamps: true }
);

// One open quiz per student, topic and mode; abandoned quizzes expire after 7 days.
quizSessionSchema.index({ userId: 1, topicId: 1, isTestMode: 1 }, { unique: true });
quizSessionSchema.index({ createdAt: 1 }, { expireAfterSeconds: 7 * 24 * 60 * 60 });

module.exports = mongoose.model('QuizSession', quizSessionSchema);
