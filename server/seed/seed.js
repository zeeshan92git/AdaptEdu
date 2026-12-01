require('dotenv').config();
const fs = require('fs');
const path = require('path');
const bcrypt = require('bcryptjs');
const { connectDB } = require('../src/config/db');
const User = require('../src/models/User');
const Topic = require('../src/models/Topic');
const Resource = require('../src/models/Resource');
const Question = require('../src/models/Question');
const LayoutState = require('../src/models/LayoutState');
const Event = require('../src/models/Event');

async function seed() {
  await connectDB();
  console.log('Connected to MongoDB for seeding...');

  const topicsData = JSON.parse(fs.readFileSync(path.join(__dirname, 'topics.json'), 'utf8'));
  const resourcesData = JSON.parse(fs.readFileSync(path.join(__dirname, 'resources.json'), 'utf8'));
  const questionsData = JSON.parse(fs.readFileSync(path.join(__dirname, 'questions.json'), 'utf8'));

  const now = new Date();
  for (const t of topicsData.topics) {
    const dueDate = new Date(now.getTime() + (t.dueOffsetDays || t.order * 2) * 86400000);
    await Topic.findOneAndUpdate(
      { topicId: t.id },
      {
        topicId: t.id,
        title: t.title,
        order: t.order,
        prerequisites: t.prerequisites || [],
        description: t.description || '',
        dueDate,
      },
      { upsert: true, new: true }
    );
  }
  console.log(`Seeded ${topicsData.topics.length} topics.`);

  await Resource.deleteMany({});
  const seededResources = await Resource.insertMany(resourcesData.resources);
  console.log(`Seeded ${seededResources.length} resources.`);

  // Preserve already-approved questions in DB
  let qCount = 0;
  for (const topicBlock of questionsData.topics) {
    for (const q of topicBlock.questions) {
      const existing = await Question.findOne({ questionCode: q.id });
      if (existing && existing.status === 'approved') {
        continue;
      }
      await Question.findOneAndUpdate(
        { questionCode: q.id },
        {
          questionCode: q.id,
          topicId: topicBlock.topicId,
          text: q.text,
          options: q.options,
          correctIndex: q.correctIndex,
          difficulty: q.difficulty,
          explanation: q.explanation,
          lengthCue: Boolean(q.lengthCue),
          status: q.status || 'draft',
        },
        { upsert: true }
      );
      qCount += 1;
    }
  }
  console.log(`Processed ${qCount} questions (already-approved preserved).`);

  // Seed demo + evaluation accounts (password: "adapted123")
  const passwordHash = await bcrypt.hash('adapted123', 10);

  const accounts = [
    { name: 'Demo Teacher', email: 'teacher@adapted.edu', role: 'teacher', mode: 'adaptive' },
    { name: 'Adaptive Student', email: 'adaptive@adapted.edu', role: 'student', mode: 'adaptive' },
    { name: 'Static Student', email: 'static@adapted.edu', role: 'student', mode: 'static' },
  ];

  // P01 to P15 (odd adaptive, even static)
  for (let i = 1; i <= 15; i += 1) {
    const code = `P${String(i).padStart(2, '0')}`;
    accounts.push({
      name: code,
      email: `${code.toLowerCase()}@adapted.edu`,
      role: 'student',
      mode: i % 2 === 1 ? 'adaptive' : 'static',
    });
  }

  for (const acc of accounts) {
    const user = await User.findOneAndUpdate(
      { email: acc.email },
      { ...acc, passwordHash },
      { upsert: true, new: true }
    );
    await LayoutState.findOneAndUpdate({ userId: user._id }, { userId: user._id }, { upsert: true });
  }

  // Returning-after-a-break evaluation accounts (9 days inactive, Topic 3 resource opened)
  const nineDaysAgo = new Date(now.getTime() - 9 * 86400000);
  const t3Resource = seededResources.find((r) => r.topicId === 't3');

  for (const ret of [
    { name: 'RETURN-A', email: 'return-a@adapted.edu', mode: 'adaptive' },
    { name: 'RETURN-S', email: 'return-s@adapted.edu', mode: 'static' },
  ]) {
    const user = await User.findOneAndUpdate(
      { email: ret.email },
      { name: ret.name, email: ret.email, passwordHash, role: 'student', mode: ret.mode, lastActiveAt: nineDaysAgo },
      { upsert: true, new: true }
    );
    await LayoutState.findOneAndUpdate({ userId: user._id }, { userId: user._id }, { upsert: true });
    if (t3Resource) {
      await Event.deleteMany({ userId: user._id });
      await Event.create({
        userId: user._id,
        type: 'resource_open',
        topicId: 't3',
        resourceId: t3Resource._id,
        createdAt: nineDaysAgo,
      });
    }
  }

  console.log('Seeded demo, P01-P15, RETURN-A, and RETURN-S accounts (password: adapted123).');
  process.exit(0);
}

seed().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
