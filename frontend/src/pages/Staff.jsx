import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { api } from '../api.js';
import { useAuth } from '../auth.jsx';
import { useToast } from '../app-context.jsx';
import { go } from '../router.js';
import { SPOTS, TAGLBL } from '../data.js';
import { floorSVG } from '../art.js';
import { DUR, cap1, fmtD, fmtT, iso, mmss, normTable, toHHMM, toMin } from '../lib.js';

const BLOCKING = ['PENDING', 'CONFIRMED', 'SEATED', 'HOLD'];
const UPCOMING = ['PENDING', 'CONFIRMED', 'HOLD'];
const STIMES = []; for (let m = 17 * 60; m <= 21 * 60; m += 30) STIMES.push(m);
const SLOTS = []; for (let m = 17 * 60; m <= 20 * 60 + 30; m += 30) SLOTS.push(m);
const TAGS_ALL = ['window', 'quiet', 'accessible', 'booth', 'patio'];
const STAFF_DAYS = (() => { const d = new Date(); d.setHours(12); const out = []; for (let i = 0; i < 7; i++) { const x = new Date(d); x.setDate(d.getDate() + i); out.push({ iso: iso(x), closed: x.getDay() === 1 }); } return out; })();
const todayISO = () => iso(new Date());
const prep = (r) => ({ ...r, start: toMin(r.start_time), end: toMin(r.end_time) });

function useStaffData() {
  const [data, setData] = useState({ tables: [], all: [], blocks: [], wait: [] });
  const [loaded, setLoaded] = useState(false);
  const [err, setErr] = useState('');
  const load = useCallback(async () => {
    try {
      const [t, all, blocks, wait] = await Promise.all([api.tables(), api.allBookings({}), api.blocked(), api.waitlist()]);
      setData({ tables: t.map(normTable), all: all.map(prep), blocks, wait }); setErr(''); setLoaded(true);
    } catch (e) { setErr(e.message); }
  }, []);
  useEffect(() => { load(); const t = setInterval(load, 20000); return () => clearInterval(t); }, [load]);
  return { ...data, loaded, err, load };
}

function tStatus(t, date, T, all, blocks) {
  if (blocks.some((b) => b.table === t.pk && b.date === date)) return { cls: 'blocked', label: 'Blocked', sub: 'blocked' };
  const day = all.filter((r) => r.table === t.pk && r.date === date && BLOCKING.includes(r.status));
  const r = day.find((x) => x.start <= T && T < x.end);
  if (r) {
    const last = r.customer_name.split(' ').slice(-1)[0];
    if (r.status === 'SEATED') return { cls: 'seated', label: 'Seated', sub: last, r };
    if (r.status === 'HOLD') return { cls: 'hold', label: 'Hold', sub: 'hold', r };
    return { cls: 'res', label: 'Reserved', sub: last, r };
  }
  const soon = day.find((x) => x.start > T && x.start <= T + 30);
  if (soon) return { cls: 'soon', label: 'Arriving soon', sub: soon.customer_name.split(' ').slice(-1)[0], r: soon };
  return { cls: 'free', label: 'Available', sub: t.cap + ' seats' };
}

export default function Staff() {
  const { user, ready, isStaff, signOut } = useAuth();
  if (!ready) return <p className="busyline">Loading…</p>;
  if (!isStaff) {
    const out = !user;
    return (
      <div className="login card" role="alert"><span className="label">{out ? 'Sign in required' : 'Staff only'}</span><h2>{out ? 'The staff area is private' : 'Your account cannot open this page'}</h2>
        <p className="muted" style={{ margin: 0 }}>{out ? 'Sign in with a staff account to see the live floor, reservations, customers and insights.' : 'You are signed in as a guest (' + ([user.first_name, user.last_name].join(' ').trim() || user.username) + '). Staff pages need a staff account.'}</p>
        <div className="row"><button type="button" className="btn primary" onClick={async () => { if (!out) await signOut(); go('/sign-in'); }}>{out ? 'Sign in' : 'Sign in as staff'}</button><button type="button" className="btn" onClick={() => go('/reserve')}>Back to reserving</button></div></div>
    );
  }
  return <StaffArea />;
}

function StaffArea() {
  const toast = useToast();
  const d = useStaffData();
  const [tab, setTab] = useState('floor');
  const [date, setDate] = useState(() => (STAFF_DAYS.find((x) => !x.closed) || STAFF_DAYS[0]).iso);
  const [time, setTime] = useState(19 * 60);
  const [msg, setMsg] = useState('');
  const act = useCallback(async (fn, okMsg) => {
    try { await fn(); if (okMsg) toast(okMsg); await d.load(); return true; } catch (e) { toast(e.message); return false; }
  }, [d, toast]);

  const dr = useMemo(() => d.all.filter((r) => r.date === date && r.status !== 'HOLD').sort((a, b) => a.start - b.start || a.table_code.localeCompare(b.table_code)), [d.all, date]);
  const active = dr.filter((r) => ['PENDING', 'CONFIRMED', 'SEATED'].includes(r.status));
  const activeTables = d.tables.filter((t) => t.active);
  const freeNow = activeTables.filter((t) => tStatus(t, date, time, d.all, d.blocks).cls === 'free').length;
  const waiting = d.wait.filter((e) => e.date === date && (e.status === 'WAITING' || e.status === 'OFFERED')).length;
  const upcoming = d.all.filter((r) => r.date > date && ['PENDING', 'CONFIRMED'].includes(r.status)).length;
  const ctx = { ...d, date, time, setTime, dr, activeTables, act, setMsg, msg, toast };
  const TABS = [['floor', 'Live floor'], ['res', 'Reservations'], ['cust', 'Customers'], ['tbl', 'Tables'], ['avl', 'Opening hours'], ['ins', 'Insights']];

  return (
    <div className="stack">
      <div className="sec" style={{ margin: 0 }}><span className="label">Date</span>
        <div className="row" role="group" aria-label="Date">{STAFF_DAYS.map((x) => <button key={x.iso} type="button" className="chip" aria-pressed={date === x.iso} disabled={x.closed} onClick={() => { setDate(x.iso); }}>{fmtD(x.iso, { weekday: 'short', day: 'numeric' })}{x.closed ? ' · Closed' : ''}</button>)}</div></div>
      {d.err && <p className="banner warn" role="alert">{d.err}</p>}
      <div className="kpis">
        <div className="kpi"><b>{active.length}</b><span>Reservations on {fmtD(date, { weekday: 'short', month: 'short', day: 'numeric' })}</span></div>
        <div className="kpi"><b>{upcoming}</b><span>Upcoming after this date</span></div>
        <div className="kpi"><b>{freeNow}</b><span>Tables free at {fmtT(time)}</span></div>
        <div className="kpi"><b>{waiting}</b><span>On the waitlist</span></div>
        <div className="kpi"><b>{dr.filter((r) => r.status === 'CANCELLED').length}</b><span>Cancelled</span></div>
      </div>
      <div className="tabs" role="tablist">{TABS.map(([k, l]) => <button key={k} role="tab" aria-selected={tab === k} onClick={() => { setTab(k); setMsg(''); }}>{l}</button>)}</div>
      {!d.loaded && !d.err ? <p className="busyline">Loading the restaurant…</p> : (
        tab === 'floor' ? <Floor {...ctx} /> : tab === 'res' ? <Res {...ctx} /> : tab === 'cust' ? <Cust {...ctx} /> : tab === 'tbl' ? <Tbl {...ctx} /> : tab === 'avl' ? <Hours {...ctx} /> : <Ins {...ctx} />
      )}
    </div>
  );
}

const pillCls = (s) => (s === 'free' ? 'confirmed' : (s === 'seated' ? 'seated' : (s === 'blocked' ? 'cancelled' : 'pending')));

function Floor({ tables, all, blocks, wait, date, time, setTime, dr, activeTables, act }) {
  const [sel, setSel] = useState(null);
  const [now, setNow] = useState(Date.now());
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(t); }, []);
  const svg = floorSVG(activeTables, (t) => { const s = tStatus(t, date, time, all, blocks); return { cls: s.cls, picked: sel === t.id, act: 'stable', sub: s.sub, aria: 'Table ' + t.id + ', seats ' + t.cap + ', ' + s.label + (s.r ? ', ' + s.r.customer_name : '') }; });
  const total = activeTables.reduce((a, t) => a + t.cap, 0);
  const used = activeTables.filter((t) => tStatus(t, date, time, all, blocks).cls !== 'free').reduce((a, t) => a + t.cap, 0), pct = total ? Math.round(used / total * 100) : 0;
  const onClick = (e) => { const g = e.target.closest && e.target.closest('g.tb[data-act="stable"]'); if (g) setSel(g.dataset.table); };
  const onKey = (e) => { if ((e.key === 'Enter' || e.key === ' ') && e.target.closest && e.target.closest('g.tb[data-act="stable"]')) { e.preventDefault(); onClick(e); } };
  const arrivals = dr.filter((r) => ['PENDING', 'CONFIRMED'].includes(r.status) && r.start >= time).slice(0, 4);
  const wl = wait.filter((e) => e.date === date);
  const t = sel && activeTables.find((x) => x.id === sel);
  let detail;
  if (t) {
    const s = tStatus(t, date, time, all, blocks), r = s.r, block = blocks.find((b) => b.table === t.pk && b.date === date);
    detail = (
      <div className="card">
        <div className="row" style={{ justifyContent: 'space-between' }}><h3>Table {t.id} · seats {t.cap}</h3><span className={'pill st-' + pillCls(s.cls)}>{s.label} at {fmtT(time)}</span></div>
        {r && r.status !== 'HOLD'
          ? <dl className="kv" style={{ marginTop: 12 }}><dt>Guest</dt><dd>{r.customer_name}</dd><dt>Time</dt><dd>{fmtT(r.start)} to {fmtT(r.end)}</dd><dt>Party</dt><dd>{r.party_size}</dd><dt>Reservation</dt><dd>{r.reference}</dd><dt>Occasion</dt><dd>{r.occasion}</dd>{r.notes ? <><dt>Dietary / request</dt><dd className="flag">{r.notes}</dd></> : null}<dt>Contact</dt><dd>{r.phone || r.email || 'None'}</dd></dl>
          : <p className="muted small" style={{ marginTop: 10 }}>{r ? 'Held for a waitlist guest.' : 'No booking covers this time.'}</p>}
        <div className="acts" style={{ marginTop: 14 }}>
          {r && r.status !== 'HOLD' && <>
            {r.status === 'PENDING' && <button className="btn small" onClick={() => act(() => api.setStatus(r.id, 'CONFIRMED'), 'Reservation confirmed.')}>Confirm</button>}
            {r.status === 'SEATED' ? <button className="btn small" onClick={() => act(() => api.setStatus(r.id, 'COMPLETED'), 'Marked completed.')}>Mark completed</button>
              : r.status === 'CONFIRMED' && <button className="btn small primary" onClick={() => act(() => api.setStatus(r.id, 'SEATED'), r.customer_name + ' seated at table ' + r.table_code + '.')}>Mark seated</button>}
            {r.status === 'CONFIRMED' && <button className="btn small" onClick={() => act(() => api.setStatus(r.id, 'NO_SHOW'), 'Marked as a no-show. The table is released.')}>No-show</button>}
            {['PENDING', 'CONFIRMED'].includes(r.status) && <button className="btn small" onClick={() => act(() => api.setStatus(r.id, 'CANCELLED'), 'Booking cancelled. The table is released.')}>Cancel booking</button>}
          </>}
          {r && r.status === 'HOLD' && <button className="btn small" onClick={() => act(() => api.setStatus(r.id, 'CANCELLED'), 'Hold released.')}>Release hold</button>}
          {!r && <button className="btn small" onClick={() => act(() => (block ? api.unblock(block.id) : api.block({ table: t.pk, date, reason: 'Blocked by staff' })), block ? 'Table unblocked.' : 'Table blocked for the day.')}>{block ? 'Unblock table' : 'Block table for the day'}</button>}
        </div>
      </div>
    );
  } else detail = <div className="card"><p className="muted">Select a table on the floor plan to see the booking and take action.</p></div>;

  const holdFor = (e) => all.find((r) => r.status === 'HOLD' && r.date === e.date && r.email.toLowerCase() === e.email.toLowerCase() && r.start === toMin(e.time));
  return (
    <div className="cols staff">
      <div className="stack">
        <div className="card">
          <div className="row" style={{ justifyContent: 'space-between' }}><h3>Live floor</h3></div>
          <div className="sec"><span className="label">Service time</span><div className="row" role="group" aria-label="Service time">{STIMES.map((m) => <button key={m} type="button" className="chip" aria-pressed={time === m} onClick={() => setTime(m)}>{fmtT(m)}</button>)}</div></div>
          <div className="sec"><div onClick={onClick} onKeyDown={onKey} dangerouslySetInnerHTML={{ __html: svg }} />
            <div className="legend"><span><i style={{ background: 'var(--green)' }} />Available</span><span><i style={{ background: 'var(--accent)' }} />Reserved</span><span><i style={{ background: 'var(--burgundy)' }} />Seated</span><span><i style={{ background: 'var(--amber)' }} />Arriving soon / hold</span><span><i style={{ background: 'var(--grey)' }} />Blocked</span></div></div>
        </div>
        {detail}
      </div>
      <div className="stack">
        <div className="card"><h3>Next arrivals</h3><div style={{ marginTop: 8 }}>{arrivals.length ? arrivals.map((r) => <div className="item" key={r.id}><b>{fmtT(r.start)} · {r.customer_name} ({r.party_size}) · {r.table_code}</b><small>{r.occasion}{r.notes ? <> · <span className="flag">{r.notes}</span></> : null}</small></div>) : <p className="muted small">No more arrivals at or after {fmtT(time)}.</p>}</div></div>
        <div className="card"><h3>Waitlist</h3><div style={{ marginTop: 8 }}>{wl.length ? wl.map((e) => { const hr = holdFor(e); return (
          <div className="item" key={e.id}><b>{fmtT(toMin(e.time))} · {e.name} ({e.party_size})</b>
            <small>{e.status === 'OFFERED' ? 'Offered table ' + (hr ? hr.table_code : '') + (hr && hr.hold_until ? ', hold ' + mmss(new Date(hr.hold_until).getTime() - now) : '') : cap1(e.status)}</small>
            {e.status === 'OFFERED' && hr && <div className="acts" style={{ marginTop: 6 }}><button className="btn small" onClick={() => act(() => api.setStatus(hr.id, 'CANCELLED'), 'Hold released. The next waiting party is offered the table.')}>Release hold</button></div>}</div>); }) : <p className="muted small">Nobody is waiting on this date.</p>}</div></div>
        <div className="card"><h3>Occupancy at {fmtT(time)}</h3><div className="row" style={{ justifyContent: 'space-between', marginTop: 10 }}><span className="muted small">{used} of {total} seats taken</span><b>{pct}%</b></div><div className="meter" style={{ marginTop: 8 }} role="img" aria-label={pct + ' percent occupancy'}><i style={{ width: pct + '%' }} /></div></div>
      </div>
    </div>
  );
}

function Res({ dr, date, act, activeTables }) {
  const toast = useToast();
  const [q, setQ] = useState('');
  const [filter, setFilter] = useState('ALL');
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ name: '', party: 2, time: SLOTS[0] });
  const [err, setErr] = useState('');
  const query = q.trim().toLowerCase();
  const rows = dr.filter((r) => (filter === 'ALL' || r.status === filter) && (!query || r.customer_name.toLowerCase().includes(query) || r.reference.toLowerCase().includes(query)));
  async function save(e) {
    e.preventDefault(); setErr('');
    const party = Math.max(1, Math.min(6, parseInt(form.party, 10) || 2)), name = form.name.trim() || 'Walk-in guest';
    try {
      const r = await api.tablesFor(date, party, toHHMM(+form.time));
      const c = r.tables.slice().sort((a, b) => a.capacity - b.capacity)[0];
      if (!c) { setErr('Conflict: no table for ' + party + ' is free at ' + fmtT(+form.time) + ' on this date. Choose another time.'); return; }
      await act(() => api.walkIn({ date, time: toHHMM(+form.time), party_size: party, customer_name: name, phone: '', email: '', table: c.code }), 'Reservation saved at table ' + c.code + '.');
      setOpen(false); setForm({ name: '', party: 2, time: SLOTS[0] });
    } catch (x) { setErr(x.message); }
  }
  void toast; void activeTables;
  const lbl = { PENDING: 'Pending', CONFIRMED: 'Confirmed', SEATED: 'Seated', COMPLETED: 'Completed', CANCELLED: 'Cancelled', NO_SHOW: 'No-show' };
  return (
    <div className="card">
      <div className="row" style={{ justifyContent: 'space-between' }}><h3>Reservations · {fmtD(date)}</h3><button className="btn primary small" onClick={() => { setOpen(!open); setErr(''); }}>{open ? 'Close form' : '+ New reservation'}</button></div>
      {open && (
        <form id="newform" className="form2" style={{ marginTop: 14 }} noValidate onSubmit={save}>
          <div className="field"><label htmlFor="n-name">Guest name</label><input id="n-name" placeholder="Walk-in or phone guest" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
          <div className="field"><label htmlFor="n-party">Party size</label><input id="n-party" type="number" min="1" max="6" value={form.party} onChange={(e) => setForm({ ...form, party: e.target.value })} /></div>
          <div className="field"><label htmlFor="n-time">Time</label><select id="n-time" value={form.time} onChange={(e) => setForm({ ...form, time: e.target.value })}>{SLOTS.map((s) => <option key={s} value={s}>{fmtT(s)}</option>)}</select></div>
          <div className="field" style={{ justifyContent: 'flex-end' }}><button className="btn primary" type="submit">Save reservation</button></div>
          {err && <p className="err wide" role="alert" style={{ color: 'var(--burgundy)', fontWeight: 600, gridColumn: '1/-1' }}>{err}</p>}
        </form>
      )}
      <div className="row" style={{ marginTop: 14 }}>
        <div className="field" style={{ flex: 1, minWidth: 180 }}><label htmlFor="q">Search name or reservation number</label><input id="q" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search" /></div>
        <div className="field" style={{ minWidth: 160 }}><label htmlFor="flt">Status</label><select id="flt" value={filter} onChange={(e) => setFilter(e.target.value)}><option value="ALL">All statuses</option>{Object.keys(lbl).map((s) => <option key={s} value={s}>{cap1(s)}</option>)}</select></div>
      </div>
      <div className="scroll" style={{ marginTop: 12 }}><table className="list"><thead><tr><th>Time</th><th>Guest</th><th>Party</th><th>Table</th><th>Status</th><th>Source</th><th>Actions</th></tr></thead><tbody>
        {rows.length ? rows.map((r) => (
          <tr key={r.id}><td>{fmtT(r.start)}</td><td><b>{r.customer_name}</b><br /><span className="muted small">{r.reference}</span></td><td>{r.party_size}</td><td>{r.table_code}</td>
            <td><span className={'pill st-' + r.status.toLowerCase()}>{lbl[r.status]}</span></td><td className="small">{r.source}</td>
            <td><div className="acts">
              {r.status === 'PENDING' && <button className="btn small" onClick={() => act(() => api.setStatus(r.id, 'CONFIRMED'), 'Reservation confirmed.')}>Confirm</button>}
              {r.status === 'CONFIRMED' && <button className="btn small" onClick={() => act(() => api.setStatus(r.id, 'SEATED'), r.customer_name + ' seated at table ' + r.table_code + '.')}>Seat</button>}
              {r.status === 'SEATED' && <button className="btn small" onClick={() => act(() => api.setStatus(r.id, 'COMPLETED'), 'Marked completed.')}>Complete</button>}
              {r.status === 'CONFIRMED' && <button className="btn small" onClick={() => act(() => api.setStatus(r.id, 'NO_SHOW'), 'Marked as a no-show. The table is released.')}>No-show</button>}
              {['PENDING', 'CONFIRMED'].includes(r.status) && <button className="btn small" onClick={() => act(() => api.setStatus(r.id, 'CANCELLED'), 'Booking cancelled. The table is released.')}>Cancel</button>}
            </div></td></tr>
        )) : <tr><td colSpan={7} className="muted">No reservations match.</td></tr>}
      </tbody></table></div>
    </div>
  );
}

function Cust({ all }) {
  const [q, setQ] = useState('');
  const [rows, setRows] = useState(null);
  const [sel, setSel] = useState(null);
  const [err, setErr] = useState('');
  useEffect(() => { const t = setTimeout(() => api.customers(q.trim()).then((r) => { setRows(r); setErr(''); }).catch((e) => setErr(e.message)), 200); return () => clearTimeout(t); }, [q, all]);
  const today = todayISO();
  const mine = (email) => all.filter((r) => r.status !== 'HOLD' && r.email.toLowerCase() === email.toLowerCase()).sort((a, b) => a.date.localeCompare(b.date) || a.start - b.start);
  const selected = sel && rows && rows.find((c) => c.email === sel);
  return (
    <div className="card">
      <div className="row" style={{ justifyContent: 'space-between' }}><h3>Customers</h3><span className="muted small">{rows ? rows.length : 0} guests on record</span></div>
      <div className="field" style={{ marginTop: 12, maxWidth: 420 }}><label htmlFor="cq">Search name or email</label><input id="cq" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search" /></div>
      {err && <p className="banner warn" role="alert">{err}</p>}
      <div className="scroll" style={{ marginTop: 12 }}><table className="list"><thead><tr><th>Guest</th><th>Contact</th><th>Bookings</th><th>Next booking</th><th>Cancelled</th><th>No-shows</th><th /></tr></thead><tbody>
        {rows && rows.length ? rows.slice(0, 60).map((c) => { const next = mine(c.email).find((r) => ['PENDING', 'CONFIRMED'].includes(r.status) && r.date >= today); return (
          <tr key={c.email}><td><b>{c.name}</b></td><td className="small">{c.email}<br />{c.contact_phone || ''}</td><td>{c.bookings}</td><td>{next ? fmtD(next.date) + ', ' + fmtT(next.start) : <span className="muted">None</span>}</td><td>{c.cancelled}</td><td>{c.no_shows}</td><td><button type="button" className="btn small" onClick={() => setSel(c.email)}>History</button></td></tr>); })
          : <tr><td colSpan={7} className="muted">{rows ? 'No customers match.' : 'Loading…'}</td></tr>}
      </tbody></table></div>
      {selected && (
        <div className="card" style={{ marginTop: 14 }}>
          <div className="row" style={{ justifyContent: 'space-between' }}><h3>{selected.name}</h3><button type="button" className="btn small" onClick={() => setSel(null)}>Close</button></div>
          <p className="muted small" style={{ margin: '4px 0 10px' }}>{selected.email}{selected.contact_phone ? ' · ' + selected.contact_phone : ''} · {selected.bookings} bookings</p>
          <ul className="hist" style={{ listStyle: 'none', margin: 0, padding: 0, display: 'grid', gap: 6 }}>{mine(selected.email).map((r) => <li className="item" key={r.id}><b>{fmtD(r.date)} · {fmtT(r.start)} · table {r.table_code} · party of {r.party_size}</b><small>{r.reference} · {cap1(r.status)}{r.notes ? ' · ' + r.notes : ''}</small></li>)}</ul>
        </div>
      )}
    </div>
  );
}

function Tbl({ tables, all, act, msg, setMsg }) {
  const [warn, setWarn] = useState(null);
  const [f, setF] = useState({ zone: 'Window', cap: 4, tags: [] });
  const today = todayISO();
  const upcoming = (t) => all.filter((r) => r.table === t.pk && UPCOMING.includes(r.status) && r.date >= today);
  const activeT = tables.filter((t) => t.active), off = tables.filter((t) => !t.active);
  const total = activeT.reduce((a, t) => a + t.cap, 0);
  async function setSeats(t, cap) {
    if (cap === t.cap) return;
    const bad = cap < t.cap ? upcoming(t).filter((r) => r.party_size > cap) : [];
    if (bad.length) { setMsg('Table ' + t.id + ' cannot drop to ' + cap + ' seats: ' + bad.length + ' upcoming booking' + (bad.length > 1 ? 's need' : ' needs') + ' more (for example ' + bad[0].customer_name + ', party of ' + bad[0].party_size + '). Move or cancel them first.'); return; }
    if (await act(() => api.saveTable(t.pk, { capacity: cap }))) setMsg('Table ' + t.id + ' now seats ' + cap + '.');
  }
  async function deactivate(t, force) {
    if (activeT.length <= 1) { setMsg('Keep at least one active table.'); return; }
    const aff = upcoming(t);
    if (aff.length && !force) { setWarn({ t, list: aff.slice(0, 6).map((r) => r.customer_name + ', ' + fmtD(r.date) + ' at ' + fmtT(r.start)), n: aff.length }); return; }
    setWarn(null);
    if (await act(() => api.saveTable(t.pk, { is_active: false }))) setMsg('Table ' + t.id + ' is deactivated and hidden from new bookings.' + (aff.length ? ' Its ' + aff.length + ' existing booking' + (aff.length > 1 ? 's were' : ' was') + ' kept. Move or cancel them under Reservations.' : ''));
  }
  async function add(e) {
    e.preventDefault(); setMsg('');
    const spot = (SPOTS[f.zone] || []).find((p) => tables.every((t) => Math.hypot(t.x - p[0], t.y - p[1]) > 70));
    if (!spot) { setMsg('There is no free space left in the ' + f.zone.toLowerCase() + ' on the floor plan. Deactivate or move a table first.'); return; }
    const L = { 'Window': 'W', 'Main hall': 'M', 'Patio': 'P' }[f.zone]; let n = 1; while (tables.some((t) => t.id === L + n)) n++;
    const tags = f.tags.slice(); if (f.zone === 'Window' && !tags.includes('window')) tags.push('window'); if (f.zone === 'Patio' && !tags.includes('patio')) tags.push('patio');
    if (await act(() => api.saveTable(null, { code: L + n, capacity: +f.cap, zone: f.zone, tags, x: spot[0], y: spot[1], is_active: true }))) setMsg('Table ' + L + n + ' added to the ' + f.zone.toLowerCase() + ', seats ' + f.cap + '. It is bookable now.');
  }
  const seatOpts = (t) => [2, 4, 6].concat([2, 4, 6].includes(t.cap) ? [] : [t.cap]);
  return (
    <div className="card">
      <div className="row" style={{ justifyContent: 'space-between' }}><h3>Table management</h3><span className="muted small">{activeT.length} active · {total} seats</span></div>
      {warn && (
        <div className="warnbox" role="alert"><b>Table {warn.t.id} has {warn.n} upcoming booking{warn.n > 1 ? 's' : ''}:</b>
          <ul style={{ margin: 0, paddingLeft: 20 }}>{warn.list.map((x) => <li key={x}>{x}</li>)}{warn.n > warn.list.length ? <li>and {warn.n - warn.list.length} more</li> : null}</ul>
          <span>Deactivating hides the table from new bookings. These bookings stay and must be moved or cancelled by hand.</span>
          <div className="row"><button type="button" className="btn primary small" onClick={() => deactivate(warn.t, true)}>Deactivate anyway</button><button type="button" className="btn small" onClick={() => setWarn(null)}>Keep as it is</button></div></div>
      )}
      {msg && <p className="okmsg" role="status">{msg}</p>}
      <div className="scroll" style={{ marginTop: 12 }}><table className="list"><thead><tr><th>Table</th><th>Zone</th><th>Capacity</th><th>Features</th><th>Upcoming</th><th /></tr></thead><tbody>
        {activeT.slice().sort((a, b) => a.id.localeCompare(b.id)).map((t) => (
          <tr key={t.pk}><td><b>{t.id}</b></td><td>{t.zone}</td>
            <td><select aria-label={'Seats at table ' + t.id} value={t.cap} onChange={(e) => { setMsg(''); setSeats(t, +e.target.value); }}>{seatOpts(t).map((c) => <option key={c} value={c}>{c} seats</option>)}</select></td>
            <td className="small">{t.tags.map((x) => TAGLBL[x] || x).join(', ') || 'None'}</td><td>{upcoming(t).length}</td>
            <td><button type="button" className="btn small" onClick={() => { setMsg(''); deactivate(t, false); }}>Deactivate</button></td></tr>
        ))}
      </tbody></table></div>
      {off.length > 0 && <><h3 style={{ marginTop: 18 }}>Deactivated tables</h3><div className="row">{off.map((t) => <span key={t.pk} className="row"><span className="pill st-cancelled">{t.id} · {t.cap} seats</span><button type="button" className="btn small" onClick={async () => { if (await act(() => api.saveTable(t.pk, { is_active: true }))) setMsg('Table ' + t.id + ' is active again.'); }}>Reactivate {t.id}</button></span>)}</div></>}
      <h3 style={{ marginTop: 18 }}>Add a table</h3>
      <form id="tblform" className="form2" style={{ marginTop: 12 }} noValidate onSubmit={add}>
        <div className="field"><label htmlFor="t-zone">Zone</label><select id="t-zone" value={f.zone} onChange={(e) => setF({ ...f, zone: e.target.value })}><option>Window</option><option>Main hall</option><option>Patio</option></select></div>
        <div className="field"><label htmlFor="t-cap">Seats</label><select id="t-cap" value={f.cap} onChange={(e) => setF({ ...f, cap: e.target.value })}><option value="2">2 seats</option><option value="4">4 seats</option><option value="6">6 seats</option></select></div>
        <fieldset className="field wide" style={{ border: 0, padding: 0, margin: 0, gridColumn: '1/-1' }}><legend className="label" style={{ padding: '0 0 6px' }}>Features</legend>
          <div className="row">{TAGS_ALL.map((x) => <label className="chk" key={x}><input type="checkbox" checked={f.tags.includes(x)} onChange={(e) => setF({ ...f, tags: e.target.checked ? f.tags.concat(x) : f.tags.filter((y) => y !== x) })} /> {TAGLBL[x]}</label>)}</div></fieldset>
        <div className="field" style={{ justifyContent: 'flex-end' }}><button className="btn primary" type="submit">Add table</button></div>
      </form>
    </div>
  );
}

function Hours({ all, blocks, tables }) {
  const dayCount = (iso1) => all.filter((r) => r.date === iso1 && UPCOMING.includes(r.status)).length;
  const blockedOn = (iso1) => blocks.filter((b) => b.date === iso1);
  return (
    <div className="card">
      <h3>Opening hours</h3>
      <p className="muted small" style={{ margin: '4px 0 0' }}>Guests can book every 30 minutes from the first to the last seating, Tuesday to Sunday. In this version the hours are fixed in the server settings (<code>RESTAURANT</code> values in the Django settings), so they are shown here but not edited.</p>
      <dl className="kv" style={{ marginTop: 12 }}><dt>First seating</dt><dd>{fmtT(SLOTS[0])}</dd><dt>Last seating</dt><dd>{fmtT(SLOTS[SLOTS.length - 1])}</dd><dt>Dinner length</dt><dd>{DUR} minutes</dd><dt>Closed</dt><dd>Mondays</dd></dl>
      <h3 style={{ marginTop: 20 }}>The next 7 days</h3>
      <p className="muted small" style={{ margin: '4px 0 10px' }}>Bookings on each day. To keep a table free on one day, block it on the Live floor tab.</p>
      <div className="stack" style={{ gap: 8 }}>{STAFF_DAYS.map((d) => { const n = dayCount(d.iso), b = blockedOn(d.iso).length; return (
        <div className="dayrow" key={d.iso}><span><b>{fmtD(d.iso, { weekday: 'long', month: 'short', day: 'numeric' })}</b><br /><small>{d.closed ? 'Closed (Monday)' : n + ' booking' + (n === 1 ? '' : 's') + (b ? ' · ' + b + ' table' + (b > 1 ? 's' : '') + ' blocked' : '')}</small></span></div>); })}</div>
      <p className="muted small" style={{ marginTop: 12 }}>{tables.filter((t) => t.active).length} tables are active.</p>
    </div>
  );
}

function Ins({ all, wait, tables, date }) {
  const [api2, setApi2] = useState(null);
  useEffect(() => { api.insights(date).then(setApi2).catch(() => setApi2(null)); }, [date, all]);
  const act = tables.filter((t) => t.active), total = act.reduce((a, t) => a + t.cap, 0);
  const days = STAFF_DAYS.filter((d) => !d.closed), live = (r) => ['PENDING', 'CONFIRMED', 'SEATED', 'COMPLETED'].includes(r.status);
  const week = all.filter((r) => days.some((d) => d.iso === r.date) && live(r));
  const byS = SLOTS.map((s) => week.filter((r) => r.start === s).length), mx = Math.max(1, ...byS);
  const byD = days.map((d) => ({ d: d.iso, n: week.filter((r) => r.date === d.iso).length })), mxd = Math.max(1, ...byD.map((x) => x.n));
  const occ = (day, s) => (total ? act.filter((t) => all.some((r) => r.table === t.pk && r.date === day && BLOCKING.includes(r.status) && r.start < s + DUR && r.end > s)).reduce((a, t) => a + t.cap, 0) / total : 0);
  const peak = days.length ? Math.round(days.reduce((a, d) => a + occ(d.iso, 19 * 60), 0) / days.length * 100) : 0;
  const avg = week.length ? (week.reduce((a, r) => a + r.party_size, 0) / week.length).toFixed(1) : '0';
  const sugs = [];
  [18 * 60, 19 * 60, 19 * 60 + 30].forEach((s) => { const n = days.filter((d) => occ(d.iso, s) >= .8).length; if (n >= 2 && !sugs.some((x) => x.k === 'peak')) sugs.push({ k: 'peak', t: <><b>{fmtT(s)} is at least 80% booked on {n} of {days.length} open days.</b> Consider a later seating at 9:00 PM or a deposit for parties of 6 or more.</> }); });
  const bigT = new Set(act.filter((t) => t.cap === 6).map((t) => t.pk)), big = week.filter((r) => bigT.has(r.table)), small = big.filter((r) => r.party_size <= 3);
  if (big.length >= 3 && small.length / big.length >= .4) sugs.push({ k: 'big', t: <><b>{small.length} of {big.length} bookings at 6-seat tables are parties of 3 or fewer.</b> Offer those tables to parties of 5 or more during peak hours.</> });
  const low = byD.slice().sort((a, b) => a.n - b.n)[0];
  if (low && low.n < mxd * .6) sugs.push({ k: 'low', t: <><b>{fmtD(low.d, { weekday: 'long' })} is the quietest day with {low.n} bookings.</b> Promote an early seating on the homepage that day.</> });
  return (
    <div className="stack">
      <div className="kpis">
        <div className="kpi"><b>{week.length}</b><span>Bookings, next 7 days</span></div>
        <div className="kpi"><b>{peak}%</b><span>Average seat use at 7:00 PM</span></div>
        <div className="kpi"><b>{avg}</b><span>Average party size</span></div>
        <div className="kpi"><b>{wait.length}</b><span>Waitlist entries</span></div>
        {api2 && <div className="kpi"><b>{Math.round(api2.no_show_rate * 100)}%</b><span>No-show rate (all time)</span></div>}
      </div>
      <div className="cols">
        <div className="card"><h3>Busiest start times</h3><p className="small muted">Bookings by start time across the next 7 days</p>
          <div className="bars" role="img" aria-label="Bookings by start time">{byS.map((n, i) => <div key={SLOTS[i]} className={'bar' + (n === mx ? ' top' : '')}><b>{n}</b><i style={{ height: Math.round(n / mx * 140) + 'px' }} /><span>{fmtT(SLOTS[i]).replace(':00', '')}</span></div>)}</div></div>
        <div className="card"><h3>Bookings by day</h3><div className="stack" style={{ gap: 10, marginTop: 14 }}>{byD.map((x) => <div className="hbar" key={x.d}><span>{fmtD(x.d, { weekday: 'short' })}</span><i style={{ width: Math.max(2, Math.round(x.n / mxd * 100)) + '%' }} /><b>{x.n}</b></div>)}</div></div>
      </div>
      <div className="card"><h3>Suggestions</h3><p className="small muted">Worked out from the bookings in the database</p><ul className="sugs" style={{ marginTop: 12 }}>{sugs.length ? sugs.map((s) => <li key={s.k}>{s.t}</li>) : <li>No suggestions right now.</li>}</ul></div>
    </div>
  );
}
