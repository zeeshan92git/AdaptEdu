import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Brand } from './Layout';

export default function Footer() {
  const { user } = useAuth();
  const isTeacher = user?.role === 'teacher';
  const links = isTeacher
    ? [['/teacher', 'Class overview'], ['/help', 'Help']]
    : [['/dashboard', 'Dashboard'], ['/topics', 'Topics'], ['/quizzes', 'Quizzes'], ['/help', 'Help']];

  return (
    <footer className="site-footer">
      <div className="footer-inner">
        <div>
          <Link to={isTeacher ? '/teacher' : '/dashboard'} className="brand"><Brand /></Link>
          <p className="subtle">An adaptive learning platform for Human-Computer Interaction.</p>
        </div>
        <nav aria-label="Footer">
          <h2>Pages</h2>
          <ul className="plain">{links.map(([to, label]) => <li key={to}><Link to={to}>{label}</Link></li>)}</ul>
        </nav>
        <div>
          <h2>Feedback</h2>
          <ul className="plain">
            <li><a href="https://forms.gle/xaGKG9upn5KKBBrG9" target="_blank" rel="noreferrer noopener">Take the usability survey (SUS)<span className="sr-only"> (opens in a new tab)</span></a></li>
          </ul>
        </div>
        <p className="fine footer-cite">
          Reference text: <em>Introduction to Human-Computer Interaction</em> (Hornbæk, Kristensson, Oulasvirta; Oxford University Press, 2025; CC BY-NC-ND 4.0). Study resources are linked from their original sources. &copy; {new Date().getFullYear()} AdaptEdu.
        </p>
      </div>
    </footer>
  );
}
