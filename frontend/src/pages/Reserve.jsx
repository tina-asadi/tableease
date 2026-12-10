import { useEffect, useMemo, useState } from 'react';
import { api } from '../api.js';
import { useAuth } from '../auth.jsx';
import { Field, FloorPlan, Level, Notice, Link } from '../components/ui.jsx';
import { addDays, prettyDate, prettyTime, today } from '../util.js';

const OCCASIONS = ['Just dining', 'Birthday', 'Anniversary', 'Business meal', 'Date night'];

export default function Reserve() {
  const { user } = useAuth();
  const [party, setParty] = useState(2);
  const [date, setDate] = useState(today());
  const [all, setAll] = useState([]);
  const [slots, setSlots] = useState(null);
  const [time, setTime] = useState('');
  const [avail, setAvail] = useState(null);
  const [table, setTable] = useState('');
  const [step, setStep] = useState('choose');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(null);
  const [form, setForm] = useState({ name: '', email: '', phone: '', occasion: OCCASIONS[0], notes: '' });

  useEffect(() => { api.tables().then(setAll).catch((e) => setErr(e.message)); }, []);
  useEffect(() => {
    if (user) setForm((f) => ({ ...f, name: f.name || `${user.first_name} ${user.last_name}`.trim(), email: f.email || user.email }));
  }, [user]);

  useEffect(() => {
    let live = true;
    setSlots(null); setTime(''); setAvail(null); setTable(''); setErr('');
    api.slots(date, party).then((r) => live && setSlots(r)).catch((e) => live && setErr(e.message));
    return () => { live = false; };
  }, [date, party]);

  const loadTables = (t = time) => api.tablesFor(date, party, t).then(setAvail).catch((e) => { setAvail(null); setErr(e.message); });
  useEffect(() => {
    if (!time) return;
    setTable(''); setErr(''); setAvail(null);
    loadTables(time);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [time]);

  const freeIds = useMemo(() => (avail ? new Set(avail.tables.map((t) => t.id)) : null), [avail]);
  const level = avail?.level;
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  async function submit(e) {
    e.preventDefault(); setErr(''); setBusy(true);
    try {
      const r = await api.book({ date, time, party_size: party, table, customer_name: form.name, email: form.email, phone: form.phone, occasion: form.occasion, notes: form.notes });
      setDone({ kind: 'booked', r });
    } catch (x) {
      setErr(x.message);
      if (x.status === 409) { setStep('choose'); setTable(''); loadTables(); }
    } finally { setBusy(false); }
  }
  async function joinWaitlist(e) {
    e.preventDefault(); setErr(''); setBusy(true);
    try {
      await api.joinWaitlist({ date, time, party_size: party, name: form.name, email: form.email, phone: form.phone });
      setDone({ kind: 'waitlist' });
    } catch (x) { setErr(x.message); } finally { setBusy(false); }
  }

  if (done?.kind === 'booked') {
    const r = done.r;
    return (
      <div className="card narrow stack" role="status">
        <h1>You are booked.</h1>
        <p className="ref">{r.reference}</p>
        <p>{prettyDate(r.date)} at {prettyTime(r.start_time.slice(0, 5))}<br />Table {r.table_code}, party of {r.party_size}<br />Name: {r.customer_name}</p>
        <p className="muted">Keep your booking number. To change or cancel without an account, use it with your email under <Link to="/manage">Find my booking</Link>. Confirmation emails are not part of this version.</p>
        <div className="row"><button className="btn" onClick={() => { setDone(null); setStep('choose'); setTime(''); setAvail(null); setTable(''); api.slots(date, party).then(setSlots); }}>Book another</button>
          {user && <Link to="/my-bookings" className="btn ghost">My bookings</Link>}</div>
      </div>
    );
  }
  if (done?.kind === 'waitlist') {
    return (
      <div className="card narrow stack" role="status">
        <h1>You are on the waitlist.</h1>
        <p>{prettyDate(date)} at {prettyTime(time)}, party of {party}.</p>
        <p className="muted">If a table frees up, staff can offer you a 15 minute hold. Emails are not built yet, so please also call the restaurant if the time matters.</p>
        <Link to="/" className="btn ghost">Back home</Link>
      </div>
    );
  }

  return (
    <div className="stack">
      <h1>Reserve a table</h1>
      <Notice>{err}</Notice>

      <section className="card stack" aria-labelledby="s1">
        <h2 id="s1">1. Guests and day</h2>
        <div className="row wrap">
          <Field label="Guests">
            <div className="stepper">
              <button type="button" aria-label="Fewer guests" disabled={party <= 1} onClick={() => setParty(party - 1)}>−</button>
              <output aria-live="polite">{party}</output>
              <button type="button" aria-label="More guests" disabled={party >= 8} onClick={() => setParty(party + 1)}>+</button>
            </div>
          </Field>
          <Field label="Date">
            <input type="date" value={date} min={today()} max={addDays(today(), 60)} onChange={(e) => e.target.value && setDate(e.target.value)} />
          </Field>
        </div>
      </section>

      <section className="card stack" aria-labelledby="s2">
        <h2 id="s2">2. Time</h2>
        {!slots && !err && <p className="muted">Loading times…</p>}
        {slots && !slots.open && <Notice kind="info">We are closed on {prettyDate(date)}. Please pick another day (closed Mondays).</Notice>}
        {slots?.open && (
          <div className="slots" role="group" aria-label="Times">
            {slots.slots.map((s) => (
              <button key={s.time} type="button" className={`slot ${s.level} ${time === s.time ? 'on' : ''}`} aria-pressed={time === s.time} onClick={() => setTime(s.time)}>
                <b>{prettyTime(s.time)}</b><Level level={s.level} />
              </button>
            ))}
          </div>
        )}
      </section>

      {time && avail && level !== 'full' && step === 'choose' && (
        <section className="card stack" aria-labelledby="s3">
          <h2 id="s3">3. Choose your table <Level level={level} /></h2>
          <p className="muted">Tables that seat {party} or more are available (highlighted). Select one.</p>
          <FloorPlan tables={all} freeIds={freeIds} selected={table} onPick={(t) => setTable(t.code)} />
          <div className="row wrap">
            <span className="muted">{table ? `Selected: table ${table}` : 'No table selected'}</span>
            <button className="btn" disabled={!table} onClick={() => setStep('details')}>Continue</button>
          </div>
        </section>
      )}

      {time && avail && level === 'full' && (
        <section className="card stack" aria-labelledby="w1">
          <h2 id="w1">This time is full <Level level="full" /></h2>
          <p>Pick another time above, or join the waitlist for {prettyTime(time)}. If a table frees up you can be offered a 15 minute hold.</p>
          <form className="stack" onSubmit={joinWaitlist}>
            <div className="grid2">
              <Field label="Name"><input required maxLength="120" value={form.name} onChange={set('name')} /></Field>
              <Field label="Email"><input required type="email" value={form.email} onChange={set('email')} /></Field>
              <Field label="Phone"><input required inputMode="tel" value={form.phone} onChange={set('phone')} /></Field>
            </div>
            <button className="btn" disabled={busy}>{busy ? 'Joining…' : 'Join the waitlist'}</button>
          </form>
        </section>
      )}

      {step === 'details' && (
        <section className="card stack" aria-labelledby="s4">
          <h2 id="s4">4. Your details</h2>
          <p>{prettyDate(date)} at {prettyTime(time)}, table {table}, party of {party}. <button type="button" className="link" onClick={() => setStep('choose')}>Change table</button></p>
          <form className="stack" onSubmit={submit}>
            <div className="grid2">
              <Field label="Full name"><input required maxLength="120" autoComplete="name" value={form.name} onChange={set('name')} /></Field>
              <Field label="Email"><input required type="email" autoComplete="email" value={form.email} onChange={set('email')} /></Field>
              <Field label="Phone (optional)"><input inputMode="tel" autoComplete="tel" value={form.phone} onChange={set('phone')} /></Field>
              <Field label="Occasion"><select value={form.occasion} onChange={set('occasion')}>{OCCASIONS.map((o) => <option key={o}>{o}</option>)}</select></Field>
            </div>
            <Field label="Notes (allergies, high chair…)"><textarea rows="2" maxLength="300" value={form.notes} onChange={set('notes')} /></Field>
            <button className="btn" disabled={busy}>{busy ? 'Booking…' : 'Confirm reservation'}</button>
          </form>
        </section>
      )}
    </div>
  );
}
