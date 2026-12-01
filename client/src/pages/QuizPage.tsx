import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import type { QuizQuestion, QuizResult, Topic } from '../types';
import { ErrorState, Loading } from '../components/States';

const LETTERS = ['A', 'B', 'C', 'D'];

export default function QuizPage() {
  const { topicId = '' } = useParams();
  const [search] = useSearchParams();
  const { user } = useAuth();
  const testMode = search.get('testMode') === 'true';
  const storageKey = `adaptedu-quiz-${topicId}`;

  const [topic, setTopic] = useState<Topic | null>(null);
  const [questions, setQuestions] = useState<QuizQuestion[]>([]);
  const [isTestMode, setIsTestMode] = useState(false);
  const [answers, setAnswers] = useState<Record<string, number>>(() => {
    try { return JSON.parse(sessionStorage.getItem(storageKey) || '{}'); } catch { return {}; }
  });
  const [index, setIndex] = useState(0);
  const [loadError, setLoadError] = useState('');
  const [submitError, setSubmitError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<QuizResult | null>(null);
  const started = useRef(Date.now());
  const headingRef = useRef<HTMLHeadingElement>(null);

  const load = useCallback(() => {
    setLoadError('');
    api<{ topic: Topic; questions: QuizQuestion[]; isTestMode: boolean }>(`/quizzes/${topicId}${testMode ? '?testMode=true' : ''}`)
      .then((d) => { setTopic(d.topic); setQuestions(d.questions); setIsTestMode(d.isTestMode); started.current = Date.now(); })
      .catch((e) => setLoadError(e.message));
  }, [topicId, testMode]);
  useEffect(load, [load]);
  useEffect(() => { sessionStorage.setItem(storageKey, JSON.stringify(answers)); }, [answers, storageKey]);
  useEffect(() => { headingRef.current?.focus(); }, [result]);

  async function submit() {
    setSubmitError('');
    setSubmitting(true);
    try {
      const r = await api<QuizResult>(`/quizzes/${topicId}/submit`, {
        method: 'POST',
        body: {
          answers: Object.entries(answers).map(([questionId, selectedIndex]) => ({ questionId, selectedIndex })),
          durationSec: Math.round((Date.now() - started.current) / 1000),
          isTestMode,
        },
      });
      sessionStorage.removeItem(storageKey);
      setResult(r);
      window.scrollTo(0, 0);
    } catch {
      setSubmitError("We couldn't submit your quiz. Your answers are saved on this page. Check your connection and try again.");
    } finally {
      setSubmitting(false);
    }
  }

  if (loadError) return <><ErrorState message={loadError} onRetry={load} /><Link to="/quizzes">Back to quizzes</Link></>;
  if (!topic) return <Loading label="Loading quiz" />;

  if (result) {
    const adaptive = user?.mode === 'adaptive';
    const hint = result.score < 60 ? 'Below 60%: this topic may move to Focus topics.' : result.score >= 80 ? '80% or more: this topic is marked as completed.' : 'Between 60% and 79%: your layout stays the same.';
    return (
      <div className="stack" style={{ maxWidth: 760 }}>
        <div>
          <h1 ref={headingRef} tabIndex={-1}>Your result</h1>
          <p style={{ fontSize: '1.15rem', fontWeight: 600, marginTop: 6 }}>{result.correctCount} of {result.total} correct ({result.score}%)</p>
          {adaptive && <p className="subtle">{hint}</p>}
        </div>
        {result.layoutChanged && result.layoutReason && (
          <div className="alert alert-warning" role="status" style={{ margin: 0 }}>
            <div><div className="alert-title">Your dashboard changed</div><p>{result.layoutReason}</p></div>
          </div>
        )}
        {result.feedback.map((f, i) => (
          <article key={f.questionId} className={`card result-item ${f.isCorrect ? 'correct' : 'incorrect'}`}>
            <div className="row between" style={{ marginBottom: 6 }}>
              <strong>Question {i + 1}</strong>
              <span className={`badge ${f.isCorrect ? 'badge-success' : 'badge-danger'}`}>{f.isCorrect ? '✓ Correct' : '✗ Incorrect'}</span>
            </div>
            <p style={{ marginBottom: 8 }}>{f.text}</p>
            <p className="subtle">Your answer: {f.options[f.selectedIndex] ?? '—'} ({f.isCorrect ? 'correct' : 'incorrect'})</p>
            <p className="subtle">Correct answer: {f.options[f.correctIndex]}</p>
            <p style={{ marginTop: 6, fontSize: '0.9rem' }}><strong>Explanation:</strong> {f.explanation}</p>
          </article>
        ))}
        <div className="row">
          <Link className="btn btn-primary" to="/dashboard">Back to dashboard</Link>
          <Link className="btn btn-outline" to={`/topics/${topicId}`}>Review topic</Link>
        </div>
        <p className="subtle">AdaptEdu explains every change it makes to your dashboard.</p>
      </div>
    );
  }

  const q = questions[index];
  const answeredCount = Object.keys(answers).length;
  const last = index === questions.length - 1;

  return (
    <div className="stack" style={{ maxWidth: 760 }}>
      <nav className="breadcrumb" aria-label="Breadcrumb" style={{ margin: 0 }}>
        <Link to="/quizzes">Quizzes</Link> / <span aria-current="page">{topic.title}</span>
      </nav>
      <div>
        <h1 style={{ fontSize: '1.5rem' }}>Quiz: {topic.title}</h1>
        {isTestMode && <span className="badge badge-primary">Test mode</span>}
      </div>
      {submitError && (
        <div className="alert alert-error" role="alert" style={{ margin: 0 }}>
          <div><div className="alert-title">Submission failed</div><p>{submitError}</p></div>
          <button className="btn btn-outline btn-sm" onClick={submit} disabled={submitting}>Try again</button>
        </div>
      )}
      <div className="q-dots" aria-label="Jump to question">
        {questions.map((qq, i) => (
          <button key={qq._id} className={`q-dot${answers[qq._id] !== undefined ? ' answered' : ''}${i === index ? ' current' : ''}`}
            aria-label={`Question ${i + 1}${answers[qq._id] !== undefined ? ', answered' : ''}`} aria-current={i === index} onClick={() => setIndex(i)}>
            {i + 1}
          </button>
        ))}
      </div>
      <section className="card stack" aria-labelledby="q-text">
        <p className="subtle">Question {index + 1} of {questions.length}</p>
        <fieldset style={{ border: 0, padding: 0, margin: 0 }} className="stack">
          <legend id="q-text" style={{ fontSize: '1.1rem', fontWeight: 600, marginBottom: 12 }}>{q.text}</legend>
          {q.options.map((opt, i) => (
            <label key={i} className={`option${answers[q._id] === i ? ' selected' : ''}`}>
              <input type="radio" name={`q-${q._id}`} checked={answers[q._id] === i} onChange={() => setAnswers((a) => ({ ...a, [q._id]: i }))} />
              <span><strong>{LETTERS[i]}.</strong> {opt}</span>
            </label>
          ))}
        </fieldset>
        <div className="row between">
          <button className="btn btn-outline" disabled={index === 0} onClick={() => setIndex((i) => i - 1)}>Previous</button>
          {last ? (
            <button className="btn btn-primary" disabled={submitting || answeredCount === 0} onClick={submit}>
              {submitting ? 'Submitting…' : `Submit quiz (${answeredCount}/${questions.length} answered)`}
            </button>
          ) : (
            <button className="btn btn-primary" onClick={() => setIndex((i) => i + 1)}>Next</button>
          )}
        </div>
      </section>
      <p className="subtle">Answers are explained after you submit.</p>
    </div>
  );
}
