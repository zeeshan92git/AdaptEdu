import { useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import ThemeToggle from './ThemeToggle';
import Footer from './Footer';

export default function Layout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const { pathname } = useLocation();
  const [lastPath, setLastPath] = useState(pathname);
  if (pathname !== lastPath) { setLastPath(pathname); setOpen(false); }

  return (
    <>
      <a href="#main" className="skip-link">Skip to content</a>
      <header className={`nav${open ? ' open' : ''}`}>
        <nav className="nav-inner" aria-label="Main">
          <Link to={user?.role === 'teacher' ? '/teacher' : '/dashboard'} className="brand">
            AdaptEdu
          </Link>

          <button className="theme-btn menu-toggle" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
            {open ? 'Close' : 'Menu'}
          </button>
          <div className="nav-links">
            {user?.role === 'teacher' ? (
              <NavLink to="/teacher">Teacher Overview</NavLink>
            ) : (
              <>
                <NavLink to="/dashboard">Dashboard</NavLink>
                <NavLink to="/topics">Topics</NavLink>
                <NavLink to="/quizzes">Quizzes</NavLink>
              </>
            )}
          </div>

          <div className="nav-right">
            {user && user.role === 'student' && (
              <>
                <span className="mode-pill">{user.mode === 'adaptive' ? 'Adaptive' : 'Static'} version</span>
                <NavLink to="/help">Help</NavLink>
              </>

            )}
            <ThemeToggle />
            <button className="linklike" onClick={() => { logout(); navigate('/login'); }}>Sign out</button>
          </div>
        </nav>
      </header>
      <main id="main" className="container">
        <Outlet />
      </main>
      <Footer />
    </>
  );
}
