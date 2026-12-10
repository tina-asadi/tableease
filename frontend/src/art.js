// Drawn parts of the interface (floor plan, table settings, ticket code). They return SVG markup
// built from escaped values, so screens can place them with dangerouslySetInnerHTML.
import { esc, rng } from './lib.js';
import { DISHES, PHOTOS } from './data.js';

export const SUN = '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><circle cx="12" cy="12" r="4.5" fill="currentColor"/><g stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M4.9 19.1L7 17M17 7l2.1-2.1"/></g></svg>';
export const MOON = '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5z" fill="currentColor"/></svg>';

export function plateImg(i) { const d = DISHES[i]; return '<img src="' + PHOTOS[d.photo] + '" alt="' + esc(d.name + d.em) + '" draggable="false">'; }
export const CHEF_SVG = '<svg viewBox="0 0 44 44" aria-hidden="true"><circle cx="22" cy="22" r="21" fill="#241a14" stroke="#e7c77a" stroke-opacity=".6"/><text x="22" y="27" text-anchor="middle" font-family="Fraunces,Georgia,serif" font-size="15" font-style="italic" fill="#e7c77a">EM</text></svg>';

/* realistic table top: wood, linen, ceramic, glass, candle; one setting per guest */
export function tableTop(cap, filled, square, newFrom, vb) {
  const R = cap <= 2 ? 34 : (cap <= 4 ? 42 : 50), cx = 100, cy = 100; let s = '';
  const tw = square ? '<rect x="' + (cx - R - 6) + '" y="' + (cy - R * .8) + '" width="' + (2 * R + 12) + '" height="' + (R * 1.6) + '" rx="7" fill="url(#woodg)" filter="url(#woodf)" stroke="#1b120c" stroke-width="1.5"/>' : '<circle cx="' + cx + '" cy="' + cy + '" r="' + R + '" fill="url(#woodg)" filter="url(#woodf)" stroke="#1b120c" stroke-width="1.5"/>';
  s += (square ? '<rect x="' + (cx - R - 2) + '" y="' + (cy - R * .8 + 6) + '" width="' + (2 * R + 12) + '" height="' + (R * 1.6) + '" rx="9" fill="#000" opacity=".55" filter="url(#soft)"/>' : '<circle cx="' + (cx + 4) + '" cy="' + (cy + 8) + '" r="' + R + '" fill="#000" opacity=".55" filter="url(#soft)"/>');
  const pos = []; for (let k = 0; k < cap; k++) { const a = -Math.PI / 2 + k / cap * Math.PI * 2 + (cap === 2 ? Math.PI / 2 : 0); pos.push(a); }
  pos.forEach((a) => {
    const deg = a * 180 / Math.PI - 90, rc = R + (square ? 15 : 17);
    let x = cx + Math.cos(a) * rc, y = cy + Math.sin(a) * rc;
    if (square) { x = cx + Math.cos(a) * (R * .95 + 14); y = cy + Math.sin(a) * (R * .62 + 14); }
    s += '<g transform="translate(' + x.toFixed(1) + ' ' + y.toFixed(1) + ') rotate(' + deg.toFixed(1) + ')"><rect x="-12" y="-7" width="24" height="15" rx="6" fill="url(#leather)" stroke="#4a382d" stroke-width=".8"/><rect x="-9" y="-6" width="18" height="4" rx="2" fill="#fff" opacity=".07"/></g>';
  });
  s += tw;
  pos.forEach((a, k) => {
    if (k >= filled) return;
    const deg = a * 180 / Math.PI - 90, rr = square ? R * .5 : R * .62, x = cx + Math.cos(a) * rr * (square ? 1.25 : 1), y = cy + Math.sin(a) * rr * (square ? .8 : 1);
    s += '<g transform="translate(' + x.toFixed(1) + ' ' + y.toFixed(1) + ') rotate(' + deg.toFixed(1) + ')"><g class="av' + (k >= newFrom ? ' new' : '') + '">' +
      '<rect x="-27" y="-10" width="8" height="18" rx="1.5" fill="#d9d2c3" transform="rotate(-4 -23 0)"/><rect x="-26" y="-9" width="6" height="16" rx="1" fill="#fff" opacity=".35"/>' +
      '<circle cx="1.5" cy="2.5" r="12" fill="#000" opacity=".35" filter="url(#soft)"/><circle cx="0" cy="0" r="12" fill="url(#plg)" stroke="#b9b1a2" stroke-width=".7"/><circle cx="0" cy="0" r="7.6" fill="none" stroke="#000" stroke-opacity=".12"/><circle cx="-3" cy="-4" r="3" fill="#fff" opacity=".6"/>' +
      '<rect x="-17.4" y="-10" width="1.8" height="17" rx=".9" fill="url(#metal)"/><path d="M17 -10Q19.6 -4 17.8 7L16 7Q15.4 -3 17 -10Z" fill="url(#metal)"/>' +
      '<circle cx="15" cy="-15" r="5.6" fill="#000" opacity=".25" filter="url(#soft)"/><circle cx="14" cy="-16" r="5" fill="#cfe0ee" fill-opacity=".16" stroke="#fff" stroke-opacity=".55" stroke-width=".7"/><circle cx="12.6" cy="-17.4" r="1.4" fill="#fff" opacity=".7"/>' +
      '</g></g>';
  });
  s += '<circle cx="' + cx + '" cy="' + cy + '" r="20" fill="url(#flame)"/><circle cx="' + (cx + 1) + '" cy="' + (cy + 2) + '" r="4.4" fill="#000" opacity=".4" filter="url(#soft)"/><circle cx="' + cx + '" cy="' + cy + '" r="3.6" fill="#efe5d2"/><circle cx="' + cx + '" cy="' + (cy - 1.6) + '" r="1.4" fill="#ffe6a8"/>';
  return '<svg viewBox="' + (vb || '0 0 200 200') + '" role="img" aria-label="Table set for ' + filled + '">' + s + '</svg>';
}
export function settingSVG(t, guests) { return tableTop(t.cap, Math.min(guests, t.cap), t.zone === 'Patio', 99, '0 18 200 164').replace('<svg ', '<svg class="setting" '); }
export function partySVG(n, prevN) { return tableTop(Math.max(Math.min(n, 8), 2), Math.min(n, 8), false, prevN, '22 22 156 156'); }

/* Floor plan with chairs. info(table) -> { cls, picked, pref, act, sub, aria } */
export function floorSVG(tables, info) {
  let g = '<rect class="zone" x="16" y="16" width="262" height="196" rx="14"/><text class="zl" x="30" y="36">WINDOW</text>' +
    '<rect class="zone" x="296" y="16" width="328" height="196" rx="14"/><text class="zl" x="310" y="36">MAIN HALL</text>' +
    '<rect class="zone" x="16" y="232" width="608" height="196" rx="14"/><text class="zl" x="30" y="252">PATIO</text>';
  tables.forEach((t) => {
    const i = info(t), r = t.cap <= 2 ? 24 : (t.cap <= 4 ? 30 : 38), sq = t.zone === 'Patio', cd = (sq ? r * 1.22 : r) + 11;
    let ch = '';
    for (let k = 0; k < t.cap; k++) { const a = k / t.cap * 6.2832 + (t.cap === 2 ? 0 : .4); ch += '<rect class="chair" x="-6.5" y="-4.5" width="13" height="9" rx="3.5" transform="translate(' + (t.x + Math.cos(a) * cd).toFixed(1) + ' ' + (t.y + Math.sin(a) * cd).toFixed(1) + ') rotate(' + (a * 57.296 + 90).toFixed(1) + ')"/>'; }
    const shape = sq ? '<rect class="shape" x="' + (t.x - r) + '" y="' + (t.y - r) + '" width="' + (2 * r) + '" height="' + (2 * r) + '" rx="7"/>' : '<circle class="shape" cx="' + t.x + '" cy="' + t.y + '" r="' + r + '"/>';
    g += '<g class="tb ' + i.cls + (i.picked ? ' picked' : '') + (i.pref ? ' pref' : '') + '" data-act="' + (i.act || '') + '" data-table="' + esc(t.id) + '" ' + (i.act ? 'tabindex="0" role="button"' : 'role="img"') + ' aria-label="' + esc(i.aria) + '">' +
      '<circle class="halo" cx="' + t.x + '" cy="' + t.y + '" r="' + (cd + 10) + '"/>' + ch + shape +
      '<text class="t1" x="' + t.x + '" y="' + (t.y - 2) + '">' + esc(t.id) + '</text><text class="t2" x="' + t.x + '" y="' + (t.y + 11) + '">' + esc(i.sub) + '</text></g>';
  });
  return '<svg class="floor" viewBox="0 0 640 444" role="group" aria-label="Restaurant floor plan">' + g + '</svg>';
}

/* A sample arrival pattern (not a scannable code), seeded from the reservation number */
export function codeSVG(seed) {
  let h = 0; for (let i = 0; i < seed.length; i++) h = (h * 31 + seed.charCodeAt(i)) | 0; const r = rng(h), N = 21; let c = '';
  const finder = (x, y) => '<rect x="' + x + '" y="' + y + '" width="7" height="7" fill="currentColor"/><rect x="' + (x + 1) + '" y="' + (y + 1) + '" width="5" height="5" fill="#e9dcc3"/><rect x="' + (x + 2) + '" y="' + (y + 2) + '" width="3" height="3" fill="currentColor"/>';
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const inF = (x < 8 && y < 8) || (x > 12 && y < 8) || (x < 8 && y > 12); if (!inF && r() < .5) c += '<rect x="' + x + '" y="' + y + '" width="1" height="1" fill="currentColor"/>'; }
  return '<svg class="code" viewBox="0 0 21 21" role="img" aria-label="Sample arrival code pattern">' + c + finder(0, 0) + finder(14, 0) + finder(0, 14) + '</svg>';
}
export function calLink(r, addr) {
  const d = r.date.replace(/-/g, ''), f = (t) => t.slice(0, 2) + t.slice(3, 5) + '00';
  return 'https://calendar.google.com/calendar/render?action=TEMPLATE&text=' + encodeURIComponent('Dinner at Terracotta Table') + '&dates=' + d + 'T' + f(r.start_time) + '/' + d + 'T' + f(r.end_time) + '&details=' + encodeURIComponent('Reservation ' + r.reference + ', table ' + r.table_code + ', ' + r.party_size + ' guests') + '&location=' + encodeURIComponent(addr);
}
