// Small helpers shared by the page.
export const $ = (s, e = document) => e.querySelector(s);
export const calm = globalThis.matchMedia ? matchMedia('(prefers-reduced-motion: reduce)') : { matches: true };
export function el(tag, props = {}, ...kids) {
  const e = document.createElement(tag);
  for (const k in props) { const v = props[k]; if (v == null || v === false) continue; if (k === 'html') e.innerHTML = v; else if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else if (k in e && k !== 'list' && typeof v !== 'object') e[k] = v; else e.setAttribute(k, v); }
  e.append(...kids.filter(k => k != null)); return e;
}
// Everything moves on the shared spring. If that script has not arrived, a small copy of the idea stands in.
export function spring(o) {
  if (window.Amogh?.spring) return window.Amogh.spring(o);
  let { from = 0, to = 1, onUpdate, onDone, stiffness = 210, damping = 15 } = o, x = from, v = 0, id = 0, last = 0;
  const step = now => { const dt = Math.min(0.032, last ? (now - last) / 1000 : 0.016); last = now; for (let i = 0; i < 4; i++) { v += ((to - x) * stiffness - v * damping) * dt / 4; x += v * dt / 4; }
    if (calm.matches || (Math.abs(to - x) < Math.abs(to - from) / 1000 + 1e-5 && Math.abs(v) < Math.abs(to - from) / 100 + 1e-4)) { onUpdate(to); id = last = 0; onDone?.(); return; } onUpdate(x); id = requestAnimationFrame(step); };
  id = requestAnimationFrame(step); return { to(g) { to = g; if (!id) id = requestAnimationFrame(step); }, stop() { cancelAnimationFrame(id); id = last = 0; } };
}
export const wait = ms => new Promise(r => setTimeout(r, calm.matches ? Math.min(ms, 60) : ms));
export const ease = t => t < 0 ? 0 : t > 1 ? 1 : t * t * (3 - 2 * t);
export const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
