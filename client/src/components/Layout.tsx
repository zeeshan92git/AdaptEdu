import { useEffect } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import ThemeToggle from './ThemeToggle';
import Footer from './Footer';
import Icon, { type IconName } from './Icon';

const STUDENT_LINKS: { to: string; label: string; icon: IconName }[] = [
  { to: '/dashboard', label: 'Dashboard', icon: 'home' },
  { to: '/topics', label: 'Topics', icon: 'topics' },
  { to: '/quizzes', label: 'Quizzes', icon: 'quiz' },
  { to: '/help', label: 'Help', icon: 'help' },
];
const TEACHER_LINKS: typeof STUDENT_LINKS = [
  { to: '/teacher', label: 'Class overview', icon: 'home' },
  { to: '/help', label: 'Help', icon: 'help' },
];

export function Brand() {
  return (
    <>
      <svg width="30" height="30" viewBox="0 0 30 30" aria-hidden="true">
        <rect width="30" height="30" rx="9" fill="var(--text)" />
        <rect className="brand-a" x="7" y="7" width="7" height="7" rx="2" fill="#ffc93c" />
        <rect className="brand-b" x="16" y="7" width="7" height="16" rx="2" fill="#6cc4f5" />
        <rect className="brand-a" x="7" y="16" width="7" height="7" rx="2" fill="#6fdcae" />
      </svg>
      AdaptEdu
    </>
  );
}

export default function Layout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const teacher = user?.role === 'teacher';
  useEffect(() => { window.scrollTo(0, 0); }, [pathname]);

  return (
    <>
      <a href="#main" className="skip-link">Skip to content</a>
      <header className="nav">
        <nav className="nav-inner" aria-label="Main">
          <Link to={teacher ? '/teacher' : '/dashboard'} className="brand"><Brand /></Link>
          <div className="nav-links">
            {(teacher ? TEACHER_LINKS : STUDENT_LINKS).map((l) => (
              <NavLink key={l.to} to={l.to}><Icon name={l.icon} size={20} />{l.label}</NavLink>
            ))}
          </div>
          <div className="nav-right">
            {user?.role === 'student' && <span className="mode-pill">{user.mode === 'adaptive' ? 'Adaptive' : 'Static'}<span className="wide-only"> version</span></span>}
            <ThemeToggle />
            <button className="btn btn-quiet btn-sm" onClick={() => { logout(); navigate('/login'); }}>Sign out</button>
          </div>
        </nav>
      </header>
      <main id="main" className="container" tabIndex={-1}>
        <div key={pathname} className="page-in"><Outlet /></div>
      </main>
      <Footer />
    </>
  );
}
