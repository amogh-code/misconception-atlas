import { $, el, spring, wait, calm } from './kit.js';
import { WallMap } from './sheet.js';
import { Book, subjects } from './book.js';
import { Stage } from './stage.js';
import { network, Pile } from './below.js';
import { read } from '../engine/problem.js';
import { rules } from '../engine/rules.js';
import { sources } from '../data/fixes.mjs';

const map = new WallMap($('#map')), page = $('#page'), say = $('#say'), plate = $('#plate'), tabs = $('#tabs'), cord = $('#cord');

// A scrap of paper flies to the map. It lands and plants a flag, splashes, or bounces off.
async function shoot(from, html, to, how = '') {
  const a = (from?.isConnected ? from : page).getBoundingClientRect(), scrap = el('div', { class: 'fly' }, el('div', { class: `chip${html.length > 9 && !html.includes('<') ? ' words' : ''}`, html })); document.body.append(scrap); if (from?.classList?.contains('chip')) from.style.visibility = 'hidden';
  const w = scrap.offsetWidth, h = scrap.offsetHeight, m = map.root.getBoundingClientRect(); if (m.top < -80 || m.top > innerHeight * 0.6) $('#room').scrollIntoView({ behavior: calm.matches ? 'auto' : 'smooth' });
  const spot = () => { const p = typeof to === 'string' ? map[map.now].at[to] : to; if (!p) { const r = map.root.getBoundingClientRect(); return [r.left + r.width * 0.5, r.top + r.height * 0.45]; } return map.where(p); };
  const x0 = a.left + a.width / 2, y0 = a.top + a.height / 2; if (to && how !== 'splash' && how !== 'right') map.goto(to); else if (to) map.goto?.(typeof to === 'string' ? to : '', 2.2); if (how === 'splash') map.fly({ ...to, z: 1.7 * map.fit });
  await new Promise(done => { let hit = false; spring({ from: 0, to: 1, stiffness: 46, damping: 11.5, onUpdate: t => { const [x1, y1] = spot(), k = Math.min(1.02, t), lift = Math.sin(Math.PI * Math.min(1, k)) * Math.min(190, innerHeight * 0.22); scrap.style.transform = `translate(${x0 + (x1 - x0) * k - w / 2}px,${y0 + (y1 - y0) * k - lift - h / 2}px) rotate(${(1 - k) * -200 - 6}deg) scale(${1 + Math.sin(Math.PI * Math.min(1, k)) * 0.5 - 0.35 * k})`; if (t > 0.985 && !hit) { hit = true; done(); } }, onDone: done }); });
  const [x, y] = spot();
  if (how === 'bounce') { map.sway(1.4); const s = innerWidth < 900 ? 0.7 : 1; let t0 = 0; await new Promise(done => { const step = now => { t0 ||= now; const t = (now - t0) / 1000; scrap.style.transform = `translate(${x - w / 2 - 330 * s * t}px,${y - h / 2 - 420 * t + 1500 * t * t}px) rotate(${-6 - 420 * t}deg) scale(.7)`; if (t < 1.1 && !calm.matches) requestAnimationFrame(step); else done(); }; requestAnimationFrame(step); }); scrap.remove(); if (from?.style) from.style.visibility = ''; return; }
  if (typeof to === 'string') map.plant(to); else map.sway(0.6);
  spring({ from: 0, to: 1, stiffness: 160, damping: 18, onUpdate: t => { scrap.style.opacity = 1 - t; }, onDone: () => scrap.remove() }); await wait(180);
}

const book = new Book({ page, say, map, shoot }), stage = new Stage({ book, map, shoot });
for (const s of Object.keys(subjects)) tabs.append(el('button', { 'aria-pressed': String(s === 'Fractions'), onclick: () => open(s) }, s)); tabs.append(el('button', { 'aria-pressed': 'false', onclick: () => pull('science') }, 'Science'));
const mark = book.mark = s => { for (const b of tabs.children) { const on = b.textContent === s; b.setAttribute('aria-pressed', String(on)); if (on) tabs.scrollTo({ left: b.offsetLeft - 60, behavior: 'smooth' }); } };
async function open(s) { mark(s); stage.stop(); plate.hidden = true; if (map.now !== 'maths') pull('maths', s); else book.askSum(book.sumFor(s)); if (map.now === 'maths') map.fly(map.homeCam()); }
async function pull(name, s = 'Fractions') { if (map.pulling) return; map.pulling = true; plate.hidden = true; cord.classList.add('used'); stage.stop(); try { const roll = map.pull(name); mark(name === 'science' ? 'Science' : s); if (name === 'science') { await map.load('science'); stage.next(); } else book.askSum(book.sumFor(s)); await roll; } finally { map.pulling = false; } }
map.addEventListener('sheet', e => { const other = e.detail === 'maths' ? 'Science' : 'Maths'; $('b', cord).textContent = other; cord.setAttribute('aria-label', `Pull down the ${other.toLowerCase()} map`); });

// the cord: pull it, or press it
{ let y0 = null, d = 0; const go = () => pull(map.now === 'maths' ? 'science' : 'maths'); cord.addEventListener('pointerdown', e => { y0 = e.clientY; d = 0; cord.setPointerCapture(e.pointerId); });
  cord.addEventListener('pointermove', e => { if (y0 === null) return; d = Math.max(0, Math.min(90, (e.clientY - y0) * 0.8)); cord.style.setProperty('--pull', `${d}px`); });
  const up = () => { if (y0 === null) return; y0 = null; const was = d; spring({ from: d || 14, to: 0, stiffness: 320, damping: 12, onUpdate: v => cord.style.setProperty('--pull', `${v}px`) }); if (was > 12) { cord.dataset.pulled = 1; setTimeout(() => delete cord.dataset.pulled, 80); go(); } }; cord.addEventListener('pointerup', up); cord.addEventListener('pointercancel', up); cord.addEventListener('click', () => { if (!cord.dataset.pulled) go(); }); }

const visit = async id => { if (map.root.getBoundingClientRect().top < -60 || innerWidth < 900) $('#room').scrollIntoView({ behavior: calm.matches ? 'auto' : 'smooth' }); await map.pull('maths'); shut(); stage.stop(); plate.hidden = true; map.route = null; await map.goto(id); book.visit(id); };
map.addEventListener('pick', e => { const { kind, p } = e.detail; if (kind === 'pin') { visit(p.id); return; } if (kind === 'place') { shut(); plate.hidden = true; map.goto(p.name); mark('Science'); stage.visit(p); return; } plate.hidden = false; plate.replaceChildren(el('small', {}, p.town), p.name); });
map.addEventListener('miss', () => { plate.hidden = true; });
$('#in').onclick = () => map.zoomBy(1.8); $('#out').onclick = () => map.zoomBy(1 / 1.8);
const toggle = on => { map.open = on; document.documentElement.classList.toggle('open-map', on); $('#full').setAttribute('aria-label', on ? 'Close the full screen map' : 'Open the map full screen'); $('#full svg').innerHTML = on ? '<path d="M4 4l12 12M16 4L4 16"/>' : '<path d="M3 8V3h5M12 3h5v5M17 12v5h-5M8 17H3v-5"/>'; window.Amogh?.tuck(on); map.homeZ = 0; map.size(); }, shut = () => { if (map.open) toggle(false); };
$('#full').onclick = () => toggle(!map.open); addEventListener('keydown', e => { if (e.key === 'Escape') shut(); });

network($('#network'), { visit, ride: async t => { $('#room').scrollIntoView({ behavior: calm.matches ? 'auto' : 'smooth' }); await map.pull('maths'); stage.stop(); map.here = null; book.head(`${t.name}.`); map.route = { ...t, t: 0 }; map.fly(map.homeCam(), 700); book.put(el('p', { class: 'fact', style: 'font-size:22px' }, 'One idea. Every stop is a wrong answer it makes.'), el('div', { class: 'work', style: 'margin-top:14px' }, ...t.ids.map((id, i) => el('button', { style: `--i:${i};display:block;text-align:left;min-height:40px;text-decoration:underline;text-decoration-thickness:1px;text-underline-offset:5px`, onclick: () => visit(id) }, rules[id].name)))); await wait(400); spring({ from: 0, to: 1, stiffness: 14, damping: 8, onUpdate: v => { if (map.route) { map.route.t = Math.min(1, v); map.ask(); } } }); } });
new Pile({ visit });
$('#sources').append(...sources.map(([t, u]) => el('li', {}, el('a', { href: u, target: '_blank', rel: 'noopener' }, t))));

// first look
const link = decodeURIComponent(location.hash.slice(1)); let first = null; if (link) try { first = read(link); } catch { /* an old or broken link just opens the front page */ }
book.askSum(first?.answer ? first.problem : book.sumFor('Fractions')); map.pull('maths').then(() => { document.documentElement.dataset.ready = 1; if (first?.answer) (book.loose = true, book.answer(first.problem, first.answer, page)); map.load('science').then(d => map.science = d); });
window.atlas = { map, book, stage };
