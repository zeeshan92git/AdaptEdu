/** Skeleton in the shape of a page, so content does not jump when it arrives. */
export function Loading({ label = 'Loading' }: { label?: string }) {
  return (
    <div className="skeleton" role="status">
      <span className="sr-only">{label}…</span>
      <div className="bone bone-head" />
      <div className="grid-dash" aria-hidden="true">
        <div className="col"><div className="bone bone-lg" /><div className="bone" /></div>
        <div className="col"><div className="bone" /><div className="bone bone-lg" /></div>
      </div>
    </div>
  );
}

export function ErrorState({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div className="alert alert-error" role="alert">
      <div>
        <div className="alert-title">Something went wrong</div>
        <p>{message}</p>
      </div>
      {onRetry && <button className="btn btn-outline btn-sm" onClick={onRetry}>Try again</button>}
    </div>
  );
}

export function Empty({ children }: { children: React.ReactNode }) {
  return <p className="subtle">{children}</p>;
}
