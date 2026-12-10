import { useState } from 'react';
import { api } from '../api.js';
import { Badge, Field, Notice } from '../components/ui.jsx';
import { prettyDate, prettyTime } from '../util.js';

export default function Manage() {
  const [ref, setRef] = useState('');
  const [email, setEmail] = useState('');
  const [res, setRes] = useState(null);
  const [err, setErr] = useState('');
  const [msg, setMsg] = useState('');

  async function find(e) {
    e.preventDefault(); setErr(''); setMsg(''); setRes(null);
    try { setRes(await api.lookup(ref.trim(), email.trim())); } catch (x) { setErr(x.message); }
  }
  async function cancel() {
    setErr('');
    try { setRes(await api.cancelGuest(res.reference, email.trim())); setMsg('Your reservation is cancelled.'); } catch (x) { setErr(x.message); }
  }
  async function respond(accept) {
    setErr('');
    try {
      setRes(await api.respondOffer({ reference: res.reference, email: email.trim(), accept }));
      setMsg(accept ? 'Table accepted. See you soon!' : 'Offer declined. Thank you for letting us know.');
    } catch (x) { setErr(x.message); }
  }
  const open = res && ['PENDING', 'CONFIRMED'].includes(res.status);

  return (
    <div className="stack narrow">
      <h1>Find my booking</h1>
      <p className="muted">Enter the booking number (for example TE-1A2B3C) and the email you used.</p>
      <form className="card stack" onSubmit={find}>
        <Field label="Booking number"><input required value={ref} onChange={(e) => setRef(e.target.value)} placeholder="TE-" /></Field>
        <Field label="Email"><input required type="email" value={email} onChange={(e) => setEmail(e.target.value)} /></Field>
        <button className="btn">Find booking</button>
      </form>
      <Notice>{err}</Notice>
      <Notice kind="ok">{msg}</Notice>
      {res && (
        <section className="card stack" aria-label="Booking details">
          <h2>{res.reference} <Badge status={res.status} /></h2>
          <p>{prettyDate(res.date)} at {prettyTime(res.start_time.slice(0, 5))}<br />Table {res.table_code}, party of {res.party_size}<br />{res.customer_name}</p>
          {res.status === 'HOLD' && (
            <div className="stack">
              <Notice kind="info">A table was held for you from the waitlist. Accept it before the hold ends{res.hold_until ? ` (${new Date(res.hold_until).toLocaleTimeString('en-CA', { hour: 'numeric', minute: '2-digit' })})` : ''}.</Notice>
              <div className="row"><button className="btn" onClick={() => respond(true)}>Accept this table</button><button className="btn danger" onClick={() => respond(false)}>Decline</button></div>
            </div>
          )}
          {open && <button className="btn danger" onClick={cancel}>Cancel reservation</button>}
        </section>
      )}
    </div>
  );
}
