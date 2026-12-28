import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api/client';
import type { DashboardData, Topic } from '../types';
import { ErrorState, Loading } from '../components/States';
import ProgressBar from '../components/ProgressBar';
import TopicArt from '../components/TopicArt';
import Icon from '../components/Icon';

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
            <article key={t.topicId} className="topic-card" data-topic={t.topicId}>
              <div className="topic-cover">
                <span>Topic {t.order}</span>
                <TopicArt topicId={t.topicId} />
              </div>
              <div className="topic-body">
                <h2><Link to={`/topics/${t.topicId}`}>{t.title}</Link></h2>
                <p className="subtle">{t.description}</p>
                <div className="push">
                  {p && (
                    <>
                      <div className="progress-label"><span>{p.completedResources} of {p.totalResources} resources</span><span>{p.percent}%</span></div>
                      <ProgressBar percent={p.percent} />
                    </>
                  )}
                </div>
                <div className="row between">
                  <Link className="btn btn-outline btn-sm" to={`/quizzes/${t.topicId}`}>Take quiz<span className="sr-only">: {t.title}</span></Link>
                  {p?.isCompleted && <span className="badge badge-success"><Icon name="check" size={14} /> Completed</span>}
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </>
  );
}
