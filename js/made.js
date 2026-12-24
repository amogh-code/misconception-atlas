// How it's made: the class, the line, the land and the outside test. All of it is the real engine and the real data.
import { $, el, spring, calm } from './kit.js';
import { typeset } from './typeset.js';
import { FLAG, whileSeen, enterStarts } from './loops.js';
import { Crowd } from './crowd.js';
import { picture } from './pictures.js';
import { read } from '../engine/problem.js';
import { diagnose } from '../engine/diagnose.js';
import { reality } from '../engine/check.js';
import { rules } from '../engine/rules.js';
import { score, items } from '../tools/bench/mae.mjs';
import { sources } from '../data/fixes.mjs';
import { notes } from '../data/notes.mjs';

const N = Object.keys(rules).length, fast = ms => (ms < 1 ? 'under a millisecond' : `${ms < 20 ? ms.toFixed(1) : Math.round(ms)} milliseconds`), WORD = ['No one', 'One', 'Two', 'Three', 'Four', 'Five'];
// ---- the class
{ const seats = $('.seats'), bubble = $('#bubble'), verdict = $('#verdict'); let flag = null, res = null;
  const crowd = new Crowd($('#class'), { onpoint: (p, at) => { bubble.hidden = !p; if (!p) return; bubble.replaceChildren(el('b', {}, rules[p.id].name), `“${rules[p.id].says}”`); const w = bubble.offsetWidth, h = bubble.offsetHeight, x = Math.max(w / 2 + 4, Math.min(crowd.W - w / 2 - 4, at[0])), y = at[1] - h - 6; bubble.style.transform = `translate(${x - w / 2}px,${y < -40 ? at[1] + at[2] * 1.25 : y}px)`; } });
  const clear = () => { flag?.remove(); flag = null; };
  const who = (s, chip) => { for (const b of verdict.querySelectorAll('.chip')) b.setAttribute('aria-pressed', String(b === chip)); clear(); crowd.point(null); const p = crowd.find(s.id), d = diagnose(read(res.text).problem, s.raw), top = d.ideas[0]; flag = el('div', { class: 'flagged', html: FLAG }); const place = () => { const [x, y] = crowd.spot(p); if (flag) flag.style.translate = `${x}px ${y + 6}px`; }; place(); seats.append(flag); if (!calm.matches) flag.animate([{ transform: 'scale(.2) rotate(-30deg)' }, { transform: 'scale(1.15) rotate(6deg)', offset: 0.55 }, { transform: 'none' }], { duration: 560, delay: 120, fill: 'backwards', easing: 'ease-out' });
    $('p', verdict).replaceChildren(`“${rules[s.id].says}”`, el('small', {}, `${rules[s.id].name}, ${Math.round(top.p * 100)}% likely. All ${N} checked, alone and in pairs, in ${fast(res.ms)} on your device.`)); };
  const ask = (text, chip, play = true) => { clear(); for (const b of $('#asks').querySelectorAll('.chip')) b.setAttribute('aria-pressed', String(b === chip)); res = { text, ...crowd.ask(text, play) }; const n = res.said.length; verdict.replaceChildren(el('p', {}, `${N - n} say ${res.right}. ${WORD[n] || n} ${n === 1 ? 'does' : 'do'}n’t.`, el('small', {}, 'Pick a wrong answer to find its owner.')), el('div', { class: 'chips' }, ...res.said.map(s => el('span', {}, el('button', { class: 'chip', 'data-touch': '', 'aria-pressed': 'false', 'aria-label': `Who wrote ${s.answer}?`, onclick: e => who(s, e.currentTarget) }, s.answer))))); };
  for (const [k, t] of ['52 - 38', '1/2 + 1/3', '305 - 148', '3x = 12'].entries()) { const b = el('button', { class: 'chip', 'data-touch': '', 'aria-pressed': 'false', 'aria-label': `Ask ${t}`, html: typeset(t), onclick: () => ask(t, b) }); $('#asks').append(el('span', {}, b)); if (!k) ask(t, b); }
  new ResizeObserver(() => clear()).observe(seats); }

// ---- the line: one answer all the way through
{ const { problem, answer } = read('52 - 38 = 24'), d = diagnose(problem, answer), few = new Crowd($('#tiny'), { few: 12, still: true }); few.ask('52 - 38', false);
  $('#odds').append(...d.ideas.slice(0, 2).map(i => el('i', { style: `--w:${Math.max(3, i.p * 48)}` }, `${i.rule ? i.rule.name : 'A slip'} ${Math.round(i.p * 100)}%`))); const c = reality(problem, answer), pic = c && picture(c.pic || c.picture || c); $('#proof').innerHTML = pic || ''; if (!pic) $('#proof').textContent = c?.say || ''; }

// ---- pull the land down over the dots
{ const box = $('#pull'), grab = $('#grab'); let p = 0, from = null, moved = 0, touched = false, s = null; const set = v => { p = Math.max(0, Math.min(1, v)); box.style.setProperty('--p', p.toFixed(4)); grab.setAttribute('aria-valuenow', Math.round(p * 100)); }, go = v => { s?.stop(); if (calm.matches) set(v); else s = spring({ from: p, to: v, stiffness: 70, damping: 14, onUpdate: set }); };
  for (const [x, y, t] of notes) $('#notes').append(el('span', { style: `left:${(x / 12.8).toFixed(2)}%;top:${(y / 8).toFixed(2)}%;${x > 1050 ? 'translate:-82% 12px;--dot:82%' : ''}` }, t));
  grab.addEventListener('pointerdown', e => { touched = true; s?.stop(); from = [e.clientY, p]; moved = 0; grab.setPointerCapture(e.pointerId); }); grab.addEventListener('pointermove', e => { if (!from) return; moved = Math.max(moved, Math.abs(e.clientY - from[0])); set(from[1] + (e.clientY - from[0]) / box.clientHeight); });
  const up = () => { if (!from) return; from = null; if (moved < 5) go(p > 0.5 ? 0 : 1); else if (p > 0.86) go(1); else if (p < 0.08) go(0); }; grab.addEventListener('pointerup', up); grab.addEventListener('pointercancel', up);
  grab.addEventListener('keydown', e => { const d = { ArrowDown: 0.08, ArrowUp: -0.08, ArrowRight: 0.08, ArrowLeft: -0.08 }[e.key]; if (d) { e.preventDefault(); touched = true; s?.stop(); set(p + d); } else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); touched = true; go(p > 0.5 ? 0 : 1); } });
  whileSeen(box, () => { const id = setTimeout(() => { if (!touched) { touched = true; go(0.42); } }, 900); return () => clearTimeout(id); }, 0.6); }

// ---- the outside test, marked in front of you
{ const marks = $('#marks'), run = $('#run'), got = $('#got'), say = $('#examsay'), key = $('#keyrow'), tiles = items.map(i => { const b = el('button', { class: `mark${i.text.length > 13 ? ' long' : ''}`, html: `<span>${typeset(i.text.replace(' -> ', ', ').replace(/([=<>])/g, ' $1 '))}</span>`, 'aria-label': i.text, disabled: true }); marks.append(b); return b; }); let going = false;
  run.onclick = async () => { if (going) return; going = true; run.disabled = true; for (const t of tiles) { t.classList.remove('yes', 'other', 'none'); t.disabled = true; } got.textContent = '0'; got.className = 'on'; say.textContent = 'Marking…'; await new Promise(r => setTimeout(r, 60)); const t0 = performance.now(), s = score(), ms = performance.now() - t0; let n = 0;
    for (const [i, r] of s.rows.entries()) { if (!calm.matches && i % 2 === 0) await new Promise(q => setTimeout(q, 24)); const none = /^(none|unread|RIGHT)/.test(r.top); tiles[i].classList.add(r.hit ? 'yes' : none ? 'none' : 'other'); tiles[i].disabled = false; tiles[i].onclick = () => { say.textContent = `${r.text.replace(' -> ', ', ')}. ${r.hit ? `It said ${rules[r.top].name}, and so did the researchers.` : none ? 'It found no idea that leads there.' : `It said ${rules[r.top].name}. The researchers named something else.`}`; }; if (r.hit) got.textContent = ++n; }
    say.textContent = `Marked in ${fast(ms)} on your device. ${s.hits} match the researchers, ${s.named - s.hits} name another idea, ${s.of - s.named} get no name. Press any sum to see.`; key.hidden = false; run.textContent = 'Mark it again'; run.disabled = false; going = false; }; }

$('#sources').append(...sources.map(([t, u]) => el('li', {}, el('a', { href: u, target: '_blank', rel: 'noopener' }, t))));
enterStarts();
