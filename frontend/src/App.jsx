import { useEffect, useState } from 'react';
import { useRoute, go } from './router.js';
import { useAuth } from './auth.jsx';
import { Link } from './components/ui.jsx';
import Home from './pages/Home.jsx';
import Menu from './pages/Menu.jsx';
import Reserve from './pages/Reserve.jsx';
import Manage from './pages/Manage.jsx';
import { SignIn, SignUp } from './pages/Auth.jsx';
import MyBookings from './pages/MyBookings.jsx';
import Staff from './pages/Staff.jsx';

const routes = {
  '/': Home, '/menu': Menu, '/reserve': Reserve, '/manage': Manage,
  '/sign-in': SignIn, '/sign-up': SignUp, '/my-bookings': MyBookings, '/staff': Staff,
};

function useTheme() {
  const [theme, setTheme] = useState(() => { try { return localStorage.getItem('te-theme'); } catch { return null; } });
  useEffect(() => {
    const el = document.documentElement;
    theme ? el.setAttribute('data-theme', theme) : el.removeAttribute('data-theme');
    try { theme ? localStorage.setItem('te-theme', theme) : localStorage.removeItem('te-theme'); } catch { /* ignore */ }
  }, [theme]);
  const dark = theme ? theme === 'dark' : window.matchMedia('(prefers-color-scheme: dark)').matches;
  return [dark, () => setTheme(dark ? 'light' : 'dark')];
}

export default function App() {
  const path = useRoute();
  const { user, signOut, isStaff } = useAuth();
  const [dark, toggle] = useTheme();
  const Page = routes[path] || Home;
  const cur = (p) => (path === p ? 'page' : undefined);

  return (
    <>
      <a className="skip" href="#main" onClick={(e) => { e.preventDefault(); document.getElementById('main').focus(); }}>Skip to content</a>
      <header className="top">
        <Link to="/" className="brand">TableEase</Link>
        <nav aria-label="Main">
          <a href="#/menu" aria-current={cur('/menu')}>Menu</a>
          <a href="#/reserve" aria-current={cur('/reserve')}>Reserve</a>
          <a href="#/manage" aria-current={cur('/manage')}>Find my booking</a>
          {user && !isStaff && <a href="#/my-bookings" aria-current={cur('/my-bookings')}>My bookings</a>}
          {isStaff && <a href="#/staff" aria-current={cur('/staff')}>Staff</a>}
        </nav>
        <div className="acct">
          <button className="ghost" onClick={toggle} aria-label={dark ? 'Switch to light theme' : 'Switch to dark theme'}>{dark ? 'Light' : 'Dark'}</button>
          {user ? (
            <button className="ghost" onClick={async () => { await signOut(); go('/'); }}>Sign out ({user.first_name || user.username})</button>
          ) : (
            <a className="ghost" href="#/sign-in">Sign in</a>
          )}
        </div>
      </header>
      <main id="main" tabIndex={-1}><Page /></main>
      <footer className="foot">
        <div><strong>TableEase</strong><br />Book your table online.</div>
        <div>Open Tuesday to Sunday<br />5:00 PM to 10:00 PM. Closed Mondays.</div>
        <div>Course project, Algonquin College<br />Placeholder restaurant content.</div>
      </footer>
    </>
  );
}
