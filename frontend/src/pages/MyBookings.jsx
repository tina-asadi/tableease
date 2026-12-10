import { useEffect, useState } from 'react';
import { api } from '../api.js';
import { useAuth } from '../auth.jsx';
import { Badge, Guard, Link, Notice } from '../components/ui.jsx';
import { prettyDate, prettyTime } from '../util.js';

export default function MyBookings() {
  const { user, ready } = useAuth();
  const [list, setList] = useState(null);
  const [err, setErr] = useState('');
  const load = () => api.myBookings().then(setList).catch((e) => setErr(e.message));
  useEffect(() => { if (user) load(); }, [user]);
  async function cancel(id) {
    setErr('');
    try { await api.cancel(id); await load(); } catch (e) { setErr(e.message); }
  }
  return (
    <Guard ok={!!user} ready={ready}>
      <div className="stack">
        <h1>My bookings</h1>
        <Notice>{err}</Notice>
        {list && list.length === 0 && <p>No bookings yet. <Link to="/reserve">Reserve a table</Link>.</p>}
        {list && list.map((r) => (
          <article className="card row between" key={r.id}>
            <div><h3>{prettyDate(r.date)} at {prettyTime(r.start_time.slice(0, 5))} <Badge status={r.status} /></h3>
              <p className="muted">{r.reference} · Table {r.table_code} · party of {r.party_size}</p></div>
            {['PENDING', 'CONFIRMED'].includes(r.status) && <button className="btn danger" onClick={() => cancel(r.id)}>Cancel</button>}
          </article>
        ))}
      </div>
    </Guard>
  );
}
