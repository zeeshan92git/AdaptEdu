// Set the status of questions in questions.json after you have reviewed them.
// Usage:
//   node server/seed/approve.js T1                 approve every question in topic t1
//   node server/seed/approve.js all                approve every question
//   node server/seed/approve.js T3-001,T3-002      approve specific questions
//   node server/seed/approve.js T1 draft           set a topic back to draft
// Only run this after a person has checked the answer keys.
const fs = require('fs');
const path = require('path');

const file = path.join(__dirname, 'questions.json');
const target = (process.argv[2] || '').trim();
const status = process.argv[3] === 'draft' ? 'draft' : 'approved';

if (!target) {
  console.log('Usage: node server/seed/approve.js <T1..T8 | all | QUESTION_IDS> [approved|draft]');
  process.exit(1);
}

const data = JSON.parse(fs.readFileSync(file, 'utf8'));
const isAll = target.toLowerCase() === 'all';
const isIds = target.includes('-');
const ids = isIds ? new Set(target.split(',').map((s) => s.trim().toUpperCase())) : null;
const topicId = !isAll && !isIds ? target.toLowerCase() : null;

let changed = 0;
for (const topic of data.topics) {
  for (const q of topic.questions) {
    const match = isAll || (isIds && ids.has(q.id)) || (topicId && topic.topicId === topicId);
    if (match && q.status !== status) {
      q.status = status;
      changed += 1;
    }
  }
}

fs.writeFileSync(file, JSON.stringify(data, null, 1));
const total = data.topics.reduce((n, t) => n + t.questions.length, 0);
const approved = data.topics.reduce((n, t) => n + t.questions.filter((q) => q.status === 'approved').length, 0);
console.log(`Updated ${changed} question(s) to "${status}". Approved now: ${approved} of ${total}.`);
