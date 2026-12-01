const Event = require('../models/Event');
const QuizAttempt = require('../models/QuizAttempt');

async function logEvent(req, res) {
  try {
    const { type, topicId = null, resourceId = null, value = null } = req.body || {};
    if (!type) return res.status(400).json({ error: 'Event type is required.' });

    const event = await Event.create({
      userId: req.user._id,
      type,
      topicId,
      resourceId: resourceId || null,
      value,
    });

    return res.status(201).json({ eventId: event._id });
  } catch {
    return res.status(400).json({ error: 'Invalid event payload.' });
  }
}

function escapeCsv(val) {
  const str = val === null || val === undefined ? '' : String(val);
  if (str.includes(',') || str.includes('"') || str.includes('\n')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

async function exportEventsCsv(req, res) {
  try {
    const events = await Event.find().sort({ createdAt: 1 }).lean();
    const header = 'userId,type,topicId,resourceId,value,createdAt\n';
    const rows = events
      .map((e) =>
        [
          e.userId,
          e.type,
          e.topicId || '',
          e.resourceId || '',
          e.value ? JSON.stringify(e.value) : '',
          e.createdAt?.toISOString() || '',
        ]
          .map(escapeCsv)
          .join(',')
      )
      .join('\n');

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename="adapted-events.csv"');
    return res.send(header + rows);
  } catch {
    return res.status(500).json({ error: 'Failed to export events.' });
  }
}

async function exportQuizzesCsv(req, res) {
  try {
    const attempts = await QuizAttempt.find().sort({ createdAt: 1 }).lean();
    const header = 'userId,topicId,score,durationSec,isTestMode,createdAt\n';
    const rows = attempts
      .map((a) =>
        [a.userId, a.topicId, a.score, a.durationSec, a.isTestMode, a.createdAt?.toISOString() || '']
          .map(escapeCsv)
          .join(',')
      )
      .join('\n');

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename="adapted-quizzes.csv"');
    return res.send(header + rows);
  } catch {
    return res.status(500).json({ error: 'Failed to export quiz attempts.' });
  }
}

module.exports = { logEvent, exportEventsCsv, exportQuizzesCsv };
