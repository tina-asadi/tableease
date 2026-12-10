import { useEffect, useRef, useState } from 'react';
import { go } from '../router.js';
import { useDishes } from '../app-context.jsx';
import { DISHES, MENU, DIETKEY } from '../data.js';
import { plateImg } from '../art.js';
import { useSwipe } from './Home.jsx';
import { useEnter } from '../hooks.js';

const slug = (c) => c.toLowerCase().replace(/[^a-z]+/g, '-');

function FullMenu() {
  return (
    <section className="fullmenu" aria-labelledby="fm-h">
      <div className="fm-head"><h2 id="fm-h">The full <em>menu</em></h2><p>Served 5:00 to 10:00 PM, Tuesday to Sunday. Please tell your server about any allergies.</p></div>
      <nav className="fm-jump" aria-label="Jump to a menu section">{MENU.map((m) => <a key={m.cat} href={'#/menu'} onClick={(e) => { e.preventDefault(); document.getElementById('m-' + slug(m.cat))?.scrollIntoView({ behavior: 'smooth' }); }}>{m.cat}</a>)}</nav>
      <p className="fm-key small">V vegetarian · VG vegan · GF gluten-free · N contains nuts</p>
      {MENU.map((m) => (
        <section key={m.cat} className="msec" id={'m-' + slug(m.cat)} aria-labelledby={'h-' + slug(m.cat)}>
          <h3 id={'h-' + slug(m.cat)}>{m.cat}</h3>
          <ul className="menulist">{m.items.map((x) => (
            <li key={x[0]} className={'mi' + (x[3] ? ' pop' : '')}><div><b>{x[0]}</b>{x[3] ? <span className="badge">Most popular</span> : null}{x[4] ? <abbr className="diet" title={DIETKEY[x[4]]}>{x[4]}</abbr> : null}<small>{x[1]}</small></div><span className="mp">${x[2]}</span></li>
          ))}</ul>
        </section>
      ))}
      <div className="cta"><h2>Hungry? Save your <em>table</em>.</h2><p>Pick your party size and see exactly which tables are free tonight.</p><button type="button" className="btn primary big" onClick={() => go('/reserve')}>Reserve a table</button></div>
    </section>
  );
}

export default function Menu() {
  const { dish, slide, goto, offset, d } = useDishes();
  const swipe = useSwipe(slide);
  // an item that has to travel far (wrapping around the carousel) skips the slide transition
  const prev = useRef({});
  const jumps = {};
  DISHES.forEach((_, i) => { const o = offset(i); jumps[i] = prev.current[i] != null && Math.abs(o - prev.current[i]) > 2; });
  useEffect(() => { DISHES.forEach((_, i) => { prev.current[i] = offset(i); }); });
  const info = useRef();
  useEnter([info], dish, 560);

  return (
    <>
      <section className="mh" id="hero" style={{ '--glow': d.glow }} aria-roledescription="carousel" aria-label="Most popular and must-try dishes" {...swipe}>
        <div className="mh-left"><span className="kicker">Most popular · must try</span>
          <div className="cflow" id="cflow"><div className="cf-glow" />
            {DISHES.map((x, i) => { const o = offset(i); return (
              <button key={i} type="button" className={'cf-item' + (jumps[i] ? ' jump' : '')} style={{ '--d': o, '--a': Math.abs(o) }} aria-label={x.cat + ': ' + x.name + x.em} aria-current={i === dish} onClick={() => goto(i)}>
                <span className="cf-bezel"><span className="cf-plate" dangerouslySetInnerHTML={{ __html: plateImg(i) }} /></span>
              </button>); })}
          </div>
          <div className="cf-ctl">
            <button type="button" className="arrow" aria-label="Previous dish" onClick={() => slide(-1)}>←</button>
            <div className="cf-tabs" role="tablist" aria-label="Choose a dish">{DISHES.map((x, i) => <button key={i} type="button" role="tab" className="cf-tab" aria-selected={i === dish} onClick={() => goto(i)}>{x.cat}</button>)}</div>
            <button type="button" className="arrow" aria-label="Next dish" onClick={() => slide(1)}>→</button>
          </div>
        </div>
        <div className="cf-info" id="cf-info" ref={info} aria-live="polite">
          <span className="kicker">{d.cat} · {d.tag}</span>
          <h1 className="dish-name">{d.name}<em>{d.em}</em></h1>
          <p className="dish-desc">{d.desc}</p>
          <div className="dish-meta"><span className="price">${d.price}</span><button type="button" className="btn primary" onClick={() => go('/reserve')}>Reserve a table</button></div>
        </div>
      </section>
      <FullMenu />
    </>
  );
}
