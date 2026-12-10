import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { N, DISHES } from './data.js';
import { REDUCED } from './lib.js';

/* Toast message at the bottom of the screen */
const ToastCtx = createContext(() => {});
export const useToast = () => useContext(ToastCtx);

/* Theme (dark first, light on request) */
const ThemeCtx = createContext(null);
export const useTheme = () => useContext(ThemeCtx);

/* The dish slider shared by Home and Menu */
const DishCtx = createContext(null);
export const useDishes = () => useContext(DishCtx);

export function Providers({ children, route }) {
  const [msg, setMsg] = useState('');
  const timer = useRef();
  const toast = useCallback((m) => { setMsg(m); clearTimeout(timer.current); timer.current = setTimeout(() => setMsg(''), 3800); }, []);

  const [theme, setThemeState] = useState(() => document.documentElement.getAttribute('data-theme') === 'light' ? 'light' : 'dark');
  const setTheme = useCallback((t) => {
    setThemeState(t); document.documentElement.setAttribute('data-theme', t);
    try { localStorage.setItem('te-theme', t); } catch { /* storage blocked */ }
  }, []);

  const [spin, setSpin] = useState(0);
  const [auto, setAuto] = useState(true);
  const dish = ((spin % N) + N) % N;
  const offset = useCallback((i) => { let d = ((i - dish) % N + N) % N; if (d > Math.floor(N / 2)) d -= N; return d; }, [dish]);
  const slide = useCallback((d) => setSpin((s) => s + d), []);
  const goto = useCallback((k) => { const d = offset(k); if (d) setSpin((s) => s + d); }, [offset]);

  // automatic slideshow on the home page only, like the prototype
  useEffect(() => {
    if (!auto || REDUCED || route !== '/') return undefined;
    const t = setTimeout(() => { if (!document.hidden) slide(1); else setSpin((s) => s); }, 6500);
    return () => clearTimeout(t);
  }, [auto, route, spin, slide]);

  // arrow keys move the slider on Home and Menu
  useEffect(() => {
    if (route !== '/' && route !== '/menu') return undefined;
    const on = (e) => {
      if ((e.key === 'ArrowRight' || e.key === 'ArrowLeft') && !/INPUT|SELECT|TEXTAREA/.test(e.target.tagName || '')) slide(e.key === 'ArrowRight' ? 1 : -1);
    };
    document.addEventListener('keydown', on);
    return () => document.removeEventListener('keydown', on);
  }, [route, slide]);

  return (
    <ToastCtx.Provider value={toast}>
      <ThemeCtx.Provider value={{ theme, setTheme }}>
        <DishCtx.Provider value={{ dish, spin, auto, setAuto, slide, goto, offset, d: DISHES[dish] }}>
          {children}
          <div id="toast" role="status" aria-live="polite" hidden={!msg}>{msg}</div>
        </DishCtx.Provider>
      </ThemeCtx.Provider>
    </ToastCtx.Provider>
  );
}
