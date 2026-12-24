// The about page: slide a rule along the sums it was made for, until it meets one it wasn't.
import { $, el, calm } from './kit.js';
import { typeset } from './typeset.js';
import { markedPaper, whileSeen, enterStarts } from './loops.js';

const rules = [
  { says: 'Longer is bigger', sums: ['12 > 9', '345 > 78', '1200 > 999', '0.45 > 0.6'], link: '0.45 > 0.6', name: 'Longer Is Larger' },
  { says: 'Take small from big', sums: ['48 - 25 = 23', '76 - 34 = 42', '99 - 18 = 81', '52 - 38 = 26'], link: '52 - 38 = 26', name: 'Small From Big' },
  { says: 'Dividing makes it smaller', sums: ['6 ÷ 2 = 3', '20 ÷ 4 = 5', '80 ÷ 8 = 10', '6 ÷ 1/2 = 3'], link: '6 / (1/2) = 3', name: 'Dividing Makes Smaller' },
];
const TICK = '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M8 26l11 12L41 9"/></svg>', CROSS = '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M9 9l30 30M39 9L9 39"/></svg>';
const box = $('#rule'), tabs = el('div', { class: 'rules', role: 'group', 'aria-label': 'Choose a rule' }), four = el('div', { class: 'four' }), range = el('input', { type: 'range', min: 0, max: 100, step: 0.5, value: 0, 'aria-label': 'Slide the rule along the sums' }), out = el('output'), slide = el('label', { class: 'slide' }, range, out), verd = el('div', { class: 'verd', role: 'status' });
box.append(tabs, el('div', { class: 'strip4' }, four, slide), verd); let now = rules[0], met = -1, played = false;

const lay = () => {
  const tw = innerWidth < 900 ? 128 : 190, W = slide.clientWidth - tw, x = W * range.value / 100; out.style.transform = `translateX(${x}px)`; const cells = [...four.children], mid = x + tw / 2, off = slide.getBoundingClientRect().left; let n = -1; cells.forEach((c, i) => { const r = c.getBoundingClientRect(); if (mid >= r.left - off + r.width * (i ? 0.38 : 0.2) && (i || range.value > 2)) n = i; });
  if (range.value > 99) n = 3; if (n === met) return; const more = n > met; met = n; cells.forEach((c, i) => c.classList.toggle('met', i <= n)); range.setAttribute('aria-valuetext', n < 0 ? 'Not tried yet' : `Tried on ${n + 1} of 4`);
  if (n === 3) { verd.replaceChildren(el('span', {}, 'Right every time. Until this.'), el('a', { href: `play.html#${encodeURIComponent(now.link)}` }, 'See where it lands')); if (more && !calm.matches) { cells[3].animate([{ transform: 'none' }, { transform: 'rotate(-5deg) scale(1.12)' }, { transform: 'rotate(4deg)' }, { transform: 'none' }], { duration: 460, easing: 'ease-out' }); out.animate([{ rotate: '0deg' }, { rotate: '-7deg' }, { rotate: '5deg' }, { rotate: '0deg' }], { duration: 420 }); } }
  else verd.replaceChildren(el('span', {}, n < 0 ? 'Slide the rule along.' : ['Works.', 'Works again.', 'Works every time.'][n]));
};
const pick = r => { now = r; met = -2; range.value = 0; out.textContent = r.says; [...tabs.children].forEach((b, i) => b.setAttribute('aria-pressed', String(rules[i] === r))); four.replaceChildren(...r.sums.map((s, i) => el('div', { class: i === 3 ? 'no' : '', html: `${i === 3 ? CROSS : TICK}<span>${typeset(s)}</span>` }))); lay(); };
for (const r of rules) tabs.append(el('button', { 'data-touch': '', onclick: () => { played = true; pick(r); } }, r.says)); pick(now);
range.addEventListener('input', () => { played = true; lay(); }); new ResizeObserver(lay).observe(slide); document.fonts?.ready.then(lay);
// it leans forward once, to show that it slides
whileSeen(slide, () => { let id = 0; if (!played && !calm.matches) { const t0 = performance.now() + 900, step = t => { if (played) return; const k = (t - t0) / 1300; if (k >= 0) { range.value = k >= 1 ? 0 : Math.sin(Math.PI * k) * 16; lay(); } if (k < 1) id = requestAnimationFrame(step); else played = true; }; id = requestAnimationFrame(step); } return () => cancelAnimationFrame(id); }, 0.9);

markedPaper($('#before'), $('.sides'), false); markedPaper($('#after'), $('.sides'));
enterStarts();
