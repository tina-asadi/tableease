import { Link } from '../components/ui.jsx';

export default function Home() {
  return (
    <div className="stack">
      <section className="hero">
        <div>
          <p className="eyebrow">Tuesday to Sunday, from 5 PM</p>
          <h1>Pick your table.</h1>
          <p className="lead">See how busy each time will be, choose your exact table on the floor plan, and get a booking number in seconds.</p>
          <div className="row"><Link to="/reserve" className="btn">Reserve a table</Link><Link to="/menu" className="btn ghost">See the menu</Link></div>
        </div>
        <img src="/img/starter.webp" alt="Charred octopus with romesco" width="420" height="420" />
      </section>
      <section className="grid3">
        <article className="card"><h3>See the crowd</h3><p>Every time is marked quiet, moderate, busy or full before you book.</p></article>
        <article className="card"><h3>Choose your table</h3><p>Window, main hall or patio. Only tables that fit your party are offered.</p></article>
        <article className="card"><h3>Join the waitlist</h3><p>Time full? Get in line. When a table frees up you get a 15 minute hold.</p></article>
      </section>
    </div>
  );
}
