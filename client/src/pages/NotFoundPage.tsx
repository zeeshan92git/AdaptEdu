import { Link } from 'react-router-dom';
import { AuthShell } from './LoginPage';

export default function NotFoundPage() {
  return (
    <AuthShell>
      <div className="center">
        <h1>This page doesn't exist</h1>
        <p className="subtle">The address may be mistyped, or the page may have moved.</p>
        <Link className="btn btn-primary" to="/dashboard">Go to dashboard</Link>
      </div>
    </AuthShell>
  );
}
