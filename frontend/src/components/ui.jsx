import { useEffect } from 'react';
import { go } from '../router.js';
import { LEVELS } from '../util.js';

export const Notice = ({ kind = 'error', children }) => children ? <p className={`notice ${kind}`} role={kind === 'error' ? 'alert' : 'status'}>{children}</p> : null;

export function Field({ label, error, children }) {
  return <label className="field"><span>{label}</span>{children}{error && <em className="ferr">{error}</em>}</label>;
}

export const Level = ({ level }) => <span className={`level ${level}`}><i />{LEVELS[level] || level}</span>;

export const Badge = ({ status }) => <span className={`badge st-${status}`}>{status === 'NO_SHOW' ? 'No-show' : status[0] + status.slice(1).toLowerCase()}</span>;

export function Link({ to, children, className }) {
  return <a className={className} href={`#${to}`}>{children}</a>;
}

// Redirects visitors who may not see a page.
export function Guard({ ok, ready, to = '/sign-in', children }) {
  useEffect(() => { if (ready && !ok) go(to); }, [ok, ready, to]);
  if (!ready) return <p className="muted">Loading…</p>;
  return ok ? children : null;
}

// Floor plan: coordinates come from the API (table.x, table.y). Available tables can be chosen.
const SIZE = { 2: [58, 40], 4: [76, 48], 6: [104, 52] };
export function FloorPlan({ tables, freeIds, selected, onPick }) {
  return (
    <div className="scroll plan-wrap" tabIndex={0} aria-label="Floor plan, scrolls sideways on small screens">
    <svg className="plan" viewBox="0 0 640 400" role="group" aria-label="Floor plan">
      <rect x="10" y="10" width="270" height="215" rx="14" className="zone" />
      <rect x="300" y="10" width="330" height="215" rx="14" className="zone" />
      <rect x="10" y="245" width="620" height="145" rx="14" className="zone" />
      <text x="24" y="32" className="zl">WINDOW</text>
      <text x="314" y="32" className="zl">MAIN HALL</text>
      <text x="24" y="267" className="zl">PATIO</text>
      {tables.filter((t) => t.is_active).map((t) => {
        const [w, h] = SIZE[t.capacity] || SIZE[4];
        const free = freeIds ? freeIds.has(t.id) : true;
        const sel = selected === t.code;
        const interactive = free && !!onPick;
        const act = () => interactive && onPick(t);
        const name = `Table ${t.code}, seats ${t.capacity}, ${t.zone}${onPick ? (free ? ', available' : ', not available') : ''}${sel ? ', selected' : ''}`;
        const cls = `tbl ${free ? 'free' : 'taken'} ${sel ? 'sel' : ''} ${interactive ? 'pick' : ''}`;
        return (
          <g key={t.id} className={cls} aria-label={name}
             {...(onPick
               ? { role: 'button', tabIndex: interactive ? 0 : -1, 'aria-pressed': sel, 'aria-disabled': !free,
                   onClick: act, onKeyDown: (e) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), act()) }
               : { role: 'img' })}>
            <rect x={t.x - w / 2} y={t.y - h / 2} width={w} height={h} rx="10" />
            <text x={t.x} y={t.y - 2} textAnchor="middle">{t.code}</text>
            <text x={t.x} y={t.y + 13} textAnchor="middle" className="cap">{t.capacity} seats</text>
          </g>
        );
      })}
    </svg>
    </div>
  );
}
