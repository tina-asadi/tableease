import { useState } from 'react';
import { useAuth } from '../auth.jsx';
import { useToast } from '../app-context.jsx';
import { go } from '../router.js';
import { EMAIL_RE } from '../lib.js';

function Field({ id, label, type = 'text', value, onChange, err, invalid, wide, ...rest }) {
  return (
    <div className={'field' + (wide ? ' wide' : '')}>
      <label htmlFor={id}>{label}</label>
      <input id={id} name={id} type={type} value={value} onChange={onChange} aria-invalid={err || invalid ? 'true' : undefined} aria-describedby={err ? id + '-e' : undefined} {...rest} />
      {err ? <span className="err" id={id + '-e'}>{err}</span> : null}
    </div>
  );
}
const ErrLine = ({ id, children }) => (children ? <p className="err" id={id} role="alert" style={{ color: 'var(--burgundy)', fontWeight: 600, margin: 0 }}>{children}</p> : null);

export function SignIn() {
  const { signIn } = useAuth();
  const toast = useToast();
  const [f, setF] = useState({ u: '', p: '' });
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  async function submit(e) {
    e.preventDefault();
    if (!f.u.trim() || !f.p) { setErr('Enter your username and password.'); return; }
    setBusy(true); setErr('');
    try {
      const u = await signIn(f.u.trim(), f.p);
      toast('Signed in as ' + ([u.first_name, u.last_name].join(' ').trim() || u.username) + '.');
      go(u.role === 'staff' ? '/staff' : '/reserve');
    } catch (x) { setErr(x.message); } finally { setBusy(false); }
  }
  return (
    <div className="login card">
      <div><span className="label">Welcome back</span><h2 style={{ marginTop: 4 }}>Sign in</h2><p className="muted small" style={{ margin: '6px 0 0' }}>Guests sign in to book faster. Staff sign in to manage the restaurant.</p></div>
      <form id="loginform" className="stack" style={{ gap: 12 }} noValidate onSubmit={submit}>
        <Field id="l-user" label="Username" autoComplete="username" value={f.u} onChange={(e) => setF({ ...f, u: e.target.value })} invalid={!!err} />
        <Field id="l-pass" label="Password" type="password" autoComplete="current-password" value={f.p} onChange={(e) => setF({ ...f, p: e.target.value })} />
        <ErrLine id="l-err">{err}</ErrLine>
        <button className="btn primary big" type="submit" disabled={busy}>{busy ? 'Signing in…' : 'Sign in'}</button>
      </form>
      <p className="muted small" style={{ margin: 0 }}><button type="button" className="linkbtn" onClick={() => go('/forgot')}>Forgot password?</button></p>
      <p className="muted small" style={{ margin: 0 }}>Booked without an account? <button type="button" className="linkbtn" onClick={() => go('/manage')}>Manage a booking</button></p>
      <p className="muted small" style={{ margin: 0 }}>New here? <button type="button" className="linkbtn" onClick={() => go('/sign-up')}>Create an account</button></p>
      <div className="demoacc"><span className="label">Demo accounts</span>
        <div className="row"><button type="button" className="chip" onClick={() => setF({ u: 'staff', p: 'staffpass123' })}>Staff account</button><button type="button" className="chip" onClick={() => setF({ u: 'guest', p: 'guestpass123' })}>Guest account</button></div>
        <p className="muted small" style={{ margin: '6px 0 0' }}>Created by the Django seed command. Press a button to fill the form.</p></div>
    </div>
  );
}

export function SignUp() {
  const { signUp } = useAuth();
  const toast = useToast();
  const [s, setS] = useState({ first: '', last: '', email: '', pass: '' });
  const [err, setErr] = useState({});
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setS({ ...s, [k]: e.target.value });
  async function submit(e) {
    e.preventDefault();
    const er = {};
    if (!s.first.trim()) er.first = 'Enter your first name.';
    if (!s.last.trim()) er.last = 'Enter your last name.';
    if (!EMAIL_RE.test(s.email.trim())) er.email = 'Enter a valid email address.';
    if (s.pass.length < 8) er.pass = 'Use at least 8 characters.';
    setErr(er); if (Object.keys(er).length) return;
    setBusy(true);
    try {
      const u = await signUp({ username: s.email.trim().toLowerCase(), email: s.email.trim(), first_name: s.first.trim(), last_name: s.last.trim(), password: s.pass });
      toast('Account created. Welcome, ' + u.first_name + '.'); go('/my-bookings');
    } catch (x) {
      const d = x.data && typeof x.data === 'object' ? x.data : {};
      const j = (v) => (Array.isArray(v) ? v.join(' ') : v);
      setErr({ email: j(d.email) || j(d.username), pass: j(d.password), first: j(d.first_name), last: j(d.last_name), general: d.email || d.username || d.password || d.first_name || d.last_name ? '' : x.message });
    } finally { setBusy(false); }
  }
  return (
    <div className="login card">
      <div><span className="label">Create an account</span><h2 style={{ marginTop: 4 }}>Sign up</h2><p className="muted small" style={{ margin: '6px 0 0' }}>Save your details and see or cancel your reservations in one place.</p></div>
      <form id="signupform" className="stack" style={{ gap: 12 }} noValidate onSubmit={submit}>
        <div className="form2">
          <Field id="su-first" label="First name" value={s.first} onChange={set('first')} err={err.first} />
          <Field id="su-last" label="Last name" value={s.last} onChange={set('last')} err={err.last} />
          <Field id="su-email" label="Email" type="email" value={s.email} onChange={set('email')} err={err.email} wide />
          <Field id="su-pass" label="Password (8 or more characters)" type="password" value={s.pass} onChange={set('pass')} err={err.pass} wide />
        </div>
        <ErrLine>{err.general}</ErrLine>
        <button className="btn primary big" type="submit" disabled={busy}>{busy ? 'Creating…' : 'Create account'}</button>
      </form>
      <p className="muted small" style={{ margin: 0 }}>Already have an account? <button type="button" className="linkbtn" onClick={() => go('/sign-in')}>Sign in</button></p>
    </div>
  );
}

export function Forgot() {
  return (
    <div className="login card" role="status">
      <span className="label">Forgot your password?</span><h2>Password reset</h2>
      <p className="muted" style={{ margin: 0 }}>Sending reset emails is not part of this version of TableEase. Ask the restaurant to reset it for you, or create a new account with another email. You can still manage a booking with only its reservation number and email.</p>
      <div className="row"><button type="button" className="btn primary" onClick={() => go('/sign-in')}>Back to sign in</button><button type="button" className="btn" onClick={() => go('/manage')}>Manage a booking</button></div>
    </div>
  );
}
