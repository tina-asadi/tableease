import { useEffect, useRef, useState } from 'react';
import { api } from './api.js';
import { iso, toMin } from './lib.js';
import { REDUCED } from './lib.js';

// The next seven calendar days after today, as the prototype shows them.
export function nextDays(n = 7) {
  const d = new Date(); d.setHours(12); const out = [];
  for (let i = 1; i <= n; i++) { const x = new Date(d); x.setDate(d.getDate() + i); out.push({ iso: iso(x), closed: x.getDay() === 1 }); }
  return out;
}

// "Next open evening, N tables free at 7:00 PM" line on the home page.
export function useBestTonight() {
  const [b, setB] = useState(null);
  useEffect(() => {
    let live = true;
    const day = nextDays().find((d) => !d.closed);
    api.slots(day.iso, 2).then((r) => {
      if (!live || !r.open) return;
      let best = null;
      r.slots.forEach((s) => { const n = s.free == null ? null : s.free; if (n != null && (!best || n > best.n)) best = { n, t: toMin(s.time) }; });
      if (best) setB({ ...best, date: day.iso });
    }).catch(() => {});
    return () => { live = false; };
  }, []);
  return b;
}

// Plays a small entrance animation on elements whenever `key` changes.
export function useEnter(refs, key, ms = 600) {
  const first = useRef(true);
  useEffect(() => {
    if (first.current) { first.current = false; return; }
    if (REDUCED) return;
    refs.forEach((r, n) => { const e = r.current; if (e && e.animate) e.animate([{ opacity: 0, transform: 'translateY(16px)' }, { opacity: 1, transform: 'none' }], { duration: ms, delay: n * 60, easing: 'cubic-bezier(.2,.8,.2,1)', fill: 'backwards' }); });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
}
