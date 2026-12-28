const test = require('node:test');
const assert = require('node:assert/strict');
const { isCorrectLongest, selectQuizQuestions, gradeQuiz } = require('../src/services/quizEngine');
const bank = require('../seed/questions.json');

const topics = bank.topics.map((t) => t.questions.map((q) => ({ ...q, _id: q.id })));
const ids = (questions) => questions.map((q) => q._id);

test('every topic gives a full quiz of distinct questions, within the longest-answer cap on a first attempt', () => {
  for (const questions of topics) {
    for (let run = 0; run < 50; run += 1) {
      const quiz = selectQuizQuestions({ questions });
      assert.equal(new Set(ids(quiz)).size, 10);
      assert.ok(quiz.filter(isCorrectLongest).length <= 4);
    }
  }
});

test('retakes serve every question in the topic before repeating any', () => {
  for (const questions of topics) {
    const lastSeenAt = new Map();
    for (let attempt = 1; attempt <= Math.floor(questions.length / 10); attempt += 1) {
      for (const id of ids(selectQuizQuestions({ questions, lastSeenAt }))) {
        assert.equal(lastSeenAt.has(id), false);
        lastSeenAt.set(id, new Date(attempt * 1000));
      }
    }
  }
});

test('once everything has been seen, the question seen longest ago comes back first', () => {
  const questions = ['a', 'b', 'c'].map((id) => ({ _id: id, options: ['x', 'yy', 'z', 'w'], correctIndex: 0, difficulty: 'medium' }));
  const lastSeenAt = new Map([['a', new Date(3000)], ['b', new Date(1000)], ['c', new Date(2000)]]);
  assert.deepEqual(ids(selectQuizQuestions({ questions, lastSeenAt, count: 1 })), ['b']);
});

test('a pool smaller than the quiz returns every question', () => {
  assert.equal(selectQuizQuestions({ questions: topics[0].slice(0, 3) }).length, 3);
});

test('skipped questions count as wrong', () => {
  const questions = topics[0].slice(0, 10);
  const graded = gradeQuiz({ questions, answers: [{ questionId: questions[0]._id, selectedIndex: questions[0].correctIndex }] });
  assert.equal(graded.score, 10);
  assert.equal(graded.answeredCount, 1);
  assert.equal(graded.results[1].selectedIndex, null);
});

test('invalid options, duplicates and questions that were not served earn nothing', () => {
  const [first, second, other] = topics[0];
  const graded = gradeQuiz({
    questions: [first, second],
    answers: [
      { questionId: first._id, selectedIndex: first.correctIndex },
      { questionId: first._id, selectedIndex: first.correctIndex },
      { questionId: second._id, selectedIndex: 99 },
      { questionId: other._id, selectedIndex: other.correctIndex },
      null,
    ],
  });
  assert.equal(graded.correctCount, 1);
  assert.equal(graded.total, 2);
});
