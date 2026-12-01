import { useCallback, useEffect, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { api, logEvent } from '../api/client';
import type { Resource, Topic } from '../types';
import { ErrorState, Loading } from '../components/States';
import { ResourceMeta } from '../components/ResourceCard';

export default function TopicDetailPage() {
  const { topicId = '' } = useParams();
  const location = useLocation();
  const highlight = (location.state as { highlight?: string } | null)?.highlight;
  const [topic, setTopic] = useState<Topic | null>(null);
  const [resources, setResources] = useState<Resource[]>([]);
  const [allTopics, setAllTopics] = useState<Topic[]>([]);
  const [error, setError] = useState('');

  const load = useCallback(() => {
    setError('');
    Promise.all([
      api<{ topic: Topic; resources: Resource[] }>(`/topics/${topicId}`),
      api<{ topics: Topic[] }>('/topics'),
    ])
      .then(([d, t]) => { setTopic(d.topic); setResources(d.resources); setAllTopics(t.topics); })
      .catch((e) => setError(e.message));
  }, [topicId]);
  useEffect(load, [load]);

  function update(id: string, patch: Partial<Resource>) {
    setResources((rs) => rs.map((r) => (r._id === id ? { ...r, ...patch } : r)));
  }

  if (error) return <ErrorState message={error} onRetry={load} />;
  if (!topic) return <Loading label="Loading topic" />;

  const done = resources.filter((r) => r.completed).length;
  const pct = resources.length ? Math.round((done / resources.length) * 100) : 0;
  const prereqs = topic.prerequisites.map((p) => allTopics.find((t) => t.topicId === p)?.title ?? p);

  return (
    <>
      <nav className="breadcrumb" aria-label="Breadcrumb">
        <Link to="/dashboard">Dashboard</Link> / <Link to="/topics">Topics</Link> / <span aria-current="page">{topic.title}</span>
      </nav>
      <div className="page-head">
        <div>
          <h1>{topic.title}</h1>
          {topic.description && <p className="subtle" style={{ maxWidth: 640 }}>{topic.description}</p>}
        </div>
      </div>
      <div className="grid-dash">
        <div className="col">
          {resources.length === 0 && <div className="card"><p className="subtle">No resources for this topic yet.</p></div>}
          {resources.map((r) => (
            <article key={r._id} className="card stack" style={highlight === r._id ? { borderColor: 'var(--primary)', borderWidth: 2 } : undefined}>
              {highlight === r._id && <span className="badge badge-primary" style={{ alignSelf: 'flex-start' }}>Where you stopped</span>}
              <div><ResourceMeta resource={r} /></div>
              <div className="row between">
                <div className="row">
                  <a className="btn btn-primary btn-sm" href={r.url} target="_blank" rel="noopener noreferrer"
                    onClick={() => logEvent('resource_open', { topicId, resourceId: r._id })}>
                    Open resource <span className="sr-only">(opens in a new tab)</span>
                  </a>
                  <button className="btn btn-outline btn-sm" disabled={r.completed}
                    onClick={() => { logEvent('resource_complete', { topicId, resourceId: r._id }); update(r._id, { completed: true }); }}>
                    {r.completed ? '✓ Finished' : 'I finished this'}
                  </button>
                </div>
                <fieldset className="row" style={{ border: 0, padding: 0, margin: 0, gap: 6 }}>
                  <legend className="subtle" style={{ float: 'left', marginRight: 6, fontSize: '0.8rem' }}>Was this helpful?</legend>
                  {[true, false].map((v) => (
                    <button key={String(v)} className={`btn btn-sm ${r.helpful === v ? 'btn-primary' : 'btn-outline'}`} aria-pressed={r.helpful === v}
                      onClick={() => { logEvent('resource_rating', { topicId, resourceId: r._id, value: { helpful: v } }); update(r._id, { helpful: v }); }}>
                      {v ? 'Yes' : 'No'}
                    </button>
                  ))}
                </fieldset>
              </div>
            </article>
          ))}
        </div>
        <div className="col">
          {prereqs.length > 0 && (
            <div className="card"><p style={{ fontSize: '0.9rem' }}><span className="badge badge-success">Prerequisite</span> {prereqs.join(', ')}</p></div>
          )}
          <section className="card stack" aria-labelledby="chk">
            <h2 id="chk" style={{ margin: 0 }}>Check what you learned</h2>
            <p className="subtle">Your result may change your dashboard, and AdaptEdu will tell you why.</p>
            <div><Link className="btn btn-primary" to={`/quizzes/${topicId}`}>Take quiz</Link></div>
          </section>
          <section className="card" aria-labelledby="tp">
            <h2 id="tp">Your progress on this topic</h2>
            <div className="progress-label"><span>{done} of {resources.length} resources finished</span><span>{pct}%</span></div>
            <div className="track" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label="Topic progress">
              <div className="fill" style={{ width: `${pct}%` }} />
            </div>
          </section>
        </div>
      </div>
    </>
  );
}
