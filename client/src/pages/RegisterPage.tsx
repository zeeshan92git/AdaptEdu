import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { AuthShell } from './LoginPage';

export default function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const tooShort = password.length > 0 && password.length < 6;

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      await register(name, email, password);
      navigate('/dashboard');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Registration failed.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthShell>
      <div className="card auth-card stack" style={{ padding: 28 }}>
        <div>
          <h1 style={{ fontSize: '1.5rem' }}>Create your account</h1>
          <p className="subtle">Start studying Human-Computer Interaction with AdaptEdu.</p>
        </div>
        {error && <div className="alert alert-error" role="alert" style={{ margin: 0 }}><p>{error}</p></div>}
        <form className="stack" onSubmit={onSubmit} noValidate>
          <div className="field">
            <label htmlFor="name">Name</label>
            <input id="name" className="input" autoComplete="name" required value={name} onChange={(e) => setName(e.target.value)} />
          </div>
          <div className="field">
            <label htmlFor="email">Email</label>
            <input id="email" className="input" type="email" autoComplete="email" placeholder="you@example.com" required value={email} onChange={(e) => setEmail(e.target.value)} />
          </div>
          <div className="field">
            <label htmlFor="password">Password</label>
            <input id="password" className="input" type="password" autoComplete="new-password" aria-describedby="pw-hint" required value={password} onChange={(e) => setPassword(e.target.value)} />
            <span id="pw-hint" className={tooShort ? 'field-error' : 'subtle'} style={{ fontSize: '0.78rem' }}>At least 6 characters.</span>
          </div>
          <button className="btn btn-primary btn-block" disabled={busy || !name || !email || password.length < 6}>
            {busy ? 'Creating account…' : 'Create account'}
          </button>
        </form>
        <p className="subtle">Already have an account? <Link to="/login">Log in</Link></p>
      </div>
    </AuthShell>
  );
}
