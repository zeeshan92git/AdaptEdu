import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api/client';
import type { DashboardData, Topic } from '../types';
import { ErrorState, Loading } from '../components/States';

export default function TopicsPage() {
  const [topics, setTopics] = useState<Topic[] | null>(null);
  const [progress, setProgress] = useState<DashboardData['progressOverview']>([]);
  const [error, setError] = useState('');

  const load = () => {
    setError('');
    Promise.all([api<{ topics: Topic[] }>('/topics'), api<DashboardData>('/dashboard')])
      .then(([t, d]) => { setTopics(t.topics); setProgress(d.progressOverview); })
      .catch((e) => setError(e.message));
  };
  useEffect(load, []);

  if (error) return <ErrorState message={error} onRetry={load} />;
  if (!topics) return <Loading label="Loading topics" />;

  return (
    <>
      <div className="page-head">
        <div><h1>Topics</h1><p className="subtle">Human-Computer Interaction, in course order.</p></div>
      </div>
      <div className="topic-grid">
        {topics.map((t) => {
          const p = progress.find((x) => x.topicId === t.topicId);
          return (
            <article key={t.topicId} className="card stack">
              <div className="row between">
                <span className="badge">Topic {t.order}</span>
                {p?.isCompleted && <span className="badge badge-success">✓ Completed</span>}
              </div>
              <h2 style={{ margin: 0 }}><Link to={`/topics/${t.topicId}`} style={{ color: 'var(--text)', textDecoration: 'none' }}>{t.title}</Link></h2>
              <p className="subtle">{t.description}</p>
              {p && (
                <div>
                  <div className="progress-label"><span>{p.completedResources} of {p.totalResources} resources</span><span>{p.percent}%</span></div>
                  <div className="track" aria-hidden="true"><div className="fill" style={{ width: `${p.percent}%` }} /></div>
                </div>
              )}
              <div className="row" style={{ marginTop: 'auto' }}>
                <Link className="btn btn-primary btn-sm" to={`/topics/${t.topicId}`}>Study topic</Link>
                <Link className="btn btn-outline btn-sm" to={`/quizzes/${t.topicId}`}>Take quiz</Link>
              </div>
            </article>
          );
        })}
      </div>
    </>
  );
}
