import { useCallback, useEffect, useState } from 'react';
import { api } from '../api.js';
import { useAuth } from '../auth.jsx';
import { useToast } from '../app-context.jsx';
import { go } from '../router.js';
import { cap1, fmtD, fmtT, toMin } from '../lib.js';
import { iso } from '../lib.js';
const today = () => iso(new Date());

export default function MyBookings() {
  const { user, ready } = useAuth();
  const toast = useToast();
  const [list, setList] = useState(null);
  const [zones, setZones] = useState({});
  const [ask, setAsk] = useState(null);
  const [err, setErr] = useState('');
  const load = useCallback(() => api.myBookings().then(setList).catch((e) => setErr(e.message)), []);
  useEffect(() => { if (user) { load(); api.tables().then((t) => setZones(Object.fromEntries(t.map((x) => [x.code, x.zone])))).catch(() => {}); } }, [user, load]);

  if (!ready) return <p className="busyline">Loading…</p>;
  if (!user) {
    return (
      <div className="login card" role="alert"><span className="label">Sign in required</span><h2>Sign in to see your bookings</h2>
        <p className="muted" style={{ margin: 0 }}>Guests without an account can use “Manage a booking” with a reservation number and email.</p>
        <div className="row"><button type="button" className="btn primary" onClick={() => go('/sign-in')}>Sign in</button><button type="button" className="btn" onClick={() => go('/manage')}>Manage a booking</button></div></div>
    );
  }
  const sorted = (list || []).slice().sort((a, b) => a.date.localeCompare(b.date) || a.start_time.localeCompare(b.start_time));
  const up = sorted.filter((r) => ['PENDING', 'CONFIRMED', 'HOLD'].includes(r.status) && r.date >= today()), past = sorted.filter((r) => !up.includes(r));
  async function cancel(r) {
    try { await api.cancel(r.id); setAsk(null); toast('Booking cancelled. The table is released.'); load(); } catch (x) { setErr(x.message); setAsk(null); }
  }
  const card = (r, act) => (
    <div className="item" key={r.id}>
      <div className="row" style={{ justifyContent: 'space-between' }}><b>{fmtD(r.date, { weekday: 'long', month: 'long', day: 'numeric' })} at {fmtT(toMin(r.start_time))}</b><span className={'pill st-' + r.status.toLowerCase()}>{cap1(r.status)}</span></div>
      <small>Party of {r.party_size} · table {r.table_code}{zones[r.table_code] ? ' · ' + zones[r.table_code] : ''} · {r.reference}{r.notes ? ' · ' + r.notes : ''}</small>
      {act && (ask === r.id
        ? <div className="warnbox" role="alert" style={{ marginTop: 8 }}><b>Cancel this reservation?</b><span>Your table will be released for other guests.</span><div className="row"><button type="button" className="btn primary small" onClick={() => cancel(r)}>Yes, cancel it</button><button type="button" className="btn small" onClick={() => setAsk(null)}>Keep it</button></div></div>
        : <div className="acts" style={{ marginTop: 8 }}><button type="button" className="btn small" onClick={() => setAsk(r.id)}>Cancel reservation</button></div>)}
    </div>
  );
  return (
    <div className="stack">
      <div className="card"><span className="label">My account</span><h2 style={{ marginTop: 4 }}>Hello, {user.first_name || user.username}</h2><p className="muted small" style={{ margin: '4px 0 0' }}>{user.email}</p></div>
      {err && <p className="banner warn" role="alert">{err}</p>}
      <div className="card">
        <div className="row" style={{ justifyContent: 'space-between' }}><h3>Upcoming reservations</h3><button type="button" className="btn primary small" onClick={() => go('/reserve')}>Reserve a table</button></div>
        <div className="stack" style={{ gap: 10, marginTop: 12 }}>{!list ? <p className="muted" style={{ margin: 0 }}>Loading…</p> : up.length ? up.map((r) => card(r, true)) : <p className="muted" style={{ margin: 0 }}>You have no upcoming reservations.</p>}</div>
      </div>
      {past.length > 0 && <div className="card"><h3>Past and cancelled</h3><div className="stack" style={{ gap: 10, marginTop: 12 }}>{past.map((r) => card(r, false))}</div></div>}
    </div>
  );
}
