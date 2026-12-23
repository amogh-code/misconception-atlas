// The start page: a map that shows what it does before you press anything.
import { $, el, spring, calm } from './kit.js';
import { typeset } from './typeset.js';
import { toys } from './toys.js';
import { predict } from '../engine/play.js';
import { read } from '../engine/problem.js';
import { show } from '../engine/num.js';

const FLAG = '<svg viewBox="0 0 40 52" aria-hidden="true"><ellipse cx="7" cy="51" rx="8" ry="2.6" fill="rgba(40,20,20,.3)"/><path d="M4 51V6" stroke="#241c1c" stroke-width="3.2" stroke-linecap="round"/><path d="M4 5q14-6 33 5-14 9-33 13z" fill="#c8102e"/></svg>';
const thrown = [
  { sum: '1/2 + 1/3', a: '2/5', name: 'Tops and Bottoms', x: 201, y: 301 }, { sum: '0.45 > 0.6', name: 'Longer Is Larger', x: 566, y: 281 },
  { sum: '3x = 12', a: 'x = 9', name: 'Take the Three Away', x: 1070, y: 340 }, { sum: '52 - 38', a: '26', name: 'Small From Big', x: 540, y: 412 }, { sum: '(x+3)^2', a: 'x^2 + 9', name: 'Square Each Bit', x: 885, y: 205 },
];
const words = t => typeset(t.a ? `${t.sum} = ${t.a}` : t.sum).replace('3x = 12 = x = 9', '3x = 12, x = 9');

// runs a loop only while it can be seen
function whileSeen(node, start) { let stop = null; new IntersectionObserver(([e]) => { if (e.isIntersecting && !stop) stop = start(); else if (!e.isIntersecting && stop) { stop(); stop = null; } }, { threshold: 0.15 }).observe(node); }
function timer() { const ids = new Set(); return { later(f, ms) { const id = setTimeout(() => { ids.delete(id); f(); }, ms); ids.add(id); }, clear() { for (const id of ids) clearTimeout(id); ids.clear(); } }; }

// throws wrong answers at a map and leaves a flag for each
function thrower(root, spots, where, from) {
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

// hero
{ const roll = $('#heroroll'), wall = $('.wall'), box = $('#heromap'), at = t => { const W = box.clientWidth, H = box.clientHeight, z = Math.max(W / 1280, H / 800), a = box.getBoundingClientRect(), b = wall.getBoundingClientRect(); return [(t.x - 640) * z + W / 2 + a.left - b.left, (t.y - 400) * z + H / 2 + a.top - b.top]; };
  const img = $('img', box), open = () => { spring({ from: 0.02, to: 1, stiffness: 60, damping: 11, onUpdate: v => roll.style.setProperty('--drop', Math.max(0.02, v)), onDone: () => whileSeen(wall, thrower(wall, thrown, at, () => [innerWidth < 900 ? wall.clientWidth * 0.5 : -40, wall.clientHeight + 60])) }); };
  if (img.complete) open(); else { img.addEventListener('load', open, { once: true }); img.addEventListener('error', () => roll.style.setProperty('--drop', 1), { once: true }); } }

// the guess: you predict a pupil's next mistake, which is what the whole thing does
{ const box = $('#guess'), CROSS = '<svg viewBox="0 0 46 46" role="img" aria-label="marked wrong"><path d="M8 8l30 30M38 8L8 38"/></svg>', next = predict('longer-decimal-is-bigger', [read('0.45 > 0.6').problem]), says = show(next.says), pair = next.p.items.map(show), other = pair.find(s => s !== says), digits = s => s.split('.')[1];
  const chips = el('div', { class: 'chips' }), q = el('p', { class: 'q' }, 'A pupil wrote that. Which will they say is bigger now?'); box.append(el('div', { class: 'line', html: `<span>0.45 &gt; 0.6</span>${CROSS}` }), q, chips);
  for (const s of pair) chips.append(el('span', {}, el('button', { class: 'chip', 'data-touch': '', onclick: () => {
    chips.remove(); q.remove(); const big = Number(digits(says)), small = Number(digits(other)); box.append(el('div', { class: 'line wrote', html: `<span>${says} &gt; ${other}</span>` }), el('div', { class: 'stacks', role: 'img', 'aria-label': `${big} is a tall stack, ${small} is a short one`, html: `<div class="hot"><i style="height:100px"></i>${big}</div><div><i style="height:${Math.max(7, 100 * small / big)}px"></i>${small}</div>` }),
      el('p', { class: 'tell', role: 'status' }, s === says ? `You just read a mind. To them it is ${big} against ${small}.` : `They said ${says}. To them it is ${big} against ${small}.`)); } }, s))); }

// our take: the teacher's cross picks itself up and becomes a flag
{ const svg = $('#cross'), P = { a0: [[62, 34], [69, 28], [160, 146], [153, 152]], b0: [[153, 28], [160, 34], [69, 152], [62, 146]], a1: [[106, 40], [112, 40], [112, 158], [106, 158]], b1: [[110, 40], [168, 56], [110, 84], [110, 62]] }, pts = p => p.map(q => q.map(v => v.toFixed(1)).join()).join(' '), mix = (A, B, t) => A.map((q, i) => q.map((v, j) => v + (B[i][j] - v) * t));
  svg.innerHTML = `<g stroke="#b9d0e4" stroke-width="1.2">${[32, 58, 84, 110, 136, 162].map(y => `<path d="M0 ${y}h220"/>`).join('')}</g><path d="M22 0v190" stroke="#e59aa4" stroke-width="1.4"/><text x="110" y="106" text-anchor="middle" style="font:400 30px Kalam" fill="#1d3f8f">52 − 38 = 26</text><polygon id="pa" fill="#c8102e"/><polygon id="pb" fill="#c8102e"/><g id="lab" opacity="0"><rect x="44" y="160" width="132" height="24" fill="#c8102e"/><text x="110" y="178" text-anchor="middle" style="font:700 20px Khand" fill="#fff">Small From Big</text></g>`;
  const a = $('#pa', svg), b = $('#pb', svg), lab = $('#lab', svg), text = $('text', svg), set = t => { a.setAttribute('points', pts(mix(P.a0, P.a1, t))); b.setAttribute('points', pts(mix(P.b0, P.b1, t))); a.setAttribute('fill', t > 0.5 ? '#241c1c' : '#c8102e'); lab.setAttribute('opacity', Math.max(0, Math.min(1, t * 2 - 1))); text.setAttribute('opacity', 1 - Math.max(0, Math.min(1, t)) * 0.75); }; set(0); const s = calm.matches ? null : spring({ from: 0, to: 0.0001, stiffness: 70, damping: 9, onUpdate: set });
  whileSeen($('#take'), () => { if (calm.matches) { set(1); return () => {}; } const q = timer(), beat = on => { s.to(on ? 1 : 0); q.later(() => beat(!on), on ? 4200 : 1700); }; q.later(() => beat(true), 1300); return () => { q.clear(); }; }); }

// three pictures that run
const scenes = [
  (() => { const box = $('#s1'), Z = 1.25, img = el('img', { src: 'start/map.webp', alt: '', width: 1600, height: 1000 }); img.style.cssText = 'position:absolute;width:1600px;height:1000px;max-width:none'; box.append(img); const place = () => { img.style.left = `${box.clientWidth / 2 - 260 * Z}px`; img.style.top = `${box.clientHeight * 0.6 - 300 * Z}px`; }; place(); new ResizeObserver(place).observe(box);
    return thrower(box, [thrown[0]], t => [box.clientWidth / 2 + (t.x - 260) * Z, box.clientHeight * 0.6 + (t.y - 300) * Z], () => [box.clientWidth * 0.15, box.clientHeight + 40]); })(),
  (() => { const env = el('div', { class: 'envelope' }, el('div', { class: 'slip', html: typeset('4/6') }), el('div', { class: 'body' }), el('div', { class: 'flap' }), el('div', { class: 'wax' })), ask = el('div', { class: 'ask' }), put = a => { ask.innerHTML = `${typeset('3/4 + 1/2')} = <u>${a ? typeset('4/6') : '<span class="bx"></span>'}</u>`; }; put(false); $('#s2').append(el('div', { class: 'mid set' }, env, ask));
    return () => { if (calm.matches) { put(true); env.classList.add('open'); return () => {}; } const q = timer(), loop = () => { env.classList.remove('open'); put(false); q.later(() => put(true), 1300); q.later(() => env.classList.add('open'), 2200); q.later(loop, 5200); }; loop(); return () => q.clear(); }; })(),
  (() => { const box = $('#s3'), mk = n => { const c = el('canvas', { width: 800, height: 340 }); return [c, el('div', {}, c, el('span', {}, n))]; }, [a, A] = mk('In your head'), [b, B] = mk('Out here'); box.append(el('div', { class: 'duo' }, A, B)); const fit = () => box.style.setProperty('--sh', `${box.clientHeight / 2}px`); fit(); new ResizeObserver(fit).observe(box); const list = ['push', 'moon', 'fall']; let k = 0;
    const draw = (t, s) => { for (const [c, real] of [[a, false], [b, true]]) { const x = c.getContext('2d'); x.setTransform(2, 0, 0, 2, 0, 0); x.globalAlpha = 1; t.draw(x, 400, 170, Math.min(s, t.secs - 0.01), real); } }; draw(toys.push, 2);
    return () => { if (calm.matches) { draw(toys.push, toys.push.secs * 0.8); return () => {}; } let id, t0 = 0; const step = now => { t0 ||= now; const t = toys[list[k % 3]], s = (now - t0) / 1000; if (s > t.secs + 0.8) { k++; t0 = now; } draw(t, s); id = requestAnimationFrame(step); }; id = requestAnimationFrame(step); return () => cancelAnimationFrame(id); }; })(),
];
{ const box = $('#steps'), steps = [...box.children], dots = [...$('#dots').children], phone = matchMedia('(max-width:899px)'); let on = -1, stop = null, seen = false, held = false; const q = timer();
  const pick = i => { if (i === on && stop) return; stop?.(); stop = null; on = i; steps.forEach((s, k) => s.classList.toggle('on', k === i)); dots.forEach((d, k) => d.classList.toggle('on', k === i)); if (seen) stop = scenes[i](); q.clear(); if (seen && !held && !phone.matches && !calm.matches) q.later(() => pick((i + 1) % 3), 5400); };
  steps.forEach((s, i) => { s.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') { held = true; pick(i); } }); s.addEventListener('focus', () => { held = true; pick(i); }); });
  let wait = 0; box.addEventListener('scroll', () => { cancelAnimationFrame(wait); wait = requestAnimationFrame(() => { const m = box.scrollLeft + box.clientWidth / 2; let best = 0, d = 1e9; steps.forEach((s, i) => { const k = Math.abs(s.offsetLeft + s.offsetWidth / 2 - m); if (k < d) { d = k; best = i; } }); if (best !== on) pick(best); }); }, { passive: true });
  steps.forEach((s, k) => s.classList.toggle('on', !k)); dots[0].classList.add('on');
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen) pick(Math.max(0, on)); else { stop?.(); stop = null; q.clear(); } }, { threshold: 0.2 }).observe(box); }

// back again?
let kept = 0, seen = false; try { seen = !!localStorage.getItem('atlas:seen'); const f = JSON.parse(localStorage.getItem('atlas:flags') || '{}'); kept = (f.maths?.length || 0) + (f.science?.length || 0); } catch { /* storage is off: greet as new */ }
if (seen) { $('#skip').textContent = 'Welcome back. Skip'; if (kept) $('.facts').replaceChildren(el('li', {}, `${kept} ${kept === 1 ? 'flag' : 'flags'} on your map`)); }
addEventListener('keydown', e => { if (e.metaKey || e.ctrlKey || e.altKey) return; if (e.key === 'Escape' || (e.key === 'Enter' && (e.target === document.body || e.target === document.documentElement))) location.href = 'play.html'; });

// fetch the map while the page is being read, so Start is instant
addEventListener('load', () => { if (navigator.connection?.saveData) return; (window.requestIdleCallback || setTimeout)(() => { for (const [href, as] of [['data/maths.json', 'fetch'], ['data/maths.land', 'fetch']]) document.head.append(el('link', { rel: 'prefetch', href, as, crossorigin: 'anonymous' })); document.head.append(el('link', { rel: 'modulepreload', href: 'js/main.js' })); }); });
