import { useState } from 'react';
import { useAuth } from '../auth.jsx';
import { go } from '../router.js';
import { Field, Link, Notice } from '../components/ui.jsx';

export function SignIn() {
  const { signIn } = useAuth();
  const [f, setF] = useState({ username: '', password: '' });
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  async function submit(e) {
    e.preventDefault(); setErr(''); setBusy(true);
    try { const u = await signIn(f.username.trim(), f.password); go(u.role === 'staff' ? '/staff' : '/reserve'); }
    catch (x) { setErr(x.message); } finally { setBusy(false); }
  }
  return (
    <form className="card narrow stack" onSubmit={submit}>
      <h1>Sign in</h1>
      <Notice>{err}</Notice>
      <Field label="Username or email"><input required autoComplete="username" value={f.username} onChange={(e) => setF({ ...f, username: e.target.value })} /></Field>
      <Field label="Password"><input required type="password" autoComplete="current-password" value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} /></Field>
      <button className="btn" disabled={busy}>{busy ? 'Signing in…' : 'Sign in'}</button>
      <p className="muted">New here? <Link to="/sign-up">Create an account</Link>. Password reset by email is not built yet.</p>
    </form>
  );
}

export function SignUp() {
  const { signUp } = useAuth();
  const [f, setF] = useState({ first_name: '', last_name: '', email: '', password: '' });
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  async function submit(e) {
    e.preventDefault(); setErr(''); setBusy(true);
    try { await signUp({ ...f, email: f.email.trim(), username: f.email.trim() }); go('/reserve'); }
    catch (x) { setErr(x.message); } finally { setBusy(false); }
  }
  return (
    <form className="card narrow stack" onSubmit={submit}>
      <h1>Create an account</h1>
      <Notice>{err}</Notice>
      <div className="grid2">
        <Field label="First name"><input required autoComplete="given-name" value={f.first_name} onChange={set('first_name')} /></Field>
        <Field label="Last name"><input required autoComplete="family-name" value={f.last_name} onChange={set('last_name')} /></Field>
      </div>
      <Field label="Email"><input required type="email" autoComplete="email" value={f.email} onChange={set('email')} /></Field>
      <Field label="Password (8 characters or more)"><input required type="password" minLength="8" autoComplete="new-password" value={f.password} onChange={set('password')} /></Field>
      <button className="btn" disabled={busy}>{busy ? 'Creating…' : 'Create account'}</button>
      <p className="muted">Already have an account? <Link to="/sign-in">Sign in</Link></p>
    </form>
  );
}
