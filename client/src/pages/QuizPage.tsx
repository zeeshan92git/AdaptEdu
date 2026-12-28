import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { api, ApiError } from '../api/client';
import { useAuth } from '../context/AuthContext';
import type { QuizQuestion, QuizResult, Topic } from '../types';
import { ErrorState, Loading } from '../components/States';
import Icon from '../components/Icon';
import ScoreRing from '../components/ScoreRing';

const LETTERS = ['A', 'B', 'C', 'D'];

const storageKey = (sessionId: string) => `adaptedu-quiz-${sessionId}`;

function readSavedAnswers(sessionId: string): Record<string, number> {
  try { return JSON.parse(sessionStorage.getItem(storageKey(sessionId)) || '{}'); } catch { return {}; }
}

export default function QuizPage() {
  const { topicId = '' } = useParams();
  const [search] = useSearchParams();
  const { user } = useAuth();
  const testMode = search.get('testMode') === 'true';

  const [topic, setTopic] = useState<Topic | null>(null);
  const [sessionId, setSessionId] = useState('');
  const [questions, setQuestions] = useState<QuizQuestion[]>([]);
  const [isTestMode, setIsTestMode] = useState(false);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [index, setIndex] = useState(0);
  const [loadError, setLoadError] = useState('');
  const [submitError, setSubmitError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<QuizResult | null>(null);
  const started = useRef(Date.now());
  const headingRef = useRef<HTMLHeadingElement>(null);

  const load = useCallback(() => {
    setLoadError('');
    api<{ sessionId: string; topic: Topic; questions: QuizQuestion[]; isTestMode: boolean }>(`/quizzes/${topicId}${testMode ? '?testMode=true' : ''}`)
      .then((d) => {
        setTopic(d.topic);
        setQuestions(d.questions);
        setIsTestMode(d.isTestMode);
        setSessionId(d.sessionId);
        setAnswers(readSavedAnswers(d.sessionId));
        setIndex(0);
        started.current = Date.now();
      })
      .catch((e) => setLoadError(e.message));
  }, [topicId, testMode]);
  useEffect(load, [load]);
  useEffect(() => { headingRef.current?.focus(); }, [result]);

  function choose(questionId: string, option: number) {
    const next = { ...answers, [questionId]: option };
    setAnswers(next);
    sessionStorage.setItem(storageKey(sessionId), JSON.stringify(next));
  }

  async function submit() {
    setSubmitError('');
    setSubmitting(true);
    try {
      const r = await api<QuizResult>(`/quizzes/${topicId}/submit`, {
        method: 'POST',
        body: {
          sessionId,
          answers: Object.entries(answers).map(([questionId, selectedIndex]) => ({ questionId, selectedIndex })),
          durationSec: Math.round((Date.now() - started.current) / 1000),
        },
      });
      sessionStorage.removeItem(storageKey(sessionId));
      setResult(r);
      window.scrollTo(0, 0);
    } catch (e) {
      // 409: this quiz is closed, so retrying cannot work. Offer a new quiz instead.
      if (e instanceof ApiError && e.status === 409) setLoadError(e.message);
      else setSubmitError("We couldn't submit your quiz. Your answers are saved on this page. Check your connection and try again.");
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
      <div className="stack narrow" data-topic={topicId}>
        <div className="result">
          <ScoreRing score={result.score} />
          <div>
            <h1 ref={headingRef} tabIndex={-1}>{result.score >= 80 ? "You've got this topic" : result.score < 60 ? 'Worth another look' : 'Nearly there'}</h1>
            <p><strong>{result.correctCount} of {result.total} correct ({result.score}%)</strong></p>
            {adaptive && <p>{hint}</p>}
          </div>
        </div>
        {result.layoutChanged && result.layoutReason && (
          <div className="alert alert-warning" role="status">
            <div><div className="alert-title">Your dashboard changed</div><p>{result.layoutReason}</p></div>
          </div>
        )}
        {result.feedback.map((f, i) => (
          <article key={f.questionId} className={`card verdict ${f.isCorrect ? 'correct' : 'incorrect'}`}>
            <span className="mark"><Icon name={f.isCorrect ? 'check' : 'cross'} size={20} /></span>
            <div className="stack" style={{ gap: 6 }}>
              <h2><span className="sr-only">Question {i + 1}, {f.isCorrect ? 'correct' : 'incorrect'}: </span>{f.text}</h2>
              <p>Your answer: {f.selectedIndex === null ? 'Not answered' : f.options[f.selectedIndex]} ({f.isCorrect ? 'correct' : 'incorrect'})</p>
              {!f.isCorrect && <p>Correct answer: <strong>{f.options[f.correctIndex]}</strong></p>}
              <p className="subtle">{f.explanation}</p>
            </div>
          </article>
        ))}
        <div className="row">
          <Link className="btn btn-primary" to="/dashboard">Back to dashboard <Icon name="arrow" /></Link>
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
    <div className="stack narrow quiz-head" data-topic={topicId}>
      <nav className="breadcrumb" aria-label="Breadcrumb">
        <Link to="/quizzes">Quizzes</Link> / <span aria-current="page">{topic.title}</span>
      </nav>
      <div>
        <h1>{topic.title}</h1>
        {isTestMode && <span className="badge">Test mode</span>}
      </div>
      {submitError && (
        <div className="alert alert-error" role="alert">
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
      <section className="card question stack" aria-labelledby="q-text">
        <p className="subtle">Question {index + 1} of {questions.length}</p>
        <fieldset key={q._id} className="stack">
          <legend id="q-text">{q.text}</legend>
          {q.options.map((opt, i) => (
            <label key={i} className={`option${answers[q._id] === i ? ' selected' : ''}`}>
              <input type="radio" name={`q-${q._id}`} checked={answers[q._id] === i} onChange={() => choose(q._id, i)} />
              <span className="letter">{LETTERS[i]}</span><span>{opt}</span>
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
            <button className="btn btn-primary" onClick={() => setIndex((i) => i + 1)}>Next <Icon name="arrow" /></button>
          )}
        </div>
      </section>
      <p className="subtle">Unanswered questions count as incorrect. Answers are explained after you submit.</p>
    </div>
  );
}
