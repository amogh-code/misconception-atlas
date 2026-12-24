import { $, el, spring, wait, calm } from './kit.js';
import { WallMap } from './sheet.js';
import { Book, subjects } from './book.js';
import { Stage } from './stage.js';
import { network, Pile } from './below.js';
import { read } from '../engine/problem.js';
import { rules } from '../engine/rules.js';

const map = new WallMap($('#map')), page = $('#page'), say = $('#say'), plate = $('#plate'), tabs = $('#tabs'), cord = $('#cord');

// A scrap of paper flies to the map. It lands and plants a flag, splashes, or bounces off.
async function shoot(from, html, to, how = '') {
  const a = (from?.isConnected ? from : page).getBoundingClientRect(), scrap = el('div', { class: 'fly' }, el('div', { class: `chip${html.length > 9 && !html.includes('<') ? ' words' : ''}`, html })); document.body.append(scrap); if (from?.classList?.contains('chip')) from.style.visibility = 'hidden';
  const w = scrap.offsetWidth, h = scrap.offsetHeight, m = map.root.getBoundingClientRect(); if (m.top < -80 || m.top > innerHeight * 0.6) $('#room').scrollIntoView({ behavior: calm.matches ? 'auto' : 'smooth' });
  const spot = () => { const p = typeof to === 'string' ? map[map.now]?.at[to] : to; if (!p) { const r = map.root.getBoundingClientRect(); return [r.left + r.width * 0.5, r.top + r.height * 0.45]; } return map.where(p); };
  const x0 = a.left + a.width / 2, y0 = a.top + a.height / 2; if (to && how !== 'splash' && how !== 'right') map.goto(to); else if (to) map.goto?.(typeof to === 'string' ? to : '', 2.2); if (how === 'splash') map.fly({ ...to, z: 1.7 * map.fit });
  await new Promise(done => { let hit = false; spring({ from: 0, to: 1, stiffness: 46, damping: 11.5, onUpdate: t => { const [x1, y1] = spot(), k = Math.min(1.02, t), lift = Math.sin(Math.PI * Math.min(1, k)) * Math.min(190, innerHeight * 0.22); scrap.style.transform = `translate(${x0 + (x1 - x0) * k - w / 2}px,${y0 + (y1 - y0) * k - lift - h / 2}px) rotate(${(1 - k) * -200 - 6}deg) scale(${1 + Math.sin(Math.PI * Math.min(1, k)) * 0.5 - 0.35 * k})`; if (t > 0.985 && !hit) { hit = true; done(); } }, onDone: done }); });
  const [x, y] = spot();
  if (how === 'bounce') { map.sway(1.4); const s = innerWidth < 900 ? 0.7 : 1; let t0 = 0; await new Promise(done => { const step = now => { t0 ||= now; const t = (now - t0) / 1000; scrap.style.transform = `translate(${x - w / 2 - 330 * s * t}px,${y - h / 2 - 420 * t + 1500 * t * t}px) rotate(${-6 - 420 * t}deg) scale(.7)`; if (t < 1.1 && !calm.matches) requestAnimationFrame(step); else done(); }; requestAnimationFrame(step); }); scrap.remove(); if (from?.style) from.style.visibility = ''; return; }
  if (typeof to === 'string' && map[map.now]) map.plant(to); else map.sway(0.6);
  spring({ from: 0, to: 1, stiffness: 160, damping: 18, onUpdate: t => { scrap.style.opacity = 1 - t; }, onDone: () => scrap.remove() }); await wait(180);
}

const book = new Book({ page, say, map, shoot }), stage = new Stage({ book, map, shoot });
for (const s of Object.keys(subjects)) tabs.append(el('button', { 'aria-pressed': String(s === 'Fractions'), onclick: () => open(s) }, s)); tabs.append(el('button', { 'aria-pressed': 'false', onclick: () => pull('science') }, 'Science'));
const mark = book.mark = s => { for (const b of tabs.children) { const on = b.textContent === s; b.setAttribute('aria-pressed', String(on)); if (on) tabs.scrollTo({ left: b.offsetLeft - 60, behavior: 'smooth' }); } };
async function open(s) { mark(s); stage.stop(); plate.hidden = true; if (map.now !== 'maths') pull('maths', s); else book.askSum(book.sumFor(s)); if (map.now === 'maths') map.fly(map.homeCam()); }
async function pull(name, s = 'Fractions') { if (map.pulling) return; map.pulling = true; plate.hidden = true; cord.classList.add('used'); stage.stop(); try { const roll = map.pull(name); roll.catch(() => {}); mark(name === 'science' ? 'Science' : s); if (name === 'science') { await map.load('science'); stage.next(); } else book.askSum(book.sumFor(s)); await roll; } catch { const n = $('#notice'); n.hidden = false; $('p', n).textContent = 'That map didn’t arrive.'; const b = $('#again'); b.hidden = false; b.onclick = () => { n.hidden = true; pull(name, s); }; mark(s); } finally { map.pulling = false; } }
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

// what is remembered between visits: which ideas have a flag, and what was guessed. It never leaves this browser.
const store = { get(k, or) { try { return JSON.parse(localStorage.getItem(`atlas:${k}`)) ?? or; } catch { return or; } }, set(k, v) { try { localStorage.setItem(`atlas:${k}`, JSON.stringify(v)); } catch { /* private window: this visit only */ } } };
map.saved = store.get('flags', { maths: [], science: [] }); const guesses = store.get('guesses', {}); store.set('seen', 1);
const kept = $('#kept'), keep = $('#keep'), total = () => map.saved.maths.length + map.saved.science.length;
const tally = bump => { const n = total(); kept.hidden = !n; $('#count').textContent = n; if (bump && !calm.matches) kept.animate([{ transform: 'scale(1.18) rotate(-3deg)' }, { transform: 'none' }], { duration: 520, easing: 'cubic-bezier(.3,1.8,.5,1)' }); };
map.addEventListener('plant', e => { const { sheet, id } = e.detail, list = map.saved[sheet]; if (!list.includes(id)) { list.push(id); store.set('flags', map.saved); } tally(true); if (matchMedia('(pointer: coarse)').matches) navigator.vibrate?.(14); });
stage.onguess = (name, right) => { if (!(name in guesses)) { guesses[name] = right; store.set('guesses', guesses); } };
tally();

// the picture to keep: every sheet that has a flag on it, hung on one wall
async function poster() {
  for (const n of ['maths', 'science']) if (map.saved[n].length) await map.load(n);
  await document.fonts.load('700 90px Khand'); await document.fonts.load('400 30px Kalam');
  const names = ['maths', 'science'].filter(n => map.saved[n].length), W = 1400, w = 1280, h = 800, H = 250 + names.length * (h + 90) + 60, c = Object.assign(document.createElement('canvas'), { width: W, height: H }), x = c.getContext('2d'); x.fillStyle = '#c6d2bf'; x.fillRect(0, 0, W, H); x.fillStyle = '#2f5a55'; x.fillRect(0, H - 150, W, 150);
  x.fillStyle = '#17263a'; x.font = '700 118px Khand'; x.fillText('My map of wrong ideas', 60, 138); x.font = '400 34px Kalam'; x.fillStyle = '#c8102e'; const g = Object.values(guesses), bits = []; if (map.saved.maths.length) bits.push(`${map.saved.maths.length} of ${Object.keys(rules).length} found in maths`); if (g.length) bits.push(`${g.filter(Boolean).length} of ${g.length} guessed right in science`); else if (map.saved.science.length) bits.push(`${map.saved.science.length} found in science`); x.fillText(bits.join(', '), 64, 196);
  const rod = y => { const q = x.createLinearGradient(0, y, 0, y + 28); q.addColorStop(0, '#d39a5d'); q.addColorStop(0.45, '#a9713d'); q.addColorStop(1, '#73481f'); x.fillStyle = q; x.beginPath(); x.roundRect(36, y, W - 72, 28, 14); x.fill(); x.fillStyle = '#24282c'; for (const a of [28, W - 48]) { x.beginPath(); x.roundRect(a, y - 3, 20, 34, 7); x.fill(); } };
  names.forEach((n, i) => { const y = 236 + i * (h + 90); x.fillStyle = 'rgba(20,35,35,.28)'; x.fillRect(66, y + 26, w - 4, h + 34); x.fillStyle = '#f4ecd3'; x.fillRect(60, y + 14, w, h + 14); x.drawImage(map.snapshot(n, w - 24, h - 10), 72, y + 32); rod(y); rod(y + h + 24); });
  x.fillStyle = '#eaf2e6'; x.font = '700 32px Khand'; x.textAlign = 'right'; x.fillText('amogh-code.github.io/misconception-atlas', W - 60, H - 28); return c;
}
let url = null, shot = null;
async function openKeep() {
  if (!total() || keep.open) return; const c = await poster(); shot = await new Promise(r => c.toBlob(r, 'image/jpeg', 0.9)); if (url) URL.revokeObjectURL(url); url = URL.createObjectURL(shot); $('#poster').src = url; $('#save').href = url; $('#clear').textContent = 'Pull out my flags';
  const file = new File([shot], 'my-map-of-wrong-ideas.jpg', { type: 'image/jpeg' }); $('#share').hidden = !(matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [file] })); $('#share').onclick = () => navigator.share({ files: [file] }).catch(() => {}); keep.showModal();
}
kept.onclick = openKeep; $('#shut').onclick = () => keep.close(); keep.addEventListener('click', e => { if (e.target === keep) keep.close(); });
$('#clear').onclick = e => { if (e.target.textContent !== 'Sure? Press again') { e.target.textContent = 'Sure? Press again'; return; } map.saved = { maths: [], science: [] }; for (const k of Object.keys(guesses)) delete guesses[k]; store.set('flags', map.saved); store.set('guesses', guesses); map.flags.clear(); map.here = null; map.ask(); tally(); keep.close(); };

// laptop: point at an idea to read its name, or drive the whole thing from the keyboard
const fine = matchMedia('(hover: hover) and (pointer: fine)'), tip = $('#tip');
map.addEventListener('hover', e => { const h = e.detail; if (!h || map.pulling || (h.p.id || h.p.name) === map.here) { tip.hidden = true; return; } const a = map.inner.getBoundingClientRect(), b = map.root.getBoundingClientRect(), [px, py] = h.at; tip.textContent = h.kind === 'pin' ? rules[h.p.id].name : h.p.name; tip.hidden = false; const w = tip.offsetWidth, x = Math.max(w / 2 + 8, Math.min(map.W - w / 2 - 8, px)); tip.style.transform = `translate(${a.left - b.left + x - w / 2}px,${a.top - b.top + py - tip.offsetHeight - 16}px)`; });
for (const t of ['pointerdown', 'wheel', 'pointerleave']) map.top.addEventListener(t, () => { tip.hidden = true; }, { passive: true });
const hints = () => { const n = page.querySelectorAll('.chip:not(.pen)').length; $('#kthrow').hidden = !n; $('#kthrow').innerHTML = `<kbd>1</kbd>–<kbd>${n}</kbd> throw`; $('#kgo').hidden = !page.querySelector('.acts .go'); $('#kother').textContent = map.now === 'maths' ? 'science' : 'maths'; };
new MutationObserver(hints).observe(page, { childList: true, subtree: true }); map.addEventListener('sheet', hints);
addEventListener('keydown', e => {
  if (e.metaKey || e.ctrlKey || e.altKey || keep.open || /^(INPUT|TEXTAREA)$/.test(e.target.tagName)) return; const k = e.key.toLowerCase(), near = $('#room').getBoundingClientRect().bottom > innerHeight * 0.4; if (!near && !map.open) return;
  if (/^[1-9]$/.test(k)) { const b = [...page.querySelectorAll('.chip:not(.pen)')][k - 1]; if (b && !book.busy && !stage.busy) b.click(); } else if (k === 'enter' && (e.target === document.body || e.target === map.top && !map.cursor)) $('.acts .go:not(.quiet)', page)?.click(); else if (k === 's') { shut(); pull(map.now === 'maths' ? 'science' : 'maths'); } else if (k === 'f') toggle(!map.open); else if (k === 'm') openKeep(); else if ((k === '+' || k === '=') && !$('#in').disabled) $('#in').click(); else if (k === '-' && !$('#out').disabled) $('#out').click();
});
const ends = () => { const lo = map.open ? map.least : map.homeCam().z; $('#in').disabled = map.cam.z > 25.5; $('#out').disabled = map.cam.z < lo + 0.01; }, drawn = map.draw.bind(map); map.draw = () => { drawn(); ends(); };

// phone: the name tucks away once you are playing and comes back further down the page; nothing animates out of sight
new IntersectionObserver(([e]) => { const here = e.isIntersecting; if (!fine.matches) window.Amogh?.tuck(here && !!document.documentElement.dataset.played); stage.away = !here; if (here && stage.again) stage.again(); }, { threshold: 0.12 }).observe($('#room'));
book.onput = () => { if (document.documentElement.dataset.ready) document.documentElement.dataset.played = 1; if (!fine.matches && document.documentElement.dataset.played) window.Amogh?.tuck(true); };

// first look
const notice = $('#notice'), places = { science: 1, wall: 1, lines: 1, pile: 1, 'my-sum': 1 }; let hash = ''; try { hash = decodeURIComponent(location.hash.slice(1)); } catch { /* a link with a stray % opens the front page */ } let first = null; if (hash && !places[hash]) try { first = read(hash); } catch { /* an old or broken link just opens the front page */ }
book.askSum(first?.answer ? first.problem : book.sumFor('Fractions')); hints();
if (hash === 'lines' || hash === 'pile') { const jump = () => $(`#${hash}`).scrollIntoView({ behavior: 'instant' }); jump(); document.fonts?.ready.then(jump); }
// a second link on the same page, such as the way back from a bookmark
addEventListener('hashchange', () => { if (location.hash && !document.getElementById(location.hash.slice(1))) location.reload(); });
async function begin() {
  document.documentElement.dataset.began = 1;
  notice.hidden = false; map.root.classList.add('waiting'); $('p', notice).textContent = 'The map is on its way.'; $('#again').hidden = true;
  try { await map.load(hash === 'science' ? 'science' : 'maths'); notice.hidden = true; map.root.classList.remove('waiting'); if (hash === 'science') await pull('science'); else await map.pull('maths'); if (hash === 'wall') toggle(true); if (hash === 'my-sum') $('.pen', page)?.click(); document.documentElement.dataset.ready = 1; if (first?.answer) (book.loose = true, book.answer(first.problem, first.answer, page)); map.load(hash === 'science' ? 'maths' : 'science').catch(() => {}); }
  catch { notice.hidden = false; $('p', notice).textContent = 'The map didn’t arrive. The notebook still works.'; $('#again').hidden = false; document.documentElement.dataset.ready = 1; }
}
$('#again').onclick = begin; begin();
window.atlas = { map, book, stage };
