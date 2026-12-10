import { useEffect, useRef } from 'react';
import { go } from '../router.js';
import { useDishes } from '../app-context.jsx';
import { DISHES, N } from '../data.js';
import { CHEF_SVG, plateImg } from '../art.js';
import { fmtD, fmtT, REDUCED } from '../lib.js';
import { nextDays, useBestTonight, useEnter } from '../hooks.js';

// The plate in the middle of the orbit turns out and the next one turns in.
export function Plates({ dish, spin, prevSpin }) {
  const box = useRef(null);
  const last = useRef(null);
  useEffect(() => {
    const el = box.current; if (!el) return;
    if (last.current === null) { el.innerHTML = '<div class="plate">' + plateImg(dish) + '</div>'; last.current = dish; return; }
    if (last.current === dish) return;
    last.current = dish;
    el.querySelectorAll('.plate').forEach((p, n, all) => { if (n < all.length - 1) p.remove(); });
    const old = el.querySelector('.plate'), nw = document.createElement('div');
    nw.className = 'plate'; nw.innerHTML = plateImg(dish); el.appendChild(nw);
    const dir = spin >= prevSpin.current ? 1 : -1;
    if (!REDUCED && nw.animate) {
      nw.animate([{ transform: 'rotate(' + dir * 70 + 'deg) scale(.5)', opacity: 0 }, { transform: 'rotate(0deg) scale(1)', opacity: 1 }], { duration: 950, easing: 'cubic-bezier(.2,.8,.2,1)' });
      if (old && old.animate) { const a = old.animate([{ transform: 'rotate(0deg) scale(1)', opacity: 1 }, { transform: 'rotate(' + dir * -70 + 'deg) scale(.5)', opacity: 0 }], { duration: 650, easing: 'ease-in', fill: 'forwards' }); a.onfinish = () => old.remove(); }
      else if (old) old.remove();
    } else if (old) old.remove();
  }, [dish, spin, prevSpin]);
  return <div className="plates" id="plates" ref={box} />;
}

// Swipe or drag on the hero moves the slider.
export function useSwipe(slide) {
  const x = useRef(null);
  return {
    onPointerDown: (e) => { if (e.target.closest('.arrow,.cf-tab,.btn')) return; x.current = e.clientX; },
    onPointerUp: (e) => { if (x.current == null) return; const dx = e.clientX - x.current; x.current = null; if (Math.abs(dx) > 45) slide(dx < 0 ? 1 : -1); },
  };
}

export default function Home() {
  const { dish, spin, auto, setAuto, slide, goto, d } = useDishes();
  const best = useBestTonight();
  const swipe = useSwipe(slide);
  const prevSpin = useRef(spin);
  useEffect(() => { prevSpin.current = spin; }, [spin]);
  const cat = useRef(), name = useRef(), desc = useRef(), price = useRef();
  useEnter([cat, name, desc, price], dish, 620);
  const firstOpen = nextDays().find((x) => !x.closed).iso;

  return (
    <section className="hero" id="hero" aria-roledescription="carousel" aria-label="Menu highlights" style={{ '--glow': d.glow }} {...swipe}>
      <div className="copy">
        {best && <div className="tonight"><i /><span>Next open evening <b>{fmtD(firstOpen)}</b> · <b>{best.n} tables</b> free at {fmtT(best.t)}</span></div>}
        <div className="kicker" id="h-cat" ref={cat}>{d.cat}</div>
        <h1 className="dish-name" id="h-name" ref={name}>{d.name}<em>{d.em}</em></h1>
        <p className="dish-desc" id="h-desc" ref={desc} aria-live="polite">{d.desc}</p>
        <div className="dish-meta"><span className="price" id="h-price" ref={price}>${d.price}<small id="h-note">{d.note}</small></span></div>
        <div className="cta-row">
          <button type="button" className="btn primary big" onClick={() => go('/reserve')}>Reserve a table</button>
          <button type="button" className="btn big" onClick={() => go('/menu')}>View the menu</button>
        </div>
        <div className="slider-ctl">
          <button type="button" className="arrow" aria-label="Previous dish" onClick={() => slide(-1)}>←</button>
          <div className="dots" id="h-dots">{DISHES.map((x, k) => <button key={k} type="button" aria-label={'Show ' + x.cat} aria-current={k === dish} onClick={() => goto(k)} />)}</div>
          <button type="button" className="arrow" aria-label="Next dish" onClick={() => slide(1)}>→</button>
          <button type="button" className="arrow" id="h-auto" aria-label={(auto ? 'Pause' : 'Play') + ' automatic slideshow'} onClick={() => setAuto(!auto)}>{auto ? '❚❚' : '▶'}</button>
        </div>
        <div className="prog" aria-hidden="true"><i id="h-prog" key={spin} style={auto && !REDUCED ? undefined : { animation: 'none', transform: 'scaleX(0)' }} /></div>
        <div className="chef"><span dangerouslySetInnerHTML={{ __html: CHEF_SVG }} /><div><small>Chef de cuisine</small><b>Elena Marchetti</b></div></div>
      </div>
      <div className="stage" id="stage"><div className="orbit" style={{ '--step': 360 / N + 'deg' }}><div className="pedestal" />
        <div className="ring" id="ring" style={{ '--spin': spin }}>{DISHES.map((x, k) => <button key={k} type="button" className="olabel" style={{ '--k': k }} aria-current={k === dish} onClick={() => goto(k)}>{x.cat}</button>)}</div>
        <Plates dish={dish} spin={spin} prevSpin={prevSpin} />
      </div></div>
    </section>
  );
}
