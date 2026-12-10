import { useEffect } from 'react';
import { useAuth } from './auth.jsx';
import { useRoute, go } from './router.js';
import { Providers, useDishes, useTheme, useToast } from './app-context.jsx';
import { RINFO } from './data.js';
import { SUN, MOON } from './art.js';
import { fmtT } from './lib.js';
import Defs from './Defs.jsx';
import Home from './pages/Home.jsx';
import Menu from './pages/Menu.jsx';
import { About, Contact } from './pages/Info.jsx';
import Reserve from './pages/Reserve.jsx';
import { SignIn, SignUp, Forgot } from './pages/Accounts.jsx';
import Manage from './pages/Manage.jsx';
import MyBookings from './pages/MyBookings.jsx';
import Staff from './pages/Staff.jsx';

const PAGES = [['/', 'Home'], ['/about', 'About'], ['/menu', 'Menu'], ['/contact', 'Contact'], ['/reserve', 'Reserve']];

function Nav({ route }) {
  const { user, signOut, isStaff } = useAuth();
  const { theme, setTheme } = useTheme();
  const toast = useToast();
  const pages = PAGES.concat(isStaff ? [['/staff', 'Staff']] : []).concat(user && !isStaff ? [['/my-bookings', 'My bookings']] : []);
  const name = user ? ([user.first_name, user.last_name].join(' ').trim() || user.username) : '';
  return (
    <header className="top">
      <div className="brand"><b>Terracotta Table</b><span>Reservations powered by TableEase</span></div>
      <div className="navr">
        <nav className="seg" aria-label="Choose a page">
          {pages.map(([p, l]) => <button key={p} type="button" aria-pressed={route === p} onClick={() => go(p)}>{l}</button>)}
        </nav>
        {user
          ? <button type="button" className="btn small signbtn" title="Sign out" onClick={async () => { await signOut(); go('/'); toast('Signed out.'); }}>{name} · Sign out</button>
          : <button type="button" className="btn small signbtn" onClick={() => go('/sign-in')}>Sign in</button>}
        <button type="button" className="themebtn" aria-label={'Switch to ' + (theme === 'light' ? 'dark' : 'light') + ' mode'} title={(theme === 'light' ? 'Dark' : 'Light') + ' mode'}
          onClick={() => setTheme(theme === 'light' ? 'dark' : 'light')} dangerouslySetInnerHTML={{ __html: theme === 'light' ? MOON : SUN }} />
      </div>
    </header>
  );
}

function Footer() {
  return (
    <footer className="foot2"><div className="foot-grid">
      <div className="foot-col"><p className="foot-brand">{RINFO.name}</p><p className="foot-tag">Book your table online.</p></div>
      <div className="foot-col"><p className="foot-h">Visit</p><p>{RINFO.addr}</p><p>{RINFO.phone}</p></div>
      <div className="foot-col"><p className="foot-h">Hours</p><p>Tuesday to Sunday</p><p>{fmtT(17 * 60)} to 10:00 PM</p><p className="muted">Closed Mondays</p></div>
    </div><div className="foot-base"><span>© 2026 {RINFO.name}</span><span>Reservations powered by TableEase</span></div></footer>
  );
}

function Shell({ route }) {
  const { isStaff } = useAuth();
  const { d, dish } = useDishes();
  const { theme } = useTheme();
  const tinted = route === '/' || route === '/menu';
  // each dish tints the accent colour on Home and Menu, exactly like the demo
  const c = theme === 'light' ? d.al : d.ac;
  const style = { '--glow': d.glow };
  if (tinted) Object.assign(style, { '--accent': c, '--tint': c, '--accent-soft': `color-mix(in srgb,${c} 18%,var(--surface))`, '--on-accent': theme === 'light' ? '#fff' : '#14100c' });
  useEffect(() => { document.title = 'Terracotta Table · Reservations'; }, [dish]);

  let page;
  switch (route) {
    case '/': page = <Home />; break;
    case '/menu': page = <Menu />; break;
    case '/about': page = <About />; break;
    case '/contact': page = <Contact />; break;
    case '/reserve': page = <Reserve />; break;
    case '/manage': page = <Manage />; break;
    case '/sign-in': page = <SignIn />; break;
    case '/sign-up': page = <SignUp />; break;
    case '/forgot': page = <Forgot />; break;
    case '/my-bookings': page = <MyBookings />; break;
    case '/staff': page = <Staff />; break;
    default: page = <div className="page"><header className="pg-head"><span className="kicker">404</span><h1>Page not <em>found</em></h1></header><button type="button" className="btn primary" onClick={() => go('/')}>Back home</button></div>;
  }
  return (
    <div className="wrap" id="app" style={style}>
      <Nav route={route} />
      {page}
      {!(route === '/staff' && isStaff) && <Footer />}
    </div>
  );
}

export default function App() {
  const route = useRoute();
  return <Providers route={route}><Defs /><Shell route={route} /></Providers>;
}
