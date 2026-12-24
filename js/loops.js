// Shared by the pages around the map: loops that rest when nobody is looking, and the two moves the whole
// site is built on, a wrong answer landing on a map and a teacher's cross turning into a flag.
import { $, el, spring, calm } from './kit.js';
import { typeset } from './typeset.js';

export const FLAG = '<svg viewBox="0 0 40 52" aria-hidden="true"><ellipse cx="7" cy="51" rx="8" ry="2.6" fill="rgba(40,20,20,.3)"/><path d="M4 51V6" stroke="#241c1c" stroke-width="3.2" stroke-linecap="round"/><path d="M4 5q14-6 33 5-14 9-33 13z" fill="#c8102e"/></svg>';
export const words = t => typeset(t.a ? `${t.sum} = ${t.a}` : t.sum).replace('3x = 12 = x = 9', '3x = 12, x = 9');

export function whileSeen(node, start, threshold = 0.15) { let stop = null; new IntersectionObserver(([e]) => { if (e.isIntersecting && !stop) stop = start(); else if (!e.isIntersecting && stop) { stop(); stop = null; } }, { threshold }).observe(node); }
export function timer() { const ids = new Set(); return { later(f, ms) { const id = setTimeout(() => { ids.delete(id); f(); }, ms); ids.add(id); }, clear() { for (const id of ids) clearTimeout(id); ids.clear(); } }; }

// throws wrong answers at a map and leaves a flag for each
export function thrower(root, spots, where, from) {
  const flag = t => { const [x, y] = where(t), f = el('div', { class: 'flagged', html: `${FLAG}<span>${t.name}</span>` }); f.style.translate = `${x}px ${y}px`; root.append(f); const half = f.lastChild.offsetWidth / 2 + 8, W = root.clientWidth; f.style.setProperty('--nudge', `${Math.max(half - x, Math.min(0, W - half - x))}px`); return f; };
  return () => {
    const q = timer(), live = []; if (calm.matches) { for (const t of spots) live.push(flag(t)); return () => live.forEach(f => f.remove()); }
    const go = i => {
      if (i === spots.length) { q.later(() => { for (const f of live) f.animate([{ opacity: 1 }, { opacity: 0, transform: 'translateY(-14px)' }], { duration: 420, fill: 'forwards' }).onfinish = () => f.remove(); live.length = 0; q.later(() => go(0), 700); }, 3200); return; }
      const t = spots[i], s = el('div', { class: 'scrap', html: `<div class="chip">${words(t)}</div>` }); root.append(s); const w = s.offsetWidth, h = s.offsetHeight, [x0, y0] = from(), [x1, y1] = where(t), up = Math.max(80, root.clientHeight * 0.3), n = 16, k = [];
      for (let j = 0; j <= n; j++) { const p = j / n, z = 1 + Math.sin(Math.PI * p) * 0.35 - 0.45 * p; k.push({ transform: `translate(${x0 + (x1 - x0) * p - w / 2}px,${y0 + (y1 - y0) * p - Math.sin(Math.PI * p) * up - h / 2}px) rotate(${(1 - p) * -150 - 5}deg) scale(${z})` }); }
      s.animate(k, { duration: 900, easing: 'cubic-bezier(.3,.1,.6,1)', fill: 'both' }).onfinish = () => { s.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 160, fill: 'forwards' }).onfinish = () => s.remove(); const f = flag(t); live.push(f); f.animate([{ transform: 'scale(.2) rotate(-30deg)' }, { transform: 'scale(1.12) rotate(6deg)', offset: 0.55 }, { transform: 'none' }], { duration: 520, easing: 'ease-out' }); q.later(() => go(i + 1), 1150); };
    };
    q.later(() => go(0), 500); return () => { q.clear(); root.querySelectorAll('.scrap,.flagged').forEach(e => e.remove()); };
  };
}

// A paper cross made of two strips. One strip swings upright and becomes the pole, the other folds into the flag.
const P = { a0: [[62, 34], [69, 28], [160, 146], [153, 152]], b0: [[153, 28], [160, 34], [69, 152], [62, 146]], a1: [[106, 40], [112, 40], [112, 158], [106, 158]], b1: [[110, 40], [168, 56], [110, 84], [110, 62]] };
const pts = p => p.map(q => q.map(v => v.toFixed(1)).join()).join(' '), mix = (A, B, t) => A.map((q, i) => q.map((v, j) => v + (B[i][j] - v) * t));
export function crossToFlag(svg, { color = '#c8102e', onset } = {}) {
  const g = document.createElementNS('http://www.w3.org/2000/svg', 'g'); g.innerHTML = '<polygon fill="#c8102e"/><polygon fill="#c8102e"/>'; svg.append(g); const [pole, sail] = g.children;
  const set = t => { pole.setAttribute('points', pts(mix(P.a0, P.a1, t))); sail.setAttribute('points', pts(mix(P.b0, P.b1, t))); pole.setAttribute('fill', t > 0.5 ? '#241c1c' : '#c8102e'); sail.setAttribute('fill', t > 0.5 ? color : '#c8102e'); onset?.(t); }; set(0);
  let s = null; return { set, to(v) { if (calm.matches) { set(v); return; } if (s) s.to(v); else s = spring({ from: 0, to: v, stiffness: 70, damping: 9, onUpdate: set }); } };
}
// the paper from Our take: a marked sum whose cross keeps turning into a flag
export function markedPaper(svg, seenBy = svg, loop = true) {
  svg.innerHTML = `<g stroke="#b9d0e4" stroke-width="1.2">${[32, 58, 84, 110, 136, 162].map(y => `<path d="M0 ${y}h220"/>`).join('')}</g><path d="M22 0v190" stroke="#e59aa4" stroke-width="1.4"/><text x="110" y="106" text-anchor="middle" style="font:400 30px Kalam" fill="#1d3f8f">52 − 38 = 26</text>`;
  const text = $('text', svg); if (!loop) { crossToFlag(svg); return; }
  const lab = document.createElementNS('http://www.w3.org/2000/svg', 'g'); lab.innerHTML = '<rect x="44" y="160" width="132" height="24" fill="#c8102e"/><text x="110" y="178" text-anchor="middle" style="font:700 20px Khand" fill="#fff">Small From Big</text>';
  const m = crossToFlag(svg, { onset: t => { lab.setAttribute('opacity', Math.max(0, Math.min(1, t * 2 - 1))); text.setAttribute('opacity', 1 - Math.max(0, Math.min(1, t)) * 0.75); } }); svg.append(lab);
  whileSeen(seenBy, () => { if (calm.matches) { m.set(1); return () => {}; } const q = timer(), beat = on => { m.to(on ? 1 : 0); q.later(() => beat(!on), on ? 4200 : 1700); }; q.later(() => beat(true), 1300); return () => q.clear(); });
}

// swipe rails on phones: keep the dots under them honest
export function swipe(box, dots, items = [...box.children]) {
  const marks = items.map(() => { const i = el('i'); dots.append(i); return i; }); let id = 0;
  const mark = () => { const m = box.scrollLeft + box.clientWidth / 2; let on = 0, d = 1e9; items.forEach((s, i) => { const k = Math.abs(s.offsetLeft - box.offsetLeft + s.offsetWidth / 2 - m); if (k < d) { d = k; on = i; } }); if (box.scrollLeft < 4) on = 0; else if (box.scrollLeft > box.scrollWidth - box.clientWidth - 4) on = items.length - 1; marks.forEach((x, k) => x.classList.toggle('on', k === on)); };
  box.addEventListener('scroll', () => { cancelAnimationFrame(id); id = requestAnimationFrame(mark); }, { passive: true }); mark();
}

// Enter starts the map from any page, as long as nothing else has the focus
export const enterStarts = () => addEventListener('keydown', e => { if (e.metaKey || e.ctrlKey || e.altKey || e.key !== 'Enter') return; if (e.target === document.body || e.target === document.documentElement) location.href = 'play.html'; });
