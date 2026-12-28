import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api, logEvent } from '../api/client';
import { useAuth } from '../context/AuthContext';
import type { DashboardData, Resource, Topic } from '../types';
import { Empty, ErrorState, Loading } from '../components/States';
import ConfirmDialog from '../components/ConfirmDialog';
import { ResourceMeta } from '../components/ResourceCard';
import CoursePath from '../components/CoursePath';
import Icon from '../components/Icon';
import ProgressBar from '../components/ProgressBar';
import TopicArt from '../components/TopicArt';
import { useFlip } from '../hooks/useFlip';

const FEEDBACK_URL = import.meta.env.VITE_FEEDBACK_URL || 'https://forms.gle/xaGKG9upn5KKBBrG9';
const MAIN_WIDGETS = ['focusTopics', 'continueLearning'];

function dueLabel(date: string) {
  const d = new Date(date);
  const days = Math.ceil((d.getTime() - Date.now()) / 86400000);
  if (days < 0) return { text: 'Overdue', cls: 'badge-danger' };
  if (days <= 6) return { text: `Due ${d.toLocaleDateString(undefined, { weekday: 'short' })}`, cls: 'badge-warning' };
  return { text: `Due ${d.toLocaleDateString(undefined, { day: 'numeric', month: 'short' })}`, cls: 'badge' };
}

function greeting() {
  const h = new Date().getHours();
  return h < 5 ? 'Still up' : h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening';
}

export default function DashboardPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [data, setData] = useState<DashboardData | null>(null);
  const [error, setError] = useState('');
  const [actionError, setActionError] = useState('');
  const [notice, setNotice] = useState('');
  const [confirmReset, setConfirmReset] = useState(false);

  const gridRef = useFlip<HTMLDivElement>();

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
  const order = layout.widgetOrder.length ? layout.widgetOrder : ['continueLearning', 'focusTopics', 'dueSoon', 'progressOverview'];

  const collapsed = data.progressOverview.filter((p) => layout.collapsedTopicIds.includes(p.topicId));
  const active = data.progressOverview.filter((p) => !layout.collapsedTopicIds.includes(p.topicId));

  const progressItem = (p: DashboardData['progressOverview'][number]) => (
    <div className="progress-item" key={p.topicId} data-topic={p.topicId}>
      <div className="progress-label">
        <Link to={`/topics/${p.topicId}`}>
          {p.title}{p.isCompleted && <span className="sr-only"> (completed)</span>}
          {p.isCompleted && <> <Icon name="check" size={14} /></>}
        </Link>
        <span>{p.percent}%</span>
      </div>
      <ProgressBar percent={p.percent} label={`${p.title} progress`} />
    </div>
  );

  const main = order.filter((w) => MAIN_WIDGETS.includes(w));
  const side = order.filter((w) => !MAIN_WIDGETS.includes(w));
  const doneCount = data.progressOverview.filter((p) => p.isCompleted).length;
  const total = data.progressOverview.length;
  const heroTopic = next?.topic?.topicId ?? data.progressOverview[total - 1]?.topicId;

  // The first card gets the most room and its topic's colour; the others stay compact.
  const cardClass = (w: string) => {
    const justMoved = w === 'focusTopics' && layout.banner.active && layout.focusTopics.length > 0;
    return `card${main[0] === w ? ' lead' : ''}${justMoved ? ' moved' : ''}`;
  };

  const widgets: Record<string, JSX.Element> = {
    focusTopics: (
      <section className={cardClass('focusTopics')} data-flip="focusTopics" data-topic={layout.focusTopics[0]?.topicId} aria-labelledby="w-focus" key="focusTopics">
        <h2 id="w-focus">Focus topics</h2>
        {layout.focusTopics.length === 0 ? (
          <Empty>No weak topics yet. Take a quiz and AdaptEdu will suggest what to focus on.</Empty>
        ) : (
          <ul className="plain stack">
            {layout.focusTopics.map((f) => (
              <li key={f.topicId} className="focus-row">
                <div>
                  <Link to={`/topics/${f.topicId}`} onClick={() => logEvent('widget_click', { topicId: f.topicId, value: { widget: 'focusTopics' } })}>
                    {titleOf(f.topicId)}
                  </Link>
                  <p className="subtle">Why: {f.reason}</p>
                </div>
                <div className="row">
                  <span className="badge badge-danger">Score {f.score}%</span>
                  <Link className="btn btn-outline btn-sm" to={`/quizzes/${f.topicId}`}>Retake quiz<span className="sr-only">: {titleOf(f.topicId)}</span></Link>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    ),
    continueLearning: (
      <section className={cardClass('continueLearning')} data-flip="continueLearning" data-topic={next?.topic?.topicId} aria-labelledby="w-continue" key="continueLearning">
        <h2 id="w-continue">Continue learning</h2>
        {!next || !next.topic ? (
          <Empty>You've completed every topic. Great work!</Empty>
        ) : (
          <div className="stack">
            <p>Next step: <strong>{next.topic.title}</strong></p>
            {next.resource ? (
              <>
                <div className="inner-card"><ResourceMeta resource={next.resource} /></div>
                <div className="row">
                  <a className="btn btn-primary" href={next.resource.url} target="_blank" rel="noopener noreferrer"
                    onClick={() => logEvent('resource_open', { topicId: next.topic.topicId, resourceId: next.resource!._id })}>
                    Open resource <Icon name="external" size={16} /><span className="sr-only">(opens in a new tab)</span>
                  </a>
                  <Link className="btn btn-outline" to={`/topics/${next.topic.topicId}`}>View topic</Link>
                </div>
              </>
            ) : (
              <>
                <p className="subtle">All resources finished. Check what you learned with the quiz.</p>
                <div><Link className="btn btn-primary" to={`/quizzes/${next.topic.topicId}`}>Take quiz <Icon name="arrow" /></Link></div>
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
          <ul className="plain">
            {data.dueSoon.map((d) => {
              const l = dueLabel(d.dueDate);
              return (
                <li key={d.topicId}>
                  <Link className="due" to={`/quizzes/${d.topicId}`}><span>Quiz: {d.title}</span><span className={`badge ${l.cls}`}>{l.text}</span></Link>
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
        {active.map(progressItem)}
        {collapsed.length > 0 && (
          <details className="progress-item">
            <summary>Completed topics ({collapsed.length})</summary>
            {collapsed.map(progressItem)}
          </details>
        )}
      </section>
    ),
  };

  return (
    <div data-topic={heroTopic}>
      <header className="hero">
        <div>
          <h1>{greeting()}{user ? `, ${user.name.split(' ')[0]}` : ''}</h1>
          <p>
            {next?.topic
              ? <>You've completed {doneCount} of {total} topics. Next up: <strong>{next.topic.title}</strong>.</>
              : <>You've completed all {total} topics. Retake any quiz to keep it fresh.</>}
          </p>
        </div>
        {heroTopic && <TopicArt topicId={heroTopic} />}
        <CoursePath topics={data.progressOverview} currentId={next?.topic?.topicId} focusIds={layout.focusTopics.map((f) => f.topicId)} />
      </header>

      {adaptive && (
        <div className="layout-bar">
          <p className="subtle">{layout.locked ? "Your layout is locked. AdaptEdu won't change it." : 'Your layout adapts to your quiz results.'}</p>
          <div className="row">
            <button className="btn btn-outline btn-sm" aria-pressed={layout.locked}
              onClick={() => act('/dashboard/lock', 'PATCH', layout.locked ? 'Layout unlocked. AdaptEdu can adapt it again.' : 'Layout locked. AdaptEdu will not change it.')}>
              <Icon name={layout.locked ? 'lock' : 'unlock'} size={16} /> {layout.locked ? 'Unlock layout' : 'Lock layout'}
            </button>
            <button className="btn btn-outline btn-sm" disabled={!layout.canUndo} onClick={() => act('/dashboard/undo', 'POST', 'Previous layout restored.')}><Icon name="undo" size={16} /> Undo</button>
            <button className="btn btn-outline btn-sm" onClick={() => setConfirmReset(true)}><Icon name="reset" size={16} /> Reset layout</button>
          </div>
        </div>
      )}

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

      <div className="grid-dash" ref={gridRef}>
        <div className="col">{main.map((w) => widgets[w])}</div>
        <div className="col">{side.map((w) => widgets[w])}</div>
      </div>

      {adaptive && (
        <label className="switch">
          <input type="checkbox" checked={layout.autoPromoteWeak}
            onChange={(e) => act('/dashboard/preferences', 'PATCH', undefined, { autoPromoteWeak: e.target.checked })} />
          Let AdaptEdu move weak topics to Focus topics automatically
        </label>
      )}

      <section className="feedback-box" aria-labelledby="fb-title">
        <div>
          <h2 id="fb-title">How did it go?</h2>
          <p className="subtle">Tell us what you think in a short survey (SUS). It opens a Google Form in a new tab.</p>
        </div>
        <a className="btn btn-outline" href={FEEDBACK_URL} target="_blank" rel="noopener noreferrer">Give feedback (SUS)</a>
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
    </div>
  );
}
