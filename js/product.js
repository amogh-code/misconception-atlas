// The product page: three marked papers read by the real engine, and real screens on a roller.
import { $, el, spring, calm } from './kit.js';
import { whileSeen, timer, crossToFlag, swipe, enterStarts } from './loops.js';
import { read } from '../engine/problem.js';
import { diagnose } from '../engine/diagnose.js';

// same sum, same cross, three different heads
const papers = ['26', '24', '15'].map(a => { const { problem, answer } = read(`52 - 38 = ${a}`), d = diagnose(problem, answer); return d.best.exact ? { a, name: d.ideas[0].rule.name, says: d.ideas[0].rule.says } : { a, name: 'Only a slip', says: 'I know how. My pen was one out.', slip: true }; });
const SVG = 'http://www.w3.org/2000/svg', cue = $('#cue'); let left = papers.length;
for (const p of papers) {
  const svg = document.createElementNS(SVG, 'svg'); svg.setAttribute('viewBox', '40 20 136 142'); svg.setAttribute('class', 'big'); svg.setAttribute('aria-hidden', 'true'); const move = crossToFlag(svg, { color: p.slip ? '#1f5fa8' : '#c8102e' });
  const b = el('button', { class: `pupil${p.slip ? ' slip' : ''}`, 'aria-pressed': 'false', 'aria-label': `52 minus 38 equals ${p.a}, marked wrong. Press to see why.` }, el('span', { class: 'tack' }), el('span', { class: 'col', style: 'grid-template-columns:repeat(3,auto)', html: `<b></b><b>5</b><b>2</b><b>−</b><b>3</b><b>8</b><span class="r"></span><b></b><b>${p.a[0]}</b><b>${p.a[1]}</b>` }), svg, el('span', { class: 'under' }, el('b', {}, p.name), el('q', {}, p.says)));
  b.onclick = () => { const up = b.classList.toggle('up'); b.setAttribute('aria-pressed', String(up)); move.to(up ? 1 : 0); left += up ? -1 : 1; b.setAttribute('aria-label', up ? `52 minus 38 equals ${p.a}. ${p.name}. ${p.says}` : `52 minus 38 equals ${p.a}, marked wrong. Press to see why.`); cue.textContent = left === 3 ? 'Press a cross.' : left ? (left === 1 ? 'One more.' : 'Now another.') : 'Three heads, three fixes. The cross showed none of that.'; };
  $('#trio').append(b);
}

// the roller
const screens = [['Throw a wrong answer', 'see-1'], ['Meet the idea behind it', 'see-2'], ['Try to beat the envelope', 'see-3']];
{ const reel = $('#reel'), img = el('img', { src: `start/${screens[0][1]}.webp`, width: 1440, height: 860, alt: screens[0][0] }), screen = el('div', { class: 'screen' }, img), shot = el('div', { class: 'shot' }, el('div', { class: 'rod top' }), screen, el('div', { class: 'rod low' })), picks = el('div', { class: 'picks' }); let now = 0, busy = false, want = 0, held = false; const q = timer();
  new ResizeObserver(() => shot.style.setProperty('--sh', `${screen.clientHeight}px`)).observe(screen); const roll = (from, to, o) => new Promise(done => (calm.matches ? done() : spring({ from, to, ...o, onUpdate: v => shot.style.setProperty('--d', Math.max(0.01, Math.min(1.02, v))), onDone: done })));
  const next = async i => { want = i; [...picks.children].forEach((b, k) => b.setAttribute('aria-pressed', String(k === i))); if (busy) return; busy = true; while (now !== want) { const go = want, load = new Image(); load.src = `start/${screens[go][1]}.webp`; await Promise.all([roll(1, 0.01, { stiffness: 120, damping: 20 }), load.decode().catch(() => {})]); img.src = load.src; img.alt = screens[go][0]; now = go; await roll(0.01, 1, { stiffness: 80, damping: 13 }); } busy = false; };
  screens.forEach(([t], i) => { const b = el('button', { class: 'pickone', 'aria-pressed': String(!i), html: `<i>${i + 1}</i>${t}` }); b.onclick = () => { held = true; q.clear(); next(i); }; b.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') { held = true; q.clear(); next(i); } }); picks.append(b); }); reel.append(shot, picks);
  for (const [i, [t, n]] of screens.entries()) reel.append(el('figure', {}, el('img', { src: `start/${n}-p.webp`, width: 390, height: 740, loading: 'lazy', alt: t }), el('figcaption', { html: `<i>${i + 1}</i>${t}` })));
  if (matchMedia('(min-width:900px)').matches) whileSeen(shot, () => { if (calm.matches || held) return () => {}; const turn = () => { next((want + 1) % 3); q.later(turn, 5200); }; q.later(turn, 4200); return () => q.clear(); }, 0.5);
}
swipe($('#reel'), $('#rdots'), [...$('#reel').querySelectorAll('figure')]); swipe($('#pinned'), $('#wdots'));

// if this visitor already has flags, say so
try { const f = JSON.parse(localStorage.getItem('atlas:flags') || '{}'), n = (f.maths?.length || 0) + (f.science?.length || 0); if (n) $('#mine').textContent = `You have ${n} ${n === 1 ? 'flag' : 'flags'} so far. Save it as a picture.`; } catch { /* storage is off */ }
enterStarts();
