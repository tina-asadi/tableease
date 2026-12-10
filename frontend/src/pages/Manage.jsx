import { useEffect, useState } from 'react';
import { api } from '../api.js';
import { useToast } from '../app-context.jsx';
import { fmtD, fmtT, mmss, toMin } from '../lib.js';
import Reserve from './Reserve.jsx';

// Guests without an account find a booking with its number and their email.
export default function Manage() {
  const toast = useToast();
  const [f, setF] = useState({ ref: '', email: '' });
  const [err, setErr] = useState('');
  const [found, setFound] = useState(null);
  const [busy, setBusy] = useState(false);
  const [now, setNow] = useState(Date.now());
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(t); }, []);

  async function submit(e) {
    e.preventDefault();
    if (!f.ref.trim() || !f.email.trim()) { setErr('Enter your reservation number and email.'); return; }
    setBusy(true); setErr('');
    try { setFound(await api.lookup(f.ref.trim(), f.email.trim())); window.scrollTo({ top: 0 }); }
    catch (x) { setErr(x.status === 404 ? 'No reservation matches that number and email. Check them and try again.' : x.message); }
    finally { setBusy(false); }
  }
  async function respond(accept) {
    try {
      await api.respondOffer({ reference: found.reference, email: found.email, accept });
      setFound(await api.lookup(found.reference, found.email));
      toast(accept ? 'Booked from the waitlist. The table is yours.' : 'Offer declined.');
    } catch (x) { setErr(x.message); setFound(null); }
  }

  if (found) {
    const left = found.hold_until ? new Date(found.hold_until).getTime() - now : 0;
    return (
      <>
        {found.status === 'HOLD' && (
          <section className="banner offer" role="status">
            <div><strong>A table opened up.</strong> Table {found.table_code} is held for you on {fmtD(found.date)} at {fmtT(toMin(found.start_time))} for {found.party_size}. Hold ends in <strong>{mmss(left)}</strong>.</div>
            <div className="row"><button type="button" className="btn primary" onClick={() => respond(true)}>Confirm this table</button><button type="button" className="btn" onClick={() => respond(false)}>No thanks</button></div>
          </section>
        )}
        <Reserve key={found.reference + found.status} found={found} />
      </>
    );
  }
  return (
    <div className="login card">
      <div><span className="label">Manage a booking</span><h2 style={{ marginTop: 4 }}>Find your reservation</h2><p className="muted small" style={{ margin: '6px 0 0' }}>No account needed. Enter the reservation number from your confirmation and the email you booked with.</p></div>
      <form id="manageform" className="stack" style={{ gap: 12 }} noValidate onSubmit={submit}>
        <div className="field"><label htmlFor="m-ref">Reservation number</label><input id="m-ref" name="m-ref" placeholder="TE-A1B2C3" value={f.ref} onChange={(e) => setF({ ...f, ref: e.target.value })} aria-invalid={err ? 'true' : undefined} aria-describedby={err ? 'm-err' : undefined} /></div>
        <div className="field"><label htmlFor="m-email">Email</label><input id="m-email" name="m-email" type="email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} aria-invalid={err ? 'true' : undefined} /></div>
        {err ? <p className="err" id="m-err" role="alert" style={{ color: 'var(--burgundy)', fontWeight: 600, margin: 0 }}>{err}</p> : null}
        <button className="btn primary big" type="submit" disabled={busy}>{busy ? 'Looking…' : 'Find my booking'}</button>
      </form>
    </div>
  );
}
