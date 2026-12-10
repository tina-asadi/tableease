import { go } from '../router.js';
import { PHOTOS, RINFO } from '../data.js';
import { fmtT } from '../lib.js';

const ALT = { starter: 'Charred octopus with romesco', grill: 'Herb-grilled pork chop', seafood: 'Garlic prawns', roast: 'Thyme-roasted chicken' };

export function About() {
  return (
    <div className="page">
      <header className="pg-head"><span className="kicker">About the restaurant</span><h1>Cooking over fire, <em>sharing at the table</em></h1><p>Terracotta Table is a neighbourhood restaurant built around an open oak fire, honest ingredients and a room that feels like a friend’s dining table.</p></header>
      <section className="two">
        <div><h2>Our story</h2><p>We opened to bring people back to the table: slow evenings, shared plates and food cooked with live fire. Everything on the menu starts with a simple question. Can it be made better with smoke, salt and patience?</p><p>Our tables are set one by one, so every guest gets the seat that suits the evening, a quiet corner for two or a long table for the whole family.</p></div>
        <div className="chefcard"><div className="chefmono" aria-hidden="true">EM</div><div><span className="label">Chef de cuisine</span><h3>Elena Marchetti</h3><p className="muted" style={{ margin: '6px 0 0' }}>Elena trained across Italy and Spain before bringing her wood-fire cooking home. She writes the menu around what the farms deliver each week.</p></div></div>
      </section>
      <section><h2>What we believe</h2><div className="three">
        <div className="card"><h3>Fire first</h3><p className="muted">Oak and embers do the work. Nothing is rushed.</p></div>
        <div className="card"><h3>Local, seasonal</h3><p className="muted">We buy from nearby farms and fisheries and change the menu with the season.</p></div>
        <div className="card"><h3>Room for everyone</h3><p className="muted">Accessible tables, vegetarian and vegan dishes, and staff who happily adapt for allergies.</p></div>
      </div></section>
      <section><h2>From the kitchen</h2><div className="gallery">{Object.keys(PHOTOS).map((k) => <img key={k} src={PHOTOS[k]} alt={ALT[k]} loading="lazy" />)}</div></section>
      <div className="cta"><h2>Come and eat with us.</h2><p>Book a table in a minute. We will keep it warm.</p><div className="row" style={{ justifyContent: 'center' }}><button type="button" className="btn primary big" onClick={() => go('/reserve')}>Reserve a table</button><button type="button" className="btn big" onClick={() => go('/contact')}>Find us</button></div></div>
    </div>
  );
}

export function Contact() {
  const open = 'Tuesday to Sunday, ' + fmtT(17 * 60) + ' to 10:00 PM (last seating ' + fmtT(20 * 60 + 30) + ')';
  const map = '<svg class="mapsvg" viewBox="0 0 400 260" role="img" aria-label="Simple map showing the restaurant on the corner of two streets"><rect width="400" height="260" fill="var(--beige)"/><g stroke="var(--line)" stroke-width="14" stroke-linecap="round"><path d="M0 70H400M0 190H400M110 0V260M290 0V260"/></g><g fill="var(--surface)" opacity=".9"><rect x="130" y="86" width="140" height="88" rx="8"/><rect x="20" y="86" width="74" height="88" rx="8"/><rect x="306" y="86" width="76" height="88" rx="8"/></g><path d="M200 130c-14-18-24-28-24-40a24 24 0 0 1 48 0c0 12-10 22-24 40z" fill="var(--accent)" transform="translate(0 -4)"/><circle cx="200" cy="86" r="8" fill="var(--on-accent)"/></svg>';
  return (
    <div className="page">
      <header className="pg-head"><span className="kicker">Contact and location</span><h1>Find <em>us</em></h1></header>
      <section className="two">
        <div className="card">
          <h3>Visit</h3><p style={{ margin: '6px 0' }}>{RINFO.addr}</p><p className="muted small" style={{ margin: 0 }}>Sample address for this project.</p>
          <h3 style={{ marginTop: 18 }}>Opening hours</h3><p style={{ margin: '6px 0' }}>{open}</p><p className="muted small" style={{ margin: 0 }}>Closed Mondays.</p>
          <h3 style={{ marginTop: 18 }}>Get in touch</h3><p style={{ margin: '6px 0' }}><b>Phone</b> {RINFO.phone}</p><p style={{ margin: 0 }}><b>Email</b> {RINFO.email}</p>
          <p style={{ margin: '16px 0 0' }}><a className="btn small" style={{ textDecoration: 'none' }} target="_blank" rel="noopener noreferrer" href={'https://www.openstreetmap.org/search?query=' + encodeURIComponent(RINFO.addr)}>Open in maps</a></p>
        </div>
        <div className="card mapcard" dangerouslySetInnerHTML={{ __html: map }} />
      </section>
      <div className="cta"><h2>Parties larger than 8?</h2><p>Call us and we will arrange the room.</p><button type="button" className="btn primary big" onClick={() => go('/reserve')}>Reserve a table</button></div>
    </div>
  );
}
