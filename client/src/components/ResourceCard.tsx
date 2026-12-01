import type { Resource } from '../types';

const TYPE_LABEL = { video: 'Video', article: 'Article', practice: 'Practice' } as const;

export function ResourceMeta({ resource }: { resource: Resource }) {
  return (
    <>
      <div className="row" style={{ gap: 8 }}>
        <span className="badge">{TYPE_LABEL[resource.type] ?? resource.type}</span>
        <span className="subtle">{resource.estimatedMinutes} min</span>
        {resource.completed && <span className="badge badge-success">✓ Finished</span>}
      </div>
      <h3 style={{ fontSize: '0.98rem', margin: '6px 0 2px' }}>{resource.title}</h3>
      <p className="subtle" style={{ fontSize: '0.78rem' }}>
        Source: {resource.source} &nbsp;|&nbsp; Licence: {resource.license}
      </p>
    </>
  );
}
