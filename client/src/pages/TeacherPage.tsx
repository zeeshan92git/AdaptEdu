import { useEffect, useState } from 'react';
import { api, downloadCsv } from '../api/client';
import type { TeacherOverview } from '../types';
import { Empty, ErrorState, Loading } from '../components/States';

export default function TeacherPage() {
  const [data, setData] = useState<TeacherOverview | null>(null);
  const [error, setError] = useState('');
  const [exportError, setExportError] = useState('');
  const load = () => { setError(''); api<TeacherOverview>('/teacher/overview').then(setData).catch((e) => setError(e.message)); };
  useEffect(load, []);

  const exp = (path: string, name: string) => { setExportError(''); downloadCsv(path, name).catch((e) => setExportError(e.message)); };

  if (error) return <ErrorState message={error} onRetry={load} />;
  if (!data) return <Loading label="Loading class overview" />;

  return (
    <>
      <div className="page-head">
        <div><h1>Teacher view</h1><p className="subtle">Class progress for Human-Computer Interaction.</p></div>
        <div className="row">
          <button className="btn btn-outline" onClick={() => exp('/export/events.csv', 'adaptedu-events.csv')}>Export events (CSV)</button>
          <button className="btn btn-outline" onClick={() => exp('/export/quizzes.csv', 'adaptedu-quizzes.csv')}>Export quizzes (CSV)</button>
        </div>
      </div>
      {exportError && <ErrorState message={exportError} />}
      <div className="stack" style={{ gap: 20 }}>
        <section className="card" aria-labelledby="t-str">
          <h2 id="t-str">Struggling or inactive students</h2>
          {data.struggling.length === 0 ? <Empty>No students need attention right now.</Empty> : (
            <ul className="stack" style={{ listStyle: 'none', padding: 0, margin: 0 }}>
              {data.struggling.map((s) => (
                <li key={s.id} className="row between">
                  <strong>{s.name}</strong>
                  <div className="row" style={{ gap: 6 }}>
                    {s.weakTopics.length > 0 && <span className="badge badge-danger">Weak: {s.weakTopics.join(', ')}</span>}
                    {s.daysInactive !== null && s.daysInactive >= 7 && <span className="badge badge-warning">Inactive {s.daysInactive} days</span>}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
        <section className="card table-wrap" aria-labelledby="t-cls">
          <h2 id="t-cls">Class progress</h2>
          <table>
            <thead><tr><th scope="col">Student</th><th scope="col">Version</th><th scope="col">Resources</th><th scope="col">Quizzes</th><th scope="col">Avg score</th><th scope="col">Last active</th></tr></thead>
            <tbody>
              {data.classProgress.map((s) => (
                <tr key={s.id}>
                  <td>{s.name}</td>
                  <td><span className="badge">{s.mode}</span></td>
                  <td>{s.resourcesCompleted}/{s.totalResources}</td>
                  <td>{s.quizzesTaken}</td>
                  <td>{s.averageScore === null ? '—' : `${s.averageScore}%`}</td>
                  <td>{s.daysInactive === null ? '—' : s.daysInactive === 0 ? 'Today' : `${s.daysInactive} days ago`}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
        <div className="grid-dash">
          <section className="card" aria-labelledby="t-avg">
            <h2 id="t-avg">Average score per topic</h2>
            {data.topicAverages.map((t) => (
              <div className="progress-item" key={t.topicId}>
                <div className="progress-label"><span>{t.title}</span><span>{t.averageScore === null ? 'No attempts' : `${t.averageScore}% · ${t.attempts} attempts`}</span></div>
                <div className="track" aria-hidden="true"><div className="fill" style={{ width: `${t.averageScore ?? 0}%` }} /></div>
              </div>
            ))}
          </section>
          <section className="card" aria-labelledby="t-res">
            <h2 id="t-res">Most helpful resources</h2>
            {data.topResources.length === 0 ? <Empty>No ratings yet.</Empty> : (
              <ol className="stack" style={{ paddingLeft: 18, margin: 0 }}>
                {data.topResources.map((r) => (
                  <li key={r.id}><div style={{ fontSize: '0.9rem', fontWeight: 600 }}>{r.title}</div><span className="subtle">{r.source} · 👍 {r.yes} · 👎 {r.no}</span></li>
                ))}
              </ol>
            )}
          </section>
        </div>
      </div>
    </>
  );
}
