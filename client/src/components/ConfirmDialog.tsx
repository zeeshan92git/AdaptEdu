import { useEffect, useRef } from 'react';

interface Props {
  title: string; message: string; detail?: string; confirmLabel: string;
  onConfirm: () => void; onCancel: () => void;
}

export default function ConfirmDialog({ title, message, detail, confirmLabel, onConfirm, onCancel }: Props) {
  const cancelRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    cancelRef.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onCancel();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onCancel]);
  return (
    <div className="modal-backdrop" onClick={onCancel}>
      <div className="modal stack" role="alertdialog" aria-modal="true" aria-labelledby="dlg-title" onClick={(e) => e.stopPropagation()}>
        <h2 id="dlg-title" style={{ fontSize: '1.25rem' }}>{title}</h2>
        <p>{message}</p>
        {detail && <p className="subtle">{detail}</p>}
        <div className="row">
          <button ref={cancelRef} className="btn btn-outline" onClick={onCancel}>Cancel</button>
          <button className="btn btn-primary" onClick={onConfirm}>{confirmLabel}</button>
        </div>
      </div>
    </div>
  );
}
