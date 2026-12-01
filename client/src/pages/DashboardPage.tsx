import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api, logEvent } from '../api/client';
import { useAuth } from '../context/AuthContext';
import type { DashboardData, Resource, Topic } from '../types';
import { Empty, ErrorState, Loading } from '../components/States';
import ConfirmDialog from '../components/ConfirmDialog';
import { ResourceMeta } from '../components/ResourceCard';

const FEEDBACK_URL = import.meta.env.VITE_FEEDBACK_URL || 'https://forms.gle/xaGKG9upn5KKBBrG9';
const MAIN_WIDGETS = ['focusTopics', 'continueLearning'];

function dueLabel(date: string) {
  const d = new Date(date);
  const days = Math.ceil((d.getTime() - Date.now()) / 86400000);
  if (days < 0) return { text: 'Overdue', cls: 'badge-danger' };
  if (days <= 6) return { text: `Due ${d.toLocaleDateString(undefined, { weekday: 'short' })}`, cls: 'badge-warning' };
  return { text: `Due ${d.toLocaleDateString(undefined, { day: 'numeric', month: 'short' })}`, cls: 'badge' };
}

export default function DashboardPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [data, setData] = useState<DashboardData | null>(null);
  const [error, setError] = useState('');
  const [actionError, setActionError] = useState('');
  const [notice, setNotice] = useState('');
  const [confirmReset, setConfirmReset] = useState(false);

  const load = useCallback(() => {
    setError('');
    api<DashboardData>('/dashboard').then(setData).catch((e) => setError(e.message));
  }, []);
  useEffect(load, [load]);

  async function act(path: string, method: string, msg?: string, body?: unknown) {
    setActionError('');
    try {
      await api(path, { method, body });
      if (msg) setNotice(msg);
      load();
    } catch (e) {
      setActionError(e instanceof Error ? e.message : 'Action failed.');
    }
  }

  if (error) return <ErrorState message={error} onRetry={load} />;
  if (!data) return <Loading label="Loading your dashboard" />;

  const { layout } = data;
  const titleOf = (id: string) => data.progressOverview.find((p) => p.topicId === id)?.title ?? id;
  const next = data.continueLearning as { topic: Topic; resource: Resource | null } | null;
  const adaptive = data.mode === 'adaptive';
  const order = layout.widgetOrder.length ? layout.widgetOrder : ['focusTopics', 'continueLearning', 'dueSoon', 'progressOverview'];

  const widgets: Record<string, JSX.Element> = {
    focusTopics: (
      <section className="card" aria-labelledby="w-focus" key="focusTopics">
        <h2 id="w-focus">Focus topics</h2>
        {layout.focusTopics.length === 0 ? (
          <Empty>No weak topics yet. Take a quiz and AdaptEdu will suggest what to focus on.</Empty>
        ) : (
          <ul className="stack" style={{ listStyle: 'none', padding: 0, margin: 0 }}>
            {layout.focusTopics.map((f) => (
              <li key={f.topicId} className="row between">
                <div>
                  <Link to={`/topics/${f.topicId}`} onClick={() => logEvent('widget_click', { topicId: f.topicId, value: { widget: 'focusTopics' } })} style={{ fontWeight: 600, color: 'var(--text)' }}>
                    {titleOf(f.topicId)}
                  </Link>
                  <p className="subtle">Why: {f.reason}</p>
                </div>
                <div className="row" style={{ gap: 6 }}>
                  <span className="badge badge-warning">Score {f.score}%</span>
                  <span className="badge badge-primary">Moved by AdaptEdu</span>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    ),
    continueLearning: (
      <section className="card" aria-labelledby="w-continue" key="continueLearning">
        <h2 id="w-continue">Continue learning</h2>
        {!next || !next.topic ? (
          <Empty>You've completed every topic. Great work!</Empty>
        ) : (
          <div className="stack">
            <div className="row"><span className="badge badge-success">Next step</span><strong>{next.topic.title}</strong></div>
            {next.resource ? (
              <>
                <div className="inner-card"><ResourceMeta resource={next.resource} /></div>
                <div className="row">
                  <a className="btn btn-primary" href={next.resource.url} target="_blank" rel="noopener noreferrer"
                    onClick={() => logEvent('resource_open', { topicId: next.topic.topicId, resourceId: next.resource!._id })}>
                    Open resource <span className="sr-only">(opens in a new tab)</span>
                  </a>
                  <Link className="btn btn-outline" to={`/topics/${next.topic.topicId}`}>View topic</Link>
                </div>
              </>
            ) : (
              <>
                <p className="subtle">All resources finished. Check what you learned with the quiz.</p>
                <div><Link className="btn btn-primary" to={`/quizzes/${next.topic.topicId}`}>Take quiz</Link></div>
              </>
            )}
          </div>
        )}
      </section>
    ),
    dueSoon: (
      <section className="card" aria-labelledby="w-due" key="dueSoon">
        <h2 id="w-due">Due soon</h2>
        {data.dueSoon.length === 0 ? <Empty>Nothing due right now.</Empty> : (
          <ul className="stack" style={{ listStyle: 'none', padding: 0, margin: 0 }}>
            {data.dueSoon.map((d) => {
              const l = dueLabel(d.dueDate);
              return (
                <li key={d.topicId} className="row between" style={{ flexWrap: 'nowrap' }}>
                  <Link to={`/quizzes/${d.topicId}`} style={{ color: 'var(--text)', textDecoration: 'none', fontSize: '0.9rem', minWidth: 0 }}>Quiz: {d.title}</Link>
                  <span className={`badge ${l.cls}`}>{l.text}</span>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    ),
    progressOverview: (
      <section className="card" aria-labelledby="w-progress" key="progressOverview">
        <h2 id="w-progress">Progress overview</h2>
        {data.progressOverview.map((p) => (
          <div className="progress-item" key={p.topicId}>
            <div className="progress-label">
              <Link to={`/topics/${p.topicId}`} style={{ color: 'var(--text)', textDecoration: 'none' }}>
                {p.title}{p.isCompleted && <span className="sr-only"> (completed)</span>}
                {p.isCompleted && <span aria-hidden="true"> ✓</span>}
              </Link>
              <span>{p.percent}%</span>
            </div>
            <div className="track" role="progressbar" aria-valuenow={p.percent} aria-valuemin={0} aria-valuemax={100} aria-label={`${p.title} progress`}>
              <div className="fill" style={{ width: `${p.percent}%` }} />
            </div>
          </div>
        ))}
      </section>
    ),
  };

  const main = order.filter((w) => MAIN_WIDGETS.includes(w));
  const side = order.filter((w) => !MAIN_WIDGETS.includes(w));

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Your dashboard</h1>
          <p className="subtle">Course: Human-Computer Interaction{user ? ` · Hi, ${user.name}` : ''}</p>
        </div>
        {adaptive && (
          <div className="row">
            <button className="btn btn-outline" aria-pressed={layout.locked}
              onClick={() => act('/dashboard/lock', 'PATCH', layout.locked ? 'Layout unlocked. AdaptEdu can adapt it again.' : 'Layout locked. AdaptEdu will not change it.')}>
              {layout.locked ? '🔒 Unlock layout' : 'Lock layout'}
            </button>
            <button className="btn btn-outline" disabled={!layout.canUndo} onClick={() => act('/dashboard/undo', 'POST', 'Previous layout restored.')}>Undo</button>
            <button className="btn btn-outline" onClick={() => setConfirmReset(true)}>Reset layout</button>
          </div>
        )}
      </div>

      {actionError && <ErrorState message={actionError} />}
      {notice && (
        <div className="alert alert-success" role="status">
          <p>{notice}</p>
          <button className="btn btn-outline btn-sm" onClick={() => setNotice('')}>Dismiss</button>
        </div>
      )}

      {adaptive && layout.recap.active && (
        <div className="alert alert-info" role="region" aria-label="Welcome back">
          <div>
            <div className="alert-title">Welcome back</div>
            <p>
              Last activity: {layout.recap.daysAway} days ago.
              {layout.recap.topicId && <> You stopped at {titleOf(layout.recap.topicId)}{layout.recap.resourceTitle ? `, ${layout.recap.resourceTitle}` : ''}.</>}
            </p>
          </div>
          <div className="row">
            {layout.recap.topicId && (
              <button className="btn btn-primary" onClick={async () => {
                await api('/dashboard/recap/dismiss', { method: 'POST' }).catch(() => {});
                logEvent('topic_revisit', { topicId: layout.recap.topicId!, value: { from: 'recap' } });
                navigate(`/topics/${layout.recap.topicId}`, { state: { highlight: layout.recap.resourceId } });
              }}>Continue where I stopped</button>
            )}
            <button className="btn btn-outline" onClick={() => act('/dashboard/recap/dismiss', 'POST')}>Dismiss</button>
          </div>
        </div>
      )}

      {adaptive && layout.banner.active && (
        <div className="alert alert-warning" role="status">
          <div>
            <div className="alert-title">Your layout changed</div>
            <p>{layout.banner.message}</p>
          </div>
          <div className="row">
            <button className="btn btn-outline" disabled={!layout.canUndo} onClick={() => act('/dashboard/undo', 'POST', 'Previous layout restored.')}>Undo</button>
            <button className="btn btn-primary" onClick={() => act('/dashboard/banner/dismiss', 'POST')}>Keep</button>
          </div>
        </div>
      )}

      <div className="grid-dash">
        <div className="col">{main.map((w) => widgets[w])}</div>
        <div className="col">{side.map((w) => widgets[w])}</div>
      </div>

      {adaptive && (
        <label className="toggle-row" style={{ marginTop: 20 }}>
          <input type="checkbox" checked={layout.autoPromoteWeak}
            onChange={(e) => act('/dashboard/preferences', 'PATCH', undefined, { autoPromoteWeak: e.target.checked })} />
          Let AdaptEdu move weak topics to Focus topics automatically
        </label>
      )}

      <section className="feedback-box" aria-labelledby="fb-title">
        <div>
          <h2 id="fb-title" style={{ fontSize: '1rem' }}>How did it go?</h2>
          <p style={{ fontSize: '0.9rem' }}>Finished a quiz or a study session? Tell us what you think in a short survey (SUS).</p>
        </div>
        <div style={{ textAlign: 'center' }}>
          <a className="btn btn-primary" href={FEEDBACK_URL} target="_blank" rel="noopener noreferrer">Give feedback (SUS)</a>
          <p className="subtle" style={{ fontSize: '0.75rem', marginTop: 4 }}>Opens a Google Form in a new tab</p>
        </div>
      </section>

      {confirmReset && (
        <ConfirmDialog
          title="Reset layout?"
          message="Are you sure you want to reset to default course order?"
          detail="Focus topics and completed topics return to the default layout."
          confirmLabel="Reset layout"
          onCancel={() => setConfirmReset(false)}
          onConfirm={() => { setConfirmReset(false); act('/dashboard/reset', 'POST', 'Layout reset to default course order.'); }}
        />
      )}
    </>
  );
}
