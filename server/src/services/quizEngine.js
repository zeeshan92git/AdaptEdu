/**
 * Quiz engine: pure functions (no database access) that choose questions and grade answers.
 */
const { QUIZ_QUESTION_COUNT, QUIZ_DIFFICULTY_MIX, QUIZ_MAX_LONGEST_CORRECT } = require('../config/thresholds');

const DIFFICULTY_RANK = { easy: 0, medium: 1, hard: 2 };

/** True when the correct option is the longest (or tied), so its length gives it away. */
function isCorrectLongest(q) {
  return q.options[q.correctIndex].length === Math.max(...q.options.map((o) => o.length));
}

function shuffle(items, random) {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/**
 * Fills the quiz one question at a time with the best remaining candidate. In priority order:
 * not seen before, within the longest-answer cap, within the difficulty mix, seen longest ago.
 * These are preferences, not filters, so a small pool still produces a full quiz.
 * lastSeenAt maps a question id to when this student last had it.
 */
function selectQuizQuestions({
  questions,
  lastSeenAt = new Map(),
  count = QUIZ_QUESTION_COUNT,
  mix = QUIZ_DIFFICULTY_MIX,
  maxLongestCorrect = QUIZ_MAX_LONGEST_CORRECT,
  random = Math.random,
}) {
  const pool = shuffle(questions, random).map((q) => ({
    q,
    seenAt: lastSeenAt.has(String(q._id)) ? new Date(lastSeenAt.get(String(q._id))).getTime() : 0,
    longest: isCorrectLongest(q),
  }));
  const picked = [];
  const perDifficulty = { easy: 0, medium: 0, hard: 0 };
  let longestCount = 0;

  while (picked.length < count && pool.length > 0) {
    const cost = (c) =>
      (c.seenAt > 0 ? 4 : 0) +
      (c.longest && longestCount >= maxLongestCorrect ? 2 : 0) +
      (perDifficulty[c.q.difficulty] >= (mix[c.q.difficulty] ?? 0) ? 1 : 0);

    let best = 0;
    for (let i = 1; i < pool.length; i += 1) {
      const diff = cost(pool[i]) - cost(pool[best]);
      if (diff < 0 || (diff === 0 && pool[i].seenAt < pool[best].seenAt)) best = i;
    }
    const [chosen] = pool.splice(best, 1);
    picked.push(chosen.q);
    perDifficulty[chosen.q.difficulty] += 1;
    if (chosen.longest) longestCount += 1;
  }

  return picked.sort((a, b) => DIFFICULTY_RANK[a.difficulty] - DIFFICULTY_RANK[b.difficulty]);
}

/**
 * Grades every served question. A missing or invalid answer is recorded as null and is wrong.
 * Answers to questions that were not served are ignored.
 */
function gradeQuiz({ questions, answers = [] }) {
  const selectedById = new Map(answers.map((a) => [String(a?.questionId), a?.selectedIndex]));
  const results = questions.map((question) => {
    const raw = selectedById.get(String(question._id));
    const selectedIndex = Number.isInteger(raw) && raw >= 0 && raw < question.options.length ? raw : null;
    return { question, selectedIndex, isCorrect: selectedIndex === question.correctIndex };
  });
  const correctCount = results.filter((r) => r.isCorrect).length;
  const total = results.length;
  return {
    results,
    correctCount,
    total,
    answeredCount: results.filter((r) => r.selectedIndex !== null).length,
    score: total === 0 ? 0 : Math.round((correctCount / total) * 100),
  };
}

module.exports = { isCorrectLongest, selectQuizQuestions, gradeQuiz };
