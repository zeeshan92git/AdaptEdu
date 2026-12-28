import { useCallback, useEffect, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { api, logEvent } from '../api/client';
import type { Resource, Topic } from '../types';
import { ErrorState, Loading } from '../components/States';
import { ResourceMeta } from '../components/ResourceCard';
import Icon from '../components/Icon';
import ProgressBar from '../components/ProgressBar';
import TopicArt from '../components/TopicArt';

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
    <div data-topic={topicId}>
      <header className="hero">
        <div>
          <nav className="breadcrumb" aria-label="Breadcrumb">
            <Link to="/topics">Topics</Link> / <span aria-current="page">Topic {topic.order}</span>
          </nav>
          <h1>{topic.title}</h1>
          {topic.description && <p>{topic.description}</p>}
        </div>
        <TopicArt topicId={topicId} />
      </header>
      <div className="grid-dash">
        <div className="col">
          {resources.length === 0 && <div className="card"><p className="subtle">No resources for this topic yet.</p></div>}
          {resources.map((r) => (
            <article key={r._id} className={`card stack${highlight === r._id ? ' lead' : ''}`}>
              {highlight === r._id && <span className="badge" style={{ alignSelf: 'flex-start' }}>Where you stopped</span>}
              <div><ResourceMeta resource={r} /></div>
              <div className="row between">
                <div className="row">
                  <a className="btn btn-primary btn-sm" href={r.url} target="_blank" rel="noopener noreferrer"
                    onClick={() => logEvent('resource_open', { topicId, resourceId: r._id })}>
                    Open resource <Icon name="external" size={16} /><span className="sr-only">(opens in a new tab)</span>
                  </a>
                  <button className="btn btn-outline btn-sm" disabled={r.completed}
                    onClick={() => { logEvent('resource_complete', { topicId, resourceId: r._id }); update(r._id, { completed: true }); }}>
                    {r.completed ? 'Finished' : 'I finished this'}
                  </button>
                </div>
                <fieldset className="row" style={{ border: 0, padding: 0, margin: 0, gap: 6 }}>
                  <legend className="subtle" style={{ float: 'left', marginRight: 6 }}>Was this helpful?</legend>
                  {[true, false].map((v) => (
                    <button key={String(v)} className={`btn btn-sm ${r.helpful === v ? 'btn-primary' : 'btn-outline'}`} aria-pressed={r.helpful === v}
                      onClick={() => { logEvent('resource_rating', { topicId, resourceId: r._id, value: { helpful: v } }); update(r._id, { helpful: v }); }}>
                      <Icon name={v ? 'up' : 'down'} size={16} /> {v ? 'Yes' : 'No'}
                    </button>
                  ))}
                </fieldset>
              </div>
            </article>
          ))}
        </div>
        <div className="col">
          {prereqs.length > 0 && (
            <section className="card" aria-labelledby="pre"><h2 id="pre">Study first</h2><p>{prereqs.join(', ')}</p></section>
          )}
          <section className="card stack" aria-labelledby="chk">
            <h2 id="chk" style={{ margin: 0 }}>Check what you learned</h2>
            <p className="subtle">Your result may change your dashboard, and AdaptEdu will tell you why.</p>
            <div><Link className="btn btn-primary" to={`/quizzes/${topicId}`}>Take quiz <Icon name="arrow" /></Link></div>
          </section>
          <section className="card" aria-labelledby="tp">
            <h2 id="tp">Your progress on this topic</h2>
            <div className="progress-label"><span>{done} of {resources.length} resources finished</span><span>{pct}%</span></div>
            <ProgressBar percent={pct} label="Topic progress" />
          </section>
        </div>
      </div>
    </div>
  );
}
