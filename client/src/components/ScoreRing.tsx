/** Circular score that draws itself in. The number is real text, so it never depends on the animation. */
export default function ScoreRing({ score, size = 132 }: { score: number | null; size?: number }) {
  return (
    <div className="ring" style={{ width: size, height: size }}>
      <svg viewBox="0 0 100 100" aria-hidden="true">
        <circle className="ring-track" cx="50" cy="50" r="42" pathLength={100} />
        {score !== null && score > 0 && (
          <circle className="ring-fill" cx="50" cy="50" r="42" pathLength={100} strokeDasharray={`${score} 100`} transform="rotate(-90 50 50)" />
        )}
      </svg>
      <span style={{ fontSize: size * 0.24 }}>{score === null ? '–' : `${score}%`}</span>
    </div>
  );
}
