import { useEffect, useMemo, useRef, useState } from 'react';
import { api } from '../api.js';
import { useAuth } from '../auth.jsx';
import { useToast } from '../app-context.jsx';
import { go } from '../router.js';
import { LV, OCCS, PREFS, TAGLBL } from '../data.js';
import { floorSVG, partySVG, settingSVG } from '../art.js';
import { EMAIL_RE, REDUCED, fmtD, fmtT, normTable, parseD, toHHMM, toMin } from '../lib.js';
import { nextDays } from '../hooks.js';
import Ticket, { calendarHref } from './Ticket.jsx';

const HC = { quiet: .25, moderate: .5, busy: .85, full: .05 };
const CONFIRM_BTN = '<span class="cic"><svg viewBox="0 0 40 40" aria-hidden="true"><rect x="3" y="12" width="2.4" height="16" rx="1.2" fill="#fff"/><rect x="34.6" y="12" width="2.4" height="16" rx="1.2" fill="#fff"/><circle cx="20" cy="22" r="11" fill="#fff"/><circle cx="20" cy="22" r="8.2" fill="none" stroke="#00000022"/><g class="hands"><path d="M20 22V15" stroke="#1a0e09" stroke-width="2" stroke-linecap="round" class="hm"/><path d="M20 22H25" stroke="#1a0e09" stroke-width="2" stroke-linecap="round" class="hh"/></g><path class="chk" d="M14.5 22.5l4 4 7.5-8.5" fill="none" stroke="#12a05a" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/><g class="lid"><path d="M7 22a13 13 0 0 1 26 0z" fill="#e7c77a"/><circle cx="20" cy="8" r="2.4" fill="#e7c77a"/><path d="M12 17a9 9 0 0 1 6-4" stroke="#fff" stroke-opacity=".6" stroke-width="1.6" fill="none" stroke-linecap="round"/></g></svg></span><span class="clab"><span class="l1">Confirm reservation</span><span class="l2">Reservation confirmed</span></span>';

let lastWait = null; // the waitlist spot this browser joined (kept while the page is open)

// Same scoring as the prototype: smaller spare seats and matching wishes score higher.
function score(tables, guests, prefs, occasion) {
  return tables.map((t) => {
    let sc = -2 * (t.cap - guests); const hits = [];
    prefs.forEach((p) => { if (t.tags.includes(p)) { sc += 10; hits.push(p); } });
    let why = '';
    if (occasion === 'Birthday' && (t.tags.includes('booth') || t.cap >= 4)) { sc += t.tags.includes('booth') ? 4 : 2; why = 'birthday'; }
    if (occasion === 'Date night' && guests <= 2 && t.tags.includes('quiet')) { sc += 6; why = 'date night'; }
    if (occasion === 'Date night' && guests <= 2 && t.tags.includes('window')) sc += 3;
    if (occasion === 'Business' && t.tags.includes('quiet')) { sc += 6; why = 'business dining'; }
    if (occasion === 'Family' && t.tags.includes('booth')) { sc += 4; why = 'family dining'; }
    return { t, sc, hits, why };
  }).sort((a, b) => b.sc - a.sc || a.t.id.localeCompare(b.t.id));
}
function reason(m) {
  const bits = ['Seats ' + m.t.cap]; const tagTxt = m.t.tags.map((x) => TAGLBL[x]).join(', '); if (tagTxt) bits.push(tagTxt);
  let s = bits.join(', '); const ex = [];
  if (m.hits.length) ex.push('your ' + m.hits.map((h) => TAGLBL[h]).join(' and ') + ' preference');
  if (m.why) ex.push('a ' + m.why + ' evening');
  if (ex.length) s += '. Matches ' + ex.join(' and ') + '.';
  return s;
}
const partyNote = (n) => (n === 1 ? 'A table for one.' : (n > 6 ? 'More than 6? Call (555) 010-2030 and we will join tables.' : (n === 2 ? 'Intimate. Window tables suit two.' : (n <= 4 ? 'We will show tables that seat ' + n + ' or more.' : 'Big table night. Booths and the patio fit best.'))));

function Fld({ id, label, type = 'text', value, onChange, err, ph, wide, ...rest }) {
  return (
    <div className={'field' + (wide ? ' wide' : '')}>
      <label htmlFor={id}>{label}</label>
      <input id={id} name={id} type={type} value={value} placeholder={ph || ''} onChange={onChange} aria-invalid={err ? 'true' : undefined} aria-describedby={err ? id + '-e' : undefined} {...rest} />
      {err ? <span className="err" id={id + '-e'}>{err}</span> : null}
    </div>
  );
}

function validate(d) {
  const e = {};
  if (!d.first.trim()) e.first = 'Enter a first name.'; else if (d.first.length > 50) e.first = 'Use 50 characters or fewer.';
  if (!d.last.trim()) e.last = 'Enter a last name.'; else if (d.last.length > 50) e.last = 'Use 50 characters or fewer.';
  if (!EMAIL_RE.test(d.email.trim())) e.email = 'Enter a valid email address, for example name@example.com.';
  if (d.phone.trim() && !/^\d{7,15}$/.test(d.phone.replace(/[\s\-().+]/g, ''))) e.phone = 'Enter a phone number with 7 to 15 digits.';
  return e;
}

export default function Reserve({ found }) {
  const { user, isStaff } = useAuth();
  const toast = useToast();
  const days = useMemo(() => nextDays(), []);
  const firstOpen = days.find((d) => !d.closed).iso;

  const [tables, setTables] = useState([]);
  const [mode, setMode] = useState(found ? 'done' : 'party');
  const [guests, setGuests] = useState(found ? found.party_size : 4);
  const prevGuests = useRef(guests);
  const [date, setDate] = useState(found ? found.date : firstOpen);
  const [slots, setSlots] = useState(null);
  const [heat, setHeat] = useState({});
  const [time, setTime] = useState(found ? toMin(found.start_time) : null);
  const [prefs, setPrefs] = useState(() => new Set(['window']));
  const [occasion, setOccasion] = useState('Just dining');
  const [dietary, setDietary] = useState('');
  const [avail, setAvail] = useState(null);
  const [availErr, setAvailErr] = useState('');
  const [again, setAgain] = useState(0);
  const [table, setTable] = useState(found ? found.table_code : null);
  const [hover, setHover] = useState(null);
  const [details, setDetails] = useState({ first: '', last: '', email: '', phone: '', note: '' });
  const [errors, setErrors] = useState({});
  const [booking, setBooking] = useState(found || null);
  const [conflict, setConflict] = useState('');
  const [cancelAsk, setCancelAsk] = useState(false);
  const [wl, setWl] = useState({ name: '', email: '', phone: '' });
  const [wlErr, setWlErr] = useState({});
  const [myWait, setMyWait] = useState(lastWait);
  const [busy, setBusy] = useState(false);
  const [cstate, setCstate] = useState('');
  const skipDefault = useRef(!!found);
  const ctl = useRef(null);

  useEffect(() => { api.tables().then((r) => setTables(r.map(normTable).filter((t) => t.active))).catch((e) => setConflict(e.message)); }, []);
  useEffect(() => { if (ctl.current) ctl.current.inert = mode === 'done'; }, [mode]);

  // sign-in details prefill the form (customers only)
  useEffect(() => {
    if (user && !isStaff) setDetails((d) => (d.first || d.email ? d : { ...d, first: user.first_name || '', last: user.last_name || '', email: user.email || '' }));
  }, [user, isStaff]);

  // how busy each of the next days is in the evening (for the colour strip)
  useEffect(() => {
    let live = true;
    if (guests > 6) { setHeat({}); return undefined; }
    Promise.all(days.filter((d) => !d.closed).map((d) => api.slots(d.iso, guests).then((r) => [d.iso, (r.slots.find((s) => s.time === '19:00') || r.slots[0] || {}).level]).catch(() => [d.iso, null])))
      .then((rows) => { if (live) setHeat(Object.fromEntries(rows)); });
    return () => { live = false; };
  }, [guests, days]);

  // times of the chosen day, and the calmest time to start from
  useEffect(() => {
    let live = true;
    if (guests > 6) { setSlots(null); if (!skipDefault.current) setTime(null); return undefined; }
    api.slots(date, guests).then((r) => {
      if (!live) return;
      setSlots(r);
      if (skipDefault.current) { skipDefault.current = false; return; }
      let best = null, bn = 0;
      (r.slots || []).forEach((s) => { if (s.free > bn) { bn = s.free; best = toMin(s.time); } });
      setTime(best);
    }).catch((e) => { if (live) setConflict(e.message); });
    return () => { live = false; };
  }, [date, guests]);

  // tables free at the chosen time
  useEffect(() => {
    let live = true;
    if (mode === 'party' || time == null || guests > 6) { setAvail(null); setAvailErr(''); return undefined; }
    setAvail(null); setAvailErr('');
    api.tablesFor(date, guests, toHHMM(time)).then((r) => { if (live) setAvail({ level: r.level, tables: r.tables.map(normTable) }); })
      .catch((e) => { if (live) setAvailErr(e.message); });
    return () => { live = false; };
  }, [date, time, guests, mode, again]);

  const matches = useMemo(() => (avail ? score(avail.tables, guests, prefs, occasion) : []), [avail, guests, prefs, occasion]);
  useEffect(() => {
    if (mode !== 'pick' || !avail) return;
    if (!matches.length) { if (table) setTable(null); return; }
    if (!matches.some((m) => m.t.id === table)) setTable(matches[0].t.id);
  }, [matches, mode, avail, table]);

  const slotList = slots && slots.open ? slots.slots : [];
  const slotIdx = Math.max(0, slotList.findIndex((s) => toMin(s.time) === time));
  const resetPick = () => { setConflict(''); setHover(null); };
  const setG = (n) => { prevGuests.current = guests; setGuests(Math.max(1, Math.min(8, n))); resetPick(); };
  const setD = (iso) => { setDate(iso); resetPick(); };
  const setT = (m) => { setTime(m); resetPick(); };

  const freeAt = (m) => { const s = slotList.find((x) => toMin(x.time) === m); return s ? s.free : null; };
  const altTimes = () => {
    const here = freeAt(time) || 0;
    return slotList.map((s) => ({ s: toMin(s.time), n: s.free, lv: s.level })).filter((x) => x.s !== time && x.n > here && x.lv !== 'busy' && x.lv !== 'full')
      .sort((a, b) => Math.abs(a.s - time) - Math.abs(b.s - time)).slice(0, 2);
  };

  async function submitDetails(e) {
    e.preventDefault();
    const er = validate(details); setErrors(er);
    if (Object.keys(er).length) { setTimeout(() => document.querySelector('[aria-invalid="true"]')?.focus(), 0); return; }
    if (busy) return;
    setBusy(true); setConflict('');
    const timers = [];
    if (!REDUCED) { setCstate('go'); timers.push(setTimeout(() => setCstate('ok'), 1700)); }
    try {
      const call = api.book({ date, time: toHHMM(time), party_size: guests, table, customer_name: (details.first.trim() + ' ' + details.last.trim()).trim(), email: details.email.trim(), phone: details.phone.trim(), occasion, notes: [dietary, details.note].filter(Boolean).join(' · ') });
      const [r] = await Promise.all([call, REDUCED ? null : new Promise((ok) => setTimeout(ok, 2900))]);
      setBooking(r); setMode('done'); setCancelAsk(false); toast('Reservation confirmed. Table ' + r.table_code + ' is yours.'); window.scrollTo({ top: 0 });
    } catch (x) {
      timers.forEach(clearTimeout); setCstate('');
      if (x.status === 409) {
        setMode('pick'); setTable(null); setAgain((n) => n + 1);
        setConflict(x.message + ' We will select the next best match, or you can pick another time or join the waitlist.');
      } else if (x.data && typeof x.data === 'object' && (x.data.email || x.data.phone)) {
        setErrors({ email: x.data.email && x.data.email.join(' '), phone: x.data.phone && x.data.phone.join(' ') });
      } else setConflict(x.message);
    } finally { setBusy(false); setCstate((s) => (s === 'go' ? '' : s)); }
  }

  async function submitWait(e) {
    e.preventDefault();
    const er = {};
    if (!wl.name.trim()) er.name = 'Enter your name.';
    if (!EMAIL_RE.test(wl.email.trim())) er.email = 'Enter a valid email address.';
    setWlErr(er); if (Object.keys(er).length) return;
    try {
      await api.joinWaitlist({ date, time: toHHMM(time), party_size: guests, name: wl.name.trim(), email: wl.email.trim(), phone: wl.phone.trim() });
      lastWait = { date, time, party: guests }; setMyWait(lastWait); toast('You are on the waitlist.');
    } catch (x) {
      const d = x.data && typeof x.data === 'object' ? x.data : {};
      setWlErr({ name: d.name && d.name.join(' '), email: d.email && d.email.join(' '), phone: d.phone && d.phone.join(' '), general: !d.name && !d.email && !d.phone ? x.message : '' });
    }
  }

  async function cancelBooking() {
    try { const r = await api.cancelGuest(booking.reference, booking.email); setBooking(r); setCancelAsk(false); toast('Booking cancelled. The table is released.'); }
    catch (x) { setCancelAsk(false); setConflict(x.message); }
  }

  // ----- floor plan -----
  const best = matches.length ? matches[0].t.id : null;
  const mapHTML = (() => {
    if (!tables.length) return '';
    if (mode === 'done' && booking) {
      const b = booking, freeSet = new Set(avail ? avail.tables.map((t) => t.id) : []);
      return floorSVG(tables, (t) => { const mine = t.id === b.table_code && b.status !== 'CANCELLED'; const open = t.cap >= b.party_size && freeSet.has(t.id);
        return { cls: mine ? 'sel' : (open ? 'free' : 'taken'), act: '', sub: mine ? 'yours' : (open ? t.cap + ' seats' : 'booked'), aria: 'Table ' + t.id + (mine ? ', your table' : '') }; });
    }
    if (time == null || guests > 6) return floorSVG(tables, (t) => ({ cls: 'taken', sub: '', aria: 'Table ' + t.id }));
    return floorSVG(tables, (t) => {
      const m = matches.find((x) => x.t.id === t.id), cls = !m ? 'taken' : (t.id === table ? 'sel' : (t.id === best ? 'best' : 'free'));
      return { cls, picked: false, act: m ? 'table' : '', pref: !!(m && m.hits.length), sub: m ? t.cap + ' seats' : (t.cap < guests ? 'too small' : 'booked'),
        aria: 'Table ' + t.id + ', seats ' + t.cap + ', ' + (m ? (t.id === best ? 'best match, ' : '') + 'available' + (m.hits.length ? ', matches ' + m.hits.join(' and ') : '') : 'not available') };
    });
  })();
  const onMapClick = (ev) => { const g = ev.target.closest && ev.target.closest('g.tb[data-act="table"]'); if (g) { setTable(g.dataset.table); setHover(null); setConflict(''); } };
  const onMapKey = (ev) => { if ((ev.key === 'Enter' || ev.key === ' ') && ev.target.closest && ev.target.closest('g.tb[data-act="table"]')) { ev.preventDefault(); onMapClick(ev); } };
  const onMapOver = (ev) => { if (mode !== 'pick') return; const g = ev.target.closest && ev.target.closest('g.tb[data-act="table"]'); const next = g ? g.dataset.table : null; if (next !== hover) setHover(next); };

  // ----- pieces -----
  const banners = (
    <>
      {myWait && myWait.date && (
        <section className="banner note" role="status"><div><strong>You are on the waitlist</strong> for {fmtD(myWait.date)} at {fmtT(myWait.time)} for {myWait.party}. If a table opens, staff offer you a 15 minute hold. Email alerts are not part of this version, so please call the restaurant if the time matters.</div></section>
      )}
      {conflict && <section className="banner warn" role="alert"><div><strong>{mode === 'pick' ? 'Table no longer free.' : 'Something went wrong.'}</strong> {conflict}</div></section>}
    </>
  );

  if (mode === 'party') {
    const n = guests;
    const most = slotList.reduce((a, s) => Math.max(a, s.free || 0), 0);
    const count = guests > 6 ? '' : tables.filter((t) => t.cap >= n).length + ' tables seat ' + n + ' or more · up to ' + most + ' open on ' + fmtD(date);
    return (
      <>
        {banners}
        <div className="partywrap" id="partywrap" style={{ '--pc': '#8a8a8a' }}>
          <div className="partycard">
            <div className="pc-art" id="pc-art" key={n + ':' + prevGuests.current} dangerouslySetInnerHTML={{ __html: partySVG(n, prevGuests.current) }} />
            <div className="pc-body"><span className="label">Table reservation</span>
              <div className="pc-row"><b>Party of</b>
                <div className="pstep" role="group" aria-label="Number of guests">
                  <button type="button" aria-label="Fewer guests" onClick={() => setG(n - 1)}>−</button>
                  <output id="pc-n" aria-live="polite" key={n}>{n}</output>
                  <button type="button" aria-label="More guests" onClick={() => setG(n + 1)}>+</button>
                </div></div>
              <p className="pc-note" id="pc-note">{partyNote(n)}</p></div>
          </div>
          <button type="button" className="btn primary big wobble" onClick={() => { setMode('pick'); setTable(null); window.scrollTo({ top: 0 }); }}>Show available tables</button>
          <p className="small muted" id="pc-count">{count}</p>
        </div>
      </>
    );
  }

  const lvAt = time != null ? (slotList.find((s) => toMin(s.time) === time) || {}).level : null;
  const readout = guests > 6
    ? <div className="readout"><b>Large party</b><span>Please call (555) 010-2030 for more than 6 guests.</span></div>
    : <div className="readout"><b>{time != null ? fmtT(time) : 'Pick a time'}</b><span>{time == null ? 'Slide the time bar to see which tables are free.' : (lvAt === 'full' ? 'Fully booked. Join the waitlist below.' : LV[lvAt] + ' · ' + freeAt(time) + (freeAt(time) === 1 ? ' table' : ' tables') + ' for ' + guests)}</span></div>;

  // right-hand panel
  let panel;
  const zoneOf = (id) => (tables.find((t) => t.id === id) || {}).zone || '';
  if (mode === 'done') {
    panel = booking ? <Done r={booking} zone={zoneOf(booking.table_code)} cancelAsk={cancelAsk} setCancelAsk={setCancelAsk} onCancel={cancelBooking}
      onAgain={() => { if (found) { go('/reserve'); return; } setMode('party'); setBooking(null); setTable(null); setDetails({ first: '', last: '', email: '', phone: '', note: '' }); setConflict(''); setErrors({}); }} /> : null;
  } else if (mode === 'details') {
    const t = tables.find((x) => x.id === table) || { zone: '' };
    const set = (k) => (e) => setDetails({ ...details, [k]: e.target.value });
    panel = (
      <>
        <div><span className="label">Almost there</span><h3 style={{ marginTop: 4 }}>Table {table} · {t.zone}</h3></div>
        <div className="summary"><span><b>{fmtD(date)}</b></span><span><b>{fmtT(time)}</b></span><span><b>{guests}</b> guests</span></div>
        <form id="detform" className="stack" style={{ gap: 12 }} noValidate onSubmit={submitDetails}>
          <div className="form2">
            <Fld id="f-first" label="First name" value={details.first} onChange={set('first')} err={errors.first} />
            <Fld id="f-last" label="Last name" value={details.last} onChange={set('last')} err={errors.last} />
            <Fld id="f-email" label="Email" type="email" value={details.email} onChange={set('email')} err={errors.email} wide />
            <Fld id="f-phone" label="Phone (optional)" type="tel" value={details.phone} onChange={set('phone')} err={errors.phone} wide />
          </div>
          <div className="field"><label htmlFor="f-occ">Occasion</label><select id="f-occ" value={occasion} onChange={(e) => setOccasion(e.target.value)}>{OCCS.map((o) => <option key={o}>{o}</option>)}</select></div>
          <div className="field"><label htmlFor="diet">Dietary notes (optional)</label><input id="diet" value={dietary} onChange={(e) => setDietary(e.target.value)} placeholder="For example: nut allergy" maxLength={120} /></div>
          <div className="field"><label htmlFor="f-note">Special request (optional)</label><textarea id="f-note" rows={2} maxLength={300} placeholder="For example: please prepare a small dessert" value={details.note} onChange={set('note')} /></div>
          <div className="row">
            <button className={'cbtn' + (cstate ? ' ' + cstate : '')} id="cbtn" type="submit" disabled={busy && !cstate} dangerouslySetInnerHTML={{ __html: CONFIRM_BTN }} />
            <button className="btn" type="button" onClick={() => setMode('pick')}>Back</button>
          </div>
          <div className="row"><button className="linkbtn small" type="button" onClick={() => { setDetails({ first: 'Alex', last: 'Morgan', email: 'alex@example.com', phone: '555-0188', note: occasion === 'Birthday' ? 'Birthday celebration, please prepare a small dessert.' : '' }); setErrors({}); }}>Fill sample guest</button></div>
        </form>
      </>
    );
  } else if (guests > 6) {
    panel = <div className="empty"><h3>Large party?</h3><p>We take parties of more than 6 by phone so we can join tables for you.</p><b>(555) 010-2030</b></div>;
  } else if (time == null) {
    panel = <div className="empty"><h3>Pick a time</h3><p>Slide the time bar to see which tables are free.</p></div>;
  } else if (availErr) {
    panel = <div className="empty"><h3>Cannot show tables</h3><p>{availErr}</p></div>;
  } else if (!avail) {
    panel = <div className="empty"><p>Checking tables…</p></div>;
  } else if (!matches.length) {
    const alts = altTimes();
    const mine = myWait && myWait.date === date && myWait.time === time;
    panel = mine
      ? <div className="empty"><h3>You are on the waitlist</h3><p>If a table for {guests} opens at {fmtT(time)}, staff can offer you a 15 minute hold. Try another time below if you cannot wait.</p></div>
      : (
        <>
          <div><span className="label">Fully booked</span><h3 style={{ marginTop: 4 }}>Join the waitlist</h3></div>
          <p className="why">{fmtT(time)} on {fmtD(date)} is full for {guests}. If a table opens, staff can offer you a hold for 15 minutes.</p>
          <form id="wlform" className="stack" style={{ gap: 12 }} noValidate onSubmit={submitWait}>
            <Fld id="wl-name" label="Name" value={wl.name} onChange={(e) => setWl({ ...wl, name: e.target.value })} err={wlErr.name} ph="Alex Morgan" />
            <Fld id="wl-email" label="Email" type="email" value={wl.email} onChange={(e) => setWl({ ...wl, email: e.target.value })} err={wlErr.email} ph="alex@example.com" />
            <Fld id="wl-phone" label="Phone (optional)" type="tel" value={wl.phone} onChange={(e) => setWl({ ...wl, phone: e.target.value })} err={wlErr.phone} />
            {wlErr.general ? <p className="err" role="alert" style={{ color: 'var(--burgundy)', fontWeight: 600, margin: 0 }}>{wlErr.general}</p> : null}
            <div className="row"><button className="btn primary" type="submit">Join waitlist</button></div>
          </form>
          {alts.length ? <div className="alts"><span className="label">Or try</span>{alts.map((a) => <button key={a.s} type="button" className="alt" onClick={() => setT(a.s)}><span>{fmtT(a.s)}</span><b>{a.n} tables · {LV[a.lv]}</b></button>)}</div> : null}
        </>
      );
  } else {
    const id = hover && matches.some((m) => m.t.id === hover) ? hover : table, m = matches.find((x) => x.t.id === id) || matches[0], t = m.t, preview = id !== table, alts = altTimes();
    panel = (
      <>
        <div><span className="label">{preview ? 'Preview · tap to choose' : (t.id === matches[0].t.id ? 'Best match for you' : 'Your pick')}</span><h3 style={{ marginTop: 4 }}>Table {t.id} · {t.zone}</h3></div>
        <div dangerouslySetInnerHTML={{ __html: settingSVG(t, guests) }} />
        <div className="tags"><span className="tag">Seats {t.cap}</span>{t.tags.map((x) => <span key={x} className={'tag' + (prefs.has(x) ? ' hit' : '')}>{TAGLBL[x]}</span>)}</div>
        <p className="why">{reason(m)}</p>
        <div className="summary"><span><b>{fmtD(date)}</b></span><span><b>{fmtT(time)}</b></span><span><b>{guests}</b> guests</span></div>
        {alts.length ? <div className="alts"><span className="label">Calmer times</span>{alts.map((a) => <button key={a.s} type="button" className="alt" onClick={() => setT(a.s)}><span>{fmtT(a.s)}</span><b>{a.n} tables · {LV[a.lv]}</b></button>)}</div> : null}
        <button type="button" className="btn primary big" disabled={!table} onClick={() => { setErrors({}); setMode('details'); }}>Reserve table {table}</button>
      </>
    );
  }

  return (
    <>
      {banners}
      <div className="rs-title"><h2>{mode === 'done' ? 'Your reservation' : 'Choose your table'}</h2><p>Pick a day, slide to a time, tap a table. That is all.</p></div>
      <div className="rs">
        <div className="stack" style={{ gap: 14 }}>
          <div className="ctl" ref={ctl} style={mode === 'done' ? { opacity: .5 } : undefined}>
            <div className="ctl-row">
              <div className="stepper" role="group" aria-label="Number of guests">
                <button type="button" aria-label="Fewer guests" onClick={() => setG(guests - 1)}>−</button>
                <output aria-live="polite">{guests}{guests === 1 ? ' guest' : ' guests'}</output>
                <button type="button" aria-label="More guests" onClick={() => setG(guests + 1)}>+</button>
              </div>
              <div className="prefs" role="group" aria-label="Seating wishes"><span className="label">Seating wish</span>
                {PREFS.map((p) => <button key={p} type="button" className="pf" aria-pressed={prefs.has(p)} onClick={() => { const n = new Set(prefs); n.has(p) ? n.delete(p) : n.add(p); setPrefs(n); setTable(null); }}>{TAGLBL[p]}</button>)}
              </div>
            </div>
            <div className="days" role="group" aria-label="Choose a day">
              {days.map((d) => { const dt = parseD(d.iso), lv = d.closed ? 'full' : (guests > 6 ? 'full' : (heat[d.iso] || 'moderate'));
                return (
                  <button key={d.iso} type="button" className="day" style={{ '--hv': HC[lv] }} aria-pressed={date === d.iso} disabled={d.closed} onClick={() => setD(d.iso)}
                    aria-label={fmtD(d.iso, { weekday: 'long', month: 'long', day: 'numeric' }) + (d.closed ? ', closed' : ', evening is ' + LV[lv].toLowerCase())}>
                    <small>{dt.toLocaleDateString('en-US', { weekday: 'short' })}</small><strong>{dt.getDate()}</strong><span className="heat" />
                  </button>); })}
            </div>
            <div id="rs-readout">{readout}</div>
            {guests <= 6 && slotList.length > 0 && (
              <div className="tl">
                <div className="tl-seg" id="rs-seg">{slotList.map((s) => { const m = toMin(s.time); return (
                  <div key={s.time} className={'l' + s.level[0] + (m === time ? ' on' : '')}>{s.level === 'full' ? 'Full' : s.free}<small>{s.level === 'full' ? 'wait' : 'free'}</small></div>); })}</div>
                <input type="range" id="trange" min={0} max={slotList.length - 1} step={1} value={slotIdx} aria-label="Dinner start time" aria-valuetext={fmtT(toMin(slotList[slotIdx].time))} onChange={(e) => setT(toMin(slotList[+e.target.value].time))} />
                <div className="tl-lbl">{slotList.map((s) => <span key={s.time}>{fmtT(toMin(s.time)).replace(':00 ', '').replace(' ', '')}</span>)}</div>
              </div>
            )}
            {slots && !slots.open && <p className="muted small" style={{ margin: 0 }}>We are closed on {fmtD(date, { weekday: 'long' })}s. Pick another day.</p>}
          </div>
          <div className="mapcard">
            <div id="rs-map" onClick={onMapClick} onKeyDown={onMapKey} onMouseOver={onMapOver} onMouseLeave={() => setHover(null)} dangerouslySetInnerHTML={{ __html: mapHTML }} />
            <div className="legend"><span><i style={{ background: 'var(--green)' }} />Available</span><span><i style={{ background: 'var(--accent)' }} />Best match / your pick</span><span><i style={{ border: '2px dashed var(--gold)', background: 'none', boxSizing: 'border-box' }} />Matches your seating wish</span><span><i style={{ background: '#4a3f37' }} />Booked</span></div>
          </div>
        </div>
        <aside className="panel" id="rs-panel" aria-live="polite">{panel}</aside>
      </div>
    </>
  );
}

function Done({ r, zone, cancelAsk, setCancelAsk, onCancel, onAgain }) {
  const cancelled = r.status === 'CANCELLED';
  return (
    <>
      <Ticket r={r} zone={zone} />
      {cancelled
        ? <p className="banner warn">This booking is cancelled and the table has been released.</p>
        : (
          <div className="stack" style={{ gap: 8 }}>
            <span className="label">Manage this booking · no login needed</span>
            <p className="small muted">Keep your reservation number. You can change or cancel later under “Manage a booking” with the same email. Confirmation emails are not part of this version.</p>
            <div className="tbtn">
              {cancelAsk
                ? <><span className="small">Cancel this booking?</span><button type="button" className="btn small primary" onClick={onCancel}>Yes, cancel</button><button type="button" className="btn small" onClick={() => setCancelAsk(false)}>Keep it</button></>
                : (r.status === 'CONFIRMED' || r.status === 'PENDING') && <button type="button" className="btn small" onClick={() => setCancelAsk(true)}>Cancel booking</button>}
              <a className="btn small" style={{ textDecoration: 'none' }} href={calendarHref(r)} target="_blank" rel="noopener noreferrer">Add to calendar</a>
            </div>
          </div>
        )}
      <button type="button" className="btn primary" onClick={onAgain}>Make another reservation</button>
    </>
  );
}
