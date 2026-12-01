const mongoose = require('mongoose');

const topicSchema = new mongoose.Schema(
  {
    topicId: { type: String, required: true, unique: true, trim: true },
    title: { type: String, required: true, trim: true },
    order: { type: Number, required: true },
    prerequisites: [{ type: String }],
    description: { type: String, default: '' },
    dueDate: { type: Date },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Topic', topicSchema);
