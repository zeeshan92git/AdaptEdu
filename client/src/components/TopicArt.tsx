import type { ReactElement } from 'react';

/** Short names for tight spaces such as the course path. Unknown topics fall back to their full title. */
const SHORT_NAMES: Record<string, string> = {
  t1: 'Foundations', t2: 'The human', t3: 'Interaction', t4: 'Research',
  t5: 'Design', t6: 'Evaluation', t7: 'Accessibility', t8: 'Ethics',
};
export const TOPIC_IDS = Object.keys(SHORT_NAMES);
export const shortName = (topicId: string, title: string) => SHORT_NAMES[topicId] ?? title;

const ink = 'var(--art-ink)';
const paper = 'var(--art-paper)';
const tint = 'var(--field)';

const ART: Record<string, ReactElement> = {
  // A temple: principles that hold everything up
  t1: <><path d="M60 14l50 32H10z" fill={ink} /><circle cx="60" cy="35" r="6" fill={tint} /><path d="M22 52h16v40H22zM52 52h16v40H52zM82 52h16v40H82z" fill={paper} /><path d="M12 92h96v14H12z" fill={ink} /></>,
  // A head with an attentive eye
  t2: <><path d="M58 12c24 0 38 17 38 36l10 16-10 3v13c0 6-4 9-10 9h-8v19H34V84C24 76 20 64 20 50c0-22 16-38 38-38z" fill={ink} /><circle cx="58" cy="48" r="20" fill={paper} /><circle className="art-eye" cx="62" cy="48" r="9" fill={ink} /></>,
  // A cursor pressing a button
  t3: <><rect x="10" y="22" width="92" height="42" rx="21" fill={paper} /><path d="M28 43h34" stroke={ink} strokeWidth="7" strokeLinecap="round" /><path className="art-move" d="M62 46v56l13-12 10 20 12-6-10-19 18-2z" fill={ink} stroke={tint} strokeWidth="4" strokeLinejoin="round" /></>,
  // A person under a magnifier
  t4: <><path d="M78 78l26 26" stroke={ink} strokeWidth="16" strokeLinecap="round" /><circle cx="52" cy="50" r="36" fill={paper} stroke={ink} strokeWidth="9" /><circle cx="52" cy="40" r="9" fill={ink} /><path d="M34 68a18 16 0 0 1 36 0z" fill={ink} /></>,
  // A wireframe being drawn
  t5: <><rect x="10" y="20" width="84" height="78" rx="9" fill={paper} /><path d="M10 38V29a9 9 0 0 1 9-9h66a9 9 0 0 1 9 9v9z" fill={ink} /><path d="M22 50h26v34H22zM58 52h26M58 64h16" fill={tint} stroke={ink} strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" /><path className="art-move" d="M66 106l5-19 30-30 14 14-30 30z" fill={ink} stroke={tint} strokeWidth="4" strokeLinejoin="round" /></>,
  // A clipboard of checked tasks
  t6: <><rect x="22" y="18" width="76" height="92" rx="11" fill={ink} /><rect x="31" y="30" width="58" height="70" rx="4" fill={paper} /><rect x="42" y="10" width="36" height="20" rx="7" fill={ink} /><path d="M39 49l5 5 9-10M39 69l5 5 9-10M39 88h12M61 50h20M61 70h20M61 88h14" stroke={ink} strokeWidth="5" fill="none" strokeLinecap="round" strokeLinejoin="round" /></>,
  // A person with open arms
  t7: <><circle cx="60" cy="60" r="50" fill={ink} /><circle cx="60" cy="33" r="9" fill={paper} /><path d="M32 48l28 6 28-6M60 54v18M60 72L47 95M60 72l13 23" stroke={paper} strokeWidth="9" fill="none" strokeLinecap="round" strokeLinejoin="round" /></>,
  // A shield holding a switch the user controls
  t8: <><path d="M60 8l44 15v34c0 28-19 46-44 55C35 103 16 85 16 57V23z" fill={ink} /><rect x="34" y="44" width="52" height="30" rx="15" fill={paper} /><circle className="art-switch" cx="71" cy="59" r="10" fill={ink} /></>,
};

export default function TopicArt({ topicId, className = '' }: { topicId: string; className?: string }) {
  return <svg className={`art ${className}`} viewBox="0 0 120 120" aria-hidden="true">{ART[topicId] ?? ART.t1}</svg>;
}
