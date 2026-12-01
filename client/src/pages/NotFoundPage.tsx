import { Link } from 'react-router-dom';
import { AuthShell } from './LoginPage';

export default function NotFoundPage() {
  return (
    <AuthShell>
      <div className="center">
        <h1 style={{ fontSize: '3rem' }}>404</h1>
        <p>This page doesn't exist.</p>
        <Link className="btn btn-primary" to="/dashboard">Go to dashboard</Link>
      </div>
    </AuthShell>
  );
}
