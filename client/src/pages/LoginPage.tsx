import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import ThemeToggle from '../components/ThemeToggle';
import Footer from '../components/Footer';

export function AuthShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="auth-wrap">
      <header className="nav">
        <div className="nav-inner">
          <span className="brand">AdaptEdu</span>
          <div style={{ marginLeft: 'auto' }}><ThemeToggle /></div>
        </div>
      </header>
      <main className="auth-main" id="main">{children}</main>
      <Footer />
    </div>
  );
}

export default function LoginPage() {
  const { user, login } = useAuth();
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
      <div className="card auth-card stack" style={{ padding: 28 }}>
        <div>
          <h1 style={{ fontSize: '1.5rem' }}>Log in to AdaptEdu</h1>
          <p className="subtle">Your learning dashboard for Human-Computer Interaction.</p>
        </div>
        {error && (
          <div className="alert alert-error" role="alert" style={{ margin: 0 }}>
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
