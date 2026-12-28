import { Link } from 'react-router-dom';
import type { DashboardData } from '../types';
import Icon from './Icon';
import { shortName } from './TopicArt';

interface Props { topics: DashboardData['progressOverview']; currentId?: string; focusIds: string[] }

/** The course as a line of stops: done, current, and (adaptive only) weak topics. */
export default function CoursePath({ topics, currentId, focusIds }: Props) {
  return (
    <ol className="path" aria-label="Your course path">
      {topics.map((t) => {
        const weak = focusIds.includes(t.topicId);
        const current = t.topicId === currentId;
        const state = weak ? 'needs focus' : t.isCompleted ? 'completed' : current ? 'next step' : 'not completed';
        return (
          <li key={t.topicId} className={`stop${t.isCompleted ? ' done' : ''}${current ? ' now' : ''}${weak ? ' weak' : ''}`}>
            <Link to={`/topics/${t.topicId}`} title={t.title} aria-current={current ? 'step' : undefined}>
              <span className="stop-dot" aria-hidden="true">{weak ? '!' : t.isCompleted ? <Icon name="check" size={16} /> : t.order}</span>
              <span className="stop-name">{shortName(t.topicId, t.title)}</span>
              <span className="sr-only">, {state}</span>
            </Link>
          </li>
        );
      })}
    </ol>
  );
}
