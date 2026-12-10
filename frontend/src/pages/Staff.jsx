import { useCallback, useEffect, useState } from 'react';
import { api } from '../api.js';
import { useAuth } from '../auth.jsx';
import { Badge, Field, FloorPlan, Guard, Level, Notice } from '../components/ui.jsx';
import { NEXT, addDays, prettyTime, shortDate, today } from '../util.js';

const TABS = [['res', 'Reservations'], ['wait', 'Waitlist'], ['cust', 'Customers'], ['tables', 'Tables'], ['ins', 'Insights']];

export default function Staff() {
  const { ready, isStaff } = useAuth();
  const [tab, setTab] = useState('res');
  return (
    <Guard ok={isStaff} ready={ready} to="/sign-in">
      <div className="stack">
        <h1>Staff</h1>
        <div className="tabs" role="tablist" aria-label="Staff sections">
          {TABS.map(([k, l]) => <button key={k} role="tab" aria-selected={tab === k} className={tab === k ? 'on' : ''} onClick={() => setTab(k)}>{l}</button>)}
        </div>
        {tab === 'res' && <Reservations />}
        {tab === 'wait' && <Waitlist />}
        {tab === 'cust' && <Customers />}
        {tab === 'tables' && <Tables />}
        {tab === 'ins' && <Insights />}
      </div>
    </Guard>
  );
}

function DayBar({ date, setDate }) {
  return (
    <div className="row wrap">
      <button className="btn ghost" onClick={() => setDate(addDays(date, -1))} aria-label="Previous day">‹</button>
      <input type="date" value={date} onChange={(e) => e.target.value && setDate(e.target.value)} aria-label="Date" />
      <button className="btn ghost" onClick={() => setDate(addDays(date, 1))} aria-label="Next day">›</button>
      <button className="btn ghost" onClick={() => setDate(today())}>Today</button>
    </div>
  );
}

function Reservations() {
  const [date, setDate] = useState(today());
  const [status, setStatus] = useState('');
  const [q, setQ] = useState('');
  const [list, setList] = useState(null);
  const [err, setErr] = useState('');
  const [walk, setWalk] = useState(false);
  const load = useCallback(() => api.allBookings({ date, status, q }).then((r) => { setList(r); setErr(''); }).catch((e) => setErr(e.message)), [date, status, q]);
  useEffect(() => { load(); }, [load]);
  async function act(id, s) {
    try { await api.setStatus(id, s); await load(); } catch (e) { setErr(e.message); }
  }
  return (
    <div className="stack">
      <div className="row wrap between">
        <DayBar date={date} setDate={setDate} />
        <button className="btn" onClick={() => setWalk(!walk)}>{walk ? 'Close walk-in form' : 'Add walk-in or phone booking'}</button>
      </div>
      {walk && <WalkIn date={date} onDone={() => { setWalk(false); load(); }} />}
      <div className="row wrap">
        <Field label="Search"><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Name, email or number" /></Field>
        <Field label="Status"><select value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="">All</option>{['PENDING', 'CONFIRMED', 'SEATED', 'COMPLETED', 'CANCELLED', 'NO_SHOW', 'HOLD'].map((s) => <option key={s} value={s}>{s.replace('_', '-')}</option>)}
        </select></Field>
      </div>
      <Notice>{err}</Notice>
      {list && list.length === 0 && <p className="muted">No reservations for {shortDate(date)}.</p>}
      {list && list.length > 0 && (
        <div className="scroll"><table>
          <thead><tr><th>Time</th><th>Guest</th><th>Party</th><th>Table</th><th>Status</th><th>Actions</th></tr></thead>
          <tbody>
            {list.map((r) => (
              <tr key={r.id}>
                <td>{prettyTime(r.start_time.slice(0, 5))}</td>
                <td><b>{r.customer_name}</b><br /><span className="muted">{r.reference}{r.occasion && r.occasion !== 'Just dining' ? ` · ${r.occasion}` : ''}</span>{r.notes && <><br /><span className="muted">Note: {r.notes}</span></>}</td>
                <td>{r.party_size}</td><td>{r.table_code}</td>
                <td><Badge status={r.status} /></td>
                <td><div className="row wrap">{(NEXT[r.status] || []).map(([s, l]) => <button key={s} className={`btn sm ${s === 'CANCELLED' || s === 'NO_SHOW' ? 'danger' : 'ghost'}`} onClick={() => act(r.id, s)}>{l}</button>)}</div></td>
              </tr>
            ))}
          </tbody>
        </table></div>
      )}
    </div>
  );
}

function WalkIn({ date, onDone }) {
  const [f, setF] = useState({ date, time: '17:00', party_size: 2, customer_name: '', phone: '', email: '', table: '' });
  const [tables, setTables] = useState([]);
  const [all, setAll] = useState([]);
  const [err, setErr] = useState('');
  useEffect(() => { api.tables().then(setAll); }, []);
  useEffect(() => {
    setErr('');
    api.tablesFor(f.date, f.party_size, f.time).then((r) => setTables(r.tables)).catch((e) => { setTables([]); setErr(e.message); });
  }, [f.date, f.time, f.party_size]);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  async function submit(e) {
    e.preventDefault(); setErr('');
    try { await api.walkIn({ ...f, party_size: Number(f.party_size) }); onDone(); } catch (x) { setErr(x.message); }
  }
  const free = new Set(tables.map((t) => t.id));
  return (
    <form className="card stack" onSubmit={submit}>
      <h2>New booking</h2>
      <Notice>{err}</Notice>
      <div className="grid3">
        <Field label="Date"><input type="date" required value={f.date} onChange={set('date')} /></Field>
        <Field label="Time"><input type="time" required step="1800" min="17:00" max="20:30" value={f.time} onChange={set('time')} /></Field>
        <Field label="Guests"><input type="number" required min="1" max="8" value={f.party_size} onChange={set('party_size')} /></Field>
        <Field label="Name"><input required value={f.customer_name} onChange={set('customer_name')} /></Field>
        <Field label="Phone"><input inputMode="tel" value={f.phone} onChange={set('phone')} /></Field>
        <Field label="Email (optional)"><input type="email" value={f.email} onChange={set('email')} /></Field>
      </div>
      <FloorPlan tables={all} freeIds={free} selected={f.table} onPick={(t) => setF({ ...f, table: t.code })} />
      <div className="row"><span className="muted">{f.table ? `Table ${f.table}` : 'Select a table'}</span><button className="btn" disabled={!f.table}>Create booking</button></div>
    </form>
  );
}

function Waitlist() {
  const [date, setDate] = useState(today());
  const [list, setList] = useState(null);
  const [err, setErr] = useState('');
  useEffect(() => { api.waitlist(date).then(setList).catch((e) => setErr(e.message)); }, [date]);
  return (
    <div className="stack">
      <DayBar date={date} setDate={setDate} />
      <Notice>{err}</Notice>
      {list && list.length === 0 && <p className="muted">Nobody is waiting for {shortDate(date)}.</p>}
      {list && list.length > 0 && <div className="scroll"><table>
        <thead><tr><th>Time</th><th>Name</th><th>Party</th><th>Contact</th><th>Status</th></tr></thead>
        <tbody>{list.map((w) => <tr key={w.id}><td>{prettyTime(w.time.slice(0, 5))}</td><td>{w.name}</td><td>{w.party_size}</td><td>{w.phone}<br /><span className="muted">{w.email}</span></td><td>{w.status[0] + w.status.slice(1).toLowerCase()}</td></tr>)}</tbody>
      </table></div>}
      <p className="muted">When a booking is cancelled or marked no-show, the first waiting party is offered a 15 minute hold automatically.</p>
    </div>
  );
}

function Customers() {
  const [q, setQ] = useState('');
  const [list, setList] = useState(null);
  const [err, setErr] = useState('');
  useEffect(() => { api.customers(q).then(setList).catch((e) => setErr(e.message)); }, [q]);
  return (
    <div className="stack">
      <Field label="Search customers"><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Name or email" /></Field>
      <Notice>{err}</Notice>
      {list && list.length === 0 && <p className="muted">No customers found.</p>}
      {list && list.length > 0 && <div className="scroll"><table>
        <thead><tr><th>Customer</th><th>Bookings</th><th>Completed</th><th>Cancelled</th><th>No-shows</th><th>Last visit</th></tr></thead>
        <tbody>{list.map((c) => <tr key={c.email}><td><b>{c.name}</b><br /><span className="muted">{c.email}{c.contact_phone ? ` · ${c.contact_phone}` : ''}</span></td><td>{c.bookings}</td><td>{c.completed}</td><td>{c.cancelled}</td><td>{c.no_shows}</td><td>{shortDate(c.last_visit)}</td></tr>)}</tbody>
      </table></div>}
    </div>
  );
}

const EMPTY = { code: '', capacity: 2, zone: 'Main hall', tags: '', x: 300, y: 150 };
function Tables() {
  const [tables, setTables] = useState([]);
  const [blocks, setBlocks] = useState([]);
  const [edit, setEdit] = useState(null);
  const [err, setErr] = useState('');
  const [bk, setBk] = useState({ table: '', date: today(), reason: '' });
  const load = useCallback(() => Promise.all([api.tables(), api.blocked()]).then(([t, b]) => { setTables(t); setBlocks(b); }).catch((e) => setErr(e.message)), []);
  useEffect(() => { load(); }, [load]);
  async function save(e) {
    e.preventDefault(); setErr('');
    const b = { ...edit, capacity: Number(edit.capacity), x: Number(edit.x), y: Number(edit.y), tags: String(edit.tags).split(',').map((s) => s.trim()).filter(Boolean) };
    delete b.id;
    try { await api.saveTable(edit.id, b); setEdit(null); await load(); } catch (x) { setErr(x.message); }
  }
  async function toggle(t) {
    try { await api.saveTable(t.id, { is_active: !t.is_active }); await load(); } catch (x) { setErr(x.message); }
  }
  async function addBlock(e) {
    e.preventDefault(); setErr('');
    try { await api.block({ ...bk, table: Number(bk.table) }); setBk({ ...bk, reason: '' }); await load(); } catch (x) { setErr(x.message); }
  }
  async function unblock(id) { try { await api.unblock(id); await load(); } catch (x) { setErr(x.message); } }
  const setE = (k) => (e) => setEdit({ ...edit, [k]: e.target.value });
  return (
    <div className="stack">
      <Notice>{err}</Notice>
      <FloorPlan tables={tables} />
      <div className="row between"><h2>Tables</h2><button className="btn" onClick={() => setEdit({ ...EMPTY })}>Add table</button></div>
      {edit && (
        <form className="card stack" onSubmit={save}>
          <h3>{edit.id ? `Edit ${edit.code}` : 'New table'}</h3>
          <div className="grid3">
            <Field label="Code"><input required maxLength="8" value={edit.code} onChange={setE('code')} /></Field>
            <Field label="Seats"><input type="number" required min="1" max="12" value={edit.capacity} onChange={setE('capacity')} /></Field>
            <Field label="Zone"><select value={edit.zone} onChange={setE('zone')}><option>Window</option><option>Main hall</option><option>Patio</option></select></Field>
            <Field label="Tags (comma separated)"><input value={Array.isArray(edit.tags) ? edit.tags.join(', ') : edit.tags} onChange={setE('tags')} placeholder="window, quiet" /></Field>
            <Field label="Plan X (0 to 640)"><input type="number" value={edit.x} onChange={setE('x')} /></Field>
            <Field label="Plan Y (0 to 400)"><input type="number" value={edit.y} onChange={setE('y')} /></Field>
          </div>
          <div className="row"><button className="btn">Save</button><button type="button" className="btn ghost" onClick={() => setEdit(null)}>Cancel</button></div>
        </form>
      )}
      <div className="scroll"><table>
        <thead><tr><th>Code</th><th>Seats</th><th>Zone</th><th>Tags</th><th>Active</th><th /></tr></thead>
        <tbody>{tables.map((t) => <tr key={t.id}><td><b>{t.code}</b></td><td>{t.capacity}</td><td>{t.zone}</td><td>{(t.tags || []).join(', ')}</td><td>{t.is_active ? 'Yes' : 'No'}</td>
          <td><div className="row"><button className="btn sm ghost" onClick={() => setEdit(t)}>Edit</button><button className="btn sm ghost" onClick={() => toggle(t)}>{t.is_active ? 'Deactivate' : 'Activate'}</button></div></td></tr>)}</tbody>
      </table></div>
      <h2>Block a table for a day</h2>
      <form className="row wrap" onSubmit={addBlock}>
        <Field label="Table"><select required value={bk.table} onChange={(e) => setBk({ ...bk, table: e.target.value })}><option value="">Choose…</option>{tables.map((t) => <option key={t.id} value={t.id}>{t.code}</option>)}</select></Field>
        <Field label="Date"><input type="date" required value={bk.date} onChange={(e) => setBk({ ...bk, date: e.target.value })} /></Field>
        <Field label="Reason"><input value={bk.reason} onChange={(e) => setBk({ ...bk, reason: e.target.value })} /></Field>
        <button className="btn">Block</button>
      </form>
      {blocks.length > 0 && <ul className="plain">{blocks.map((b) => <li key={b.id} className="row between card"><span>{b.table_code} on {shortDate(b.date)}{b.reason ? ` · ${b.reason}` : ''}</span><button className="btn sm ghost" onClick={() => unblock(b.id)}>Remove</button></li>)}</ul>}
      <p className="muted">A blocked or deactivated table is not offered to guests. Opening hours (5:00 PM to 8:30 PM last seating, closed Mondays) are set in the backend settings in this version.</p>
    </div>
  );
}

function Insights() {
  const [date, setDate] = useState(today());
  const [d, setD] = useState(null);
  const [err, setErr] = useState('');
  useEffect(() => { api.insights(date).then(setD).catch((e) => setErr(e.message)); }, [date]);
  const stat = (n, l) => <div className="stat"><b>{n}</b><span>{l}</span></div>;
  return (
    <div className="stack">
      <DayBar date={date} setDate={setDate} />
      <Notice>{err}</Notice>
      {d && <div className="grid4">
        {stat(d.reservations, 'Reservations')}
        {stat(`${d.covers} / ${d.seats}`, 'Covers / seats')}
        {stat(d.waiting, 'Waiting')}
        {stat(`${Math.round(d.no_show_rate * 100)}%`, 'No-show rate')}
      </div>}
      <p className="muted">Busiest-times charts are in the prototype only; this version shows the daily totals the API provides.</p>
    </div>
  );
}
