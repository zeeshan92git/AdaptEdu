import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import ThemeToggle from '../components/ThemeToggle';
import { Brand } from '../components/Layout';
import TopicArt, { TOPIC_IDS } from '../components/TopicArt';

export function AuthShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="auth">
      <div className="mosaic" aria-hidden="true">
        {TOPIC_IDS.map((id, i) => (
          <div key={id} className="tile" data-topic={id} style={{ animationDelay: `${i * 50}ms` }}><TopicArt topicId={id} /></div>
        ))}
      </div>
      <div className="auth-side">
        <header className="auth-top"><span className="brand"><Brand /></span><ThemeToggle /></header>
        <main className="auth-main" id="main">{children}</main>
      </div>
    </div>
  );
}

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      const loggedUser = await login(email, password); // <-- capture the returned user
      if (loggedUser.role === 'teacher') {
        navigate('/teacher');
      } else {
        navigate('/dashboard');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Login failed.');
    } finally {
      setBusy(false);
    }
  }


  return (
    <AuthShell>
      <div className="stack" style={{ gap: 24 }}>
        <div>
          <h1>Pick up where you left off</h1>
          <p className="subtle" style={{ marginTop: 10 }}>Log in to your Human-Computer Interaction course.</p>
        </div>
        {error && (
          <div className="alert alert-error" role="alert">
            <div>
              <div className="alert-title">Log in failed</div>
              <p>We couldn't log you in. {error}</p>
            </div>
          </div>
        )}
        <form className="stack" onSubmit={onSubmit} noValidate>
          <div className="field">
            <label htmlFor="email">Email</label>
            <input id="email" className="input" type="email" autoComplete="email" placeholder="you@example.com" required value={email} onChange={(e) => setEmail(e.target.value)} />
          </div>
          <div className="field">
            <label htmlFor="password">Password</label>
            <input id="password" className="input" type="password" autoComplete="current-password" placeholder="Enter your password" required value={password} onChange={(e) => setPassword(e.target.value)} />
          </div>
          <button className="btn btn-primary btn-block" disabled={busy || !email || !password}>
            {busy ? 'Logging in…' : 'Log in'}
          </button>
        </form>
        <p className="subtle">No account? <Link to="/register">Create one</Link></p>
      </div>
    </AuthShell>
  );
}
