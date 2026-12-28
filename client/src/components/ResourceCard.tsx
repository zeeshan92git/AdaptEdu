import type { Resource } from '../types';
import Icon from './Icon';

const TYPE_LABEL = { video: 'Video', article: 'Article', practice: 'Practice' } as const;

export function ResourceMeta({ resource }: { resource: Resource }) {
  return (
    <div className="resource">
      <span className="type-tile"><Icon name={resource.type} size={22} /></span>
      <div>
        <h3>{resource.title}</h3>
        <p className="subtle">
          {TYPE_LABEL[resource.type] ?? resource.type}, {resource.estimatedMinutes} min
          {resource.completed && <> <span className="badge badge-success pop"><Icon name="check" size={13} /> Finished</span></>}
        </p>
        <p className="fine">Source: {resource.source}. Licence: {resource.license}.</p>
      </div>
    </div>
  );
}
