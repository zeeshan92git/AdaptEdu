/** Omit the label when the same value is already written next to the bar. */
export default function ProgressBar({ percent, label }: { percent: number; label?: string }) {
  const a11y = label
    ? { role: 'progressbar', 'aria-valuenow': percent, 'aria-valuemin': 0, 'aria-valuemax': 100, 'aria-label': label }
    : { 'aria-hidden': true };
  return <div className="track" {...a11y}><div className="fill" style={{ width: `${percent}%` }} /></div>;
}
