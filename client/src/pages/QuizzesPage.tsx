import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api/client';
import type { DashboardData } from '../types';
import { ErrorState, Loading } from '../components/States';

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
        <div><h1>Quizzes</h1><p className="subtle">Each quiz has up to 10 reviewed questions. Answers are explained after you submit.</p></div>
      </div>
      <div className="card table-wrap">
        <table>
          <thead><tr><th scope="col">Topic</th><th scope="col">Latest score</th><th scope="col">Status</th><th scope="col"><span className="sr-only">Action</span></th></tr></thead>
          <tbody>
            {data.progressOverview.map((p) => {
              const s = p.latestScore;
              const status = s === null ? { t: 'Not taken', c: 'badge' } : s >= 80 ? { t: 'Mastered', c: 'badge-success' } : s < 60 ? { t: 'Needs focus', c: 'badge-danger' } : { t: 'In progress', c: 'badge-warning' };
              return (
                <tr key={p.topicId}>
                  <td>{p.title}</td>
                  <td>{s === null ? '—' : `${s}%`}</td>
                  <td><span className={`badge ${status.c}`}>{status.t}</span></td>
                  <td style={{ textAlign: 'right' }}><Link className="btn btn-primary btn-sm" to={`/quizzes/${p.topicId}`}>{s === null ? 'Take quiz' : 'Retake'}</Link></td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </>
  );
}
