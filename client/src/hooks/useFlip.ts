import { useLayoutEffect, useRef } from 'react';

/**
 * Slides [data-flip] children from their old place to their new one when a render moves them,
 * so the learner can see what the dashboard rearranged. The returned ref's element must be positioned.
 */
export function useFlip<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const previous = useRef(new Map<string, number>());

  useLayoutEffect(() => {
    if (!ref.current) return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const next = new Map<string, number>();
    ref.current.querySelectorAll<HTMLElement>('[data-flip]').forEach((el) => {
      const id = el.dataset.flip!;
      const top = el.offsetTop; // ignores transforms, so an animation in progress cannot skew it
      const before = previous.current.get(id);
      next.set(id, top);
      if (!reduced && before !== undefined && before !== top) {
        el.animate([{ transform: `translateY(${before - top}px)` }, { transform: 'none' }], {
          duration: 480, easing: 'cubic-bezier(.2,.9,.25,1)',
        });
      }
    });
    previous.current = next;
  });

  return ref;
}
