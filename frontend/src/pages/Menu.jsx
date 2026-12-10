import { menu } from '../util.js';

export default function Menu() {
  const cats = [...new Set(menu.map((m) => m.cat))];
  return (
    <div className="stack">
      <h1>Menu</h1>
      <p className="muted">Sample menu for the course project. V = vegetarian, GF = gluten free.</p>
      {cats.map((c) => (
        <section key={c} aria-labelledby={`m-${c}`}>
          <h2 id={`m-${c}`}>{c}</h2>
          <div className="grid2">
            {menu.filter((m) => m.cat === c).map((m) => (
              <article className="card dish" key={m.name}>
                {m.img && <img src={`/img/${m.img}`} alt="" width="84" height="84" />}
                <div>
                  <h3>{m.name} <span className="price">{m.price}</span></h3>
                  <p>{m.desc}</p>
                  {m.tags.map((t) => <span className="tag" key={t}>{t}</span>)}
                </div>
              </article>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
