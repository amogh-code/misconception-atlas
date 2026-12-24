// The start page: a map that shows what it does before you press anything.
import { $, el, spring, calm } from './kit.js';
import { typeset } from './typeset.js';
import { toys } from './toys.js';
import { whileSeen, timer, thrower, markedPaper } from './loops.js';
import { Crowd } from './crowd.js';
import { predict } from '../engine/play.js';
import { read } from '../engine/problem.js';
import { show } from '../engine/num.js';

const thrown = [
  { sum: '1/2 + 1/3', a: '2/5', name: 'Tops and Bottoms', x: 201, y: 301 }, { sum: '0.45 > 0.6', name: 'Longer Is Larger', x: 566, y: 281 },
  { sum: '3x = 12', a: 'x = 9', name: 'Take the Three Away', x: 1070, y: 340 }, { sum: '52 - 38', a: '26', name: 'Small From Big', x: 540, y: 412 }, { sum: '(x+3)^2', a: 'x^2 + 9', name: 'Square Each Bit', x: 885, y: 205 },
];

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

// the three doors: a class, a marked paper, a kept map
markedPaper($('#cross'), $('.doors'));
{ const c = new Crowd($('#few'), { few: 30, still: true }); c.ask('52 - 38', false); }

// back again?
let kept = 0, seen = false; try { seen = !!localStorage.getItem('atlas:seen'); const f = JSON.parse(localStorage.getItem('atlas:flags') || '{}'); kept = (f.maths?.length || 0) + (f.science?.length || 0); } catch { /* storage is off: greet as new */ }
if (seen) { $('#skip').textContent = 'Welcome back. Skip'; if (kept) $('.facts').replaceChildren(el('li', {}, `${kept} ${kept === 1 ? 'flag' : 'flags'} on your map`)); }
addEventListener('keydown', e => { if (e.metaKey || e.ctrlKey || e.altKey) return; if (e.key === 'Escape' || (e.key === 'Enter' && (e.target === document.body || e.target === document.documentElement))) location.href = 'play.html'; });

// fetch the map while the page is being read, so Start is instant
addEventListener('load', () => { if (navigator.connection?.saveData) return; (window.requestIdleCallback || setTimeout)(() => { for (const [href, as] of [['data/maths.json', 'fetch'], ['data/maths.land', 'fetch']]) document.head.append(el('link', { rel: 'prefetch', href, as, crossorigin: 'anonymous' })); document.head.append(el('link', { rel: 'modulepreload', href: 'js/main.js' })); }); });

// on a laptop the Start chart joins the rail once the big Start has scrolled away
new IntersectionObserver(([e]) => document.body.classList.toggle('gone', !e.isIntersecting)).observe($('#go'));
