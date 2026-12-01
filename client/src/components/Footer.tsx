import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Footer() {
  const { user } = useAuth();
  const isTeacher = user?.role === 'teacher';

  return (
    <footer className="site-footer">
      <div className="footer-inner">
        {/* Brand & Overview */}
        <div className="footer-col brand-col">
          <Link to={isTeacher ? '/teacher' : '/dashboard'} className="footer-brand">
            AdaptEdu
          </Link>
          <p className="footer-desc">
            Personalised adaptive learning platform for Human-Computer Interaction studies.
          </p>
          <div className="footer-badge">
            {user?.role === 'student' ? (
              <span>Active Track: <strong>{user.mode === 'adaptive' ? 'Adaptive' : 'Static'} Layout</strong></span>
            ) : user?.role === 'teacher' ? (
              <span>Role: <strong>Instructor / Teacher</strong></span>
            ) : (
              <span>Educational Research Edition</span>
            )}
          </div>
        </div>

        {/* Quick Navigation */}
        <div className="footer-col">
          <h4 className="footer-heading">Navigation</h4>
          <ul className="footer-links">
            {isTeacher ? (
              <>
                <li><Link to="/teacher">Class Overview</Link></li>
                <li><Link to="/help">Help & Guidelines</Link></li>
              </>
            ) : (
              <>
                <li><Link to="/dashboard">Dashboard</Link></li>
                <li><Link to="/topics">Course Topics</Link></li>
                <li><Link to="/quizzes">Quizzes & Self-Tests</Link></li>
                <li><Link to="/help">Help & Guides</Link></li>
              </>
            )}
          </ul>
        </div>

        {/* Feedback & Survey */}
        <div className="footer-col">
          <h4 className="footer-heading">Feedback & Support</h4>
          <ul className="footer-links">
            <li>
              <a
                href="https://forms.gle/xaGKG9upn5KKBBrG9"
                target="_blank"
                rel="noreferrer noopener"
                className="external-link"
              >
                Give Feedback (SUS Survey) ↗
              </a>
            </li>
            <li><Link to="/help">System Usability Info</Link></li>
            <li>
              <span className="footer-status-pill">● System Online</span>
            </li>
          </ul>
        </div>
      </div>

      {/* Bottom Citation & Copyright */}
      <div className="footer-bottom">
        <p className="footer-citation">
          <strong>Academic Reference:</strong> <em>Introduction to Human-Computer Interaction</em> (Hornbæk, Kristensson, Oulasvirta; Oxford University Press, 2025; CC BY-NC-ND 4.0). Study resources are linked from their original academic sources.
        </p>
        <p className="footer-copy">
          &copy; {new Date().getFullYear()} AdaptEdu. All rights reserved.
        </p>
      </div>
    </footer>
  );
}
