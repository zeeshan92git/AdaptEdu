import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api/client';
import type { DashboardData } from '../types';
import { ErrorState, Loading } from '../components/States';
import TopicArt from '../components/TopicArt';
import ScoreRing from '../components/ScoreRing';

export default function QuizzesPage() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [error, setError] = useState('');
  const load = () => { setError(''); api<DashboardData>('/dashboard').then(setData).catch((e) => setError(e.message)); };
  useEffect(load, []);

  if (error) return <ErrorState message={error} onRetry={load} />;
  if (!data) return <Loading label="Loading quizzes" />;

  return (
    <>
      <div className="page-head">
        <div><h1>Quizzes</h1><p className="subtle">Each quiz has 10 questions, and favours ones you haven't seen. Answers are explained after you submit.</p></div>
      </div>
      <ul className="plain stack">
        {data.progressOverview.map((p) => {
          const s = p.latestScore;
          const status = s === null ? { t: 'Not taken yet', c: '' } : s >= 80 ? { t: 'Mastered', c: 'badge-success' } : s < 60 ? { t: 'Needs focus', c: 'badge-danger' } : { t: 'Nearly there', c: 'badge-warning' };
          return (
            <li key={p.topicId} className="quiz-row" data-topic={p.topicId}>
              <div className="art-tile"><TopicArt topicId={p.topicId} /></div>
              <div>
                <h2>{p.title}</h2>
                <span className={`badge ${status.c}`} style={{ marginTop: 6 }}>{status.t}</span>
              </div>
              <div><span className="sr-only">Latest score: {s === null ? 'none' : ''}</span>{s !== null && <ScoreRing score={s} size={60} />}</div>
              <Link className="btn btn-primary btn-sm" to={`/quizzes/${p.topicId}`}>{s === null ? 'Take quiz' : 'Retake'}<span className="sr-only">: {p.title}</span></Link>
            </li>
          );
        })}
      </ul>
    </>
  );
}
