// The exercise book: asks a sum, takes a wrong answer, shows the student's working and lets the numbers object.
import { $, el, wait, calm, spring } from './kit.js';
import { typeset, plain } from './typeset.js';
import { picture } from './pictures.js';
import { read, ask, same } from '../engine/problem.js';
import { show } from '../engine/num.js';
import { diagnose } from '../engine/diagnose.js';
import { reality } from '../engine/check.js';
import { forge, predict } from '../engine/play.js';
import { questionsFor } from '../engine/bank.js';
import { rules } from '../engine/rules.js';
import { fixFor } from '../data/fixes.mjs';

const o = (kind, x) => ({ kind, ...x }), F = (n, d) => ({ k: 'frac', n, d }), I = n => ({ k: 'int', n });
export const subjects = {
  Fractions: ['1/2 + 1/3', '6 ÷ 1/2', '2/3 * 4', o('compare', { items: [F(1, 3), F(1, 8)] }), '5 1/4 - 2 3/4', o('compare', { items: [F(3, 4), F(5, 9)] }), '3/4 ÷ 2/5'],
  Numbers: ['52 - 38', '3 + 4 * 2', '8 + 4 = ? + 5', '4003 - 1287', '8 - 3 + 2', '7 ÷ 2', '23 * 14', '12 ÷ 0', '57 + 68'],
  Decimals: ['0.45 > 0.6', '0.3 * 0.2', '0.25 + 0.5', '3.5 * 10', '3/8 as a decimal', 'round 2.748 to 1 place', '24.8 - 2.26'],
  Minus: ['-3 - 5', '4 - (-3)', '-3^2', '-4 * (-3)', '3 - 8', o('compare', { items: [I(-8), I(-3)] })],
  Percent: ['20% of 80', '100 + 10% - 10%', o('percentBefore', { p: -20, n: I(80) }), '2:3 = 6:?', '20% off 50', 'share 30 in 2:3'],
  Powers: ['2^3', '7^0', 'sqrt(9+16)', '2^-1', '9^(1/2)'],
  Letters: ['(x+3)^2', '3x + 2', '3x = 12', '5 - (x-2)', 'x^2 = 9', '(x+6)/6', '2(x+3)', 'x^2 * x^3'],
  Shapes: [o('scaleUp', { k: 2, dim: 2 }), 'perimeter of 6 by 4', o('squareUnits', { n: 1, k: 100, from: 'm', to: 'cm' }), 'hypotenuse 3, 4', 'circle radius 3', 'triangle 6 by 8', o('scaleUp', { k: 2, dim: 3 })],
  Chance: [o('streak', { n: 5 }), o('diceSum', { s: 7 }), 'mean of 4, 0, 8', 'median of 3, 9, 1, 7, 5', o('bothHappen', { a: F(1, 2), b: F(1, 4) })],
  Calculus: ['d/dx x^2 sin(x)', 'd/dx (2x+1)^3', 'd/dx e^x', 'd/dx x^2+5', 'd/dx sin(x)/x'],
};
const problemOf = q => (typeof q === 'string' ? read(q).problem : q);
export const speak = v => (v.k === 'text' ? { tails: 'Tails. It is due', heads: 'Heads. It is on a roll', same: 'Same chance', equal: 'They are equal', undefined: 'It cannot be done' }[v.s] || v.s : null);
export const answerHTML = v => speak(v) || typeset(show(v));
export function sumHTML(p, a) {
  const t = a === undefined ? '<span class="bx"></span>' : `<b>${answerHTML(a)}</b>`;
  switch (p.kind) {
    case 'compare': return `Which is bigger, ${typeset(show(p.items[0]))} or ${typeset(show(p.items[1]))}?${a === undefined ? '' : ` ${t}`}`;
    case 'streak': return `${p.n} heads in a row.<br>What is next?${a === undefined ? '' : ` ${t}`}`;
    case 'diceSum': return `Two dice. Chance they add to ${p.s}: ${t}`;
    case 'bothHappen': return `Chances ${typeset(show(p.a))} and ${typeset(show(p.b))}. Both happen: ${t}`;
    case 'scaleUp': return `Every side ${p.k === 2 ? 'twice' : `${p.k} times`} as long. ${p.dim === 3 ? 'Volume' : 'Area'} × ${t}`;
    case 'percentBefore': return `${Math.abs(p.p)}% ${p.p < 0 ? 'off' : 'added'} makes ${show(p.n)}. It was ${t}`;
    case 'percentChange': if (p.by.length > 1) return `${show(p.n)}, ${p.by.map(b => `${b < 0 ? 'down' : 'up'} ${Math.abs(b)}%`).join(', then ')}: ${t}`; break;
    case 'workers': return `${p.w} people take ${p.d} days. ${p.w2} people take ${t}`;
    case 'shareRatio': return `Share ${p.n} in ${p.a} : ${p.b}. The small share: ${t}`;
    case 'blank': return `${p.a} + ${p.b} = ${t} + ${p.c}`;
    case 'ratio': return `${p.a} : ${p.b} = ${p.c} : ${t}`;
    case 'solve': return `${typeset(ask(p))}<br>${p.v} = ${t}`;
    case 'squareUnits': return `${p.n} ${typeset(`${p.from}^2`)} = ${t} ${typeset(`${p.to}^2`)}`;
    case 'round': return `Round ${show(p.v)} to ${p.to ? `${p.to} place${p.to > 1 ? 's' : ''}` : 'a whole number'}: ${t}`;
    case 'mean': case 'median': case 'mode': case 'range': return `${p.kind[0].toUpperCase() + p.kind.slice(1)} of ${p.xs.join(', ')}: ${t}`;
    case 'area': case 'perimeter': return `${p.kind[0].toUpperCase() + p.kind.slice(1)} of ${p.w} by ${p.h}: ${t}`;
    case 'triangle': return `Triangle, ${p.b} wide and ${p.h} high. Area: ${t}`;
    case 'hypotenuse': return `${p.a} along, ${p.b} up. Straight across: ${t}`;
    case 'circle': return `Circle, ${p.given === 'd' ? 'diameter' : 'radius'} ${p.r}. Area: ${t}`;
    case 'toDecimal': case 'toFraction': case 'toPercent': return `${typeset(show(p.v))} = ${t}`;
  }
  return `${typeset(ask(p))} = ${t}`;
}
const wordy = p => !['calc', 'simplify', 'derive', 'blank', 'ratio', 'solve', 'toDecimal', 'toFraction', 'toPercent', 'percentOf', 'squareUnits'].includes(p.kind);
const shuffle = (a, seed) => a.map((v, i) => [Math.sin((i + 1) * 99.7 + seed * 13.1) * 1e4 % 1, v]).sort((x, y) => x[0] - y[0]).map(x => x[1]);
const ring = '<svg viewBox="0 0 100 40" preserveAspectRatio="none" aria-hidden="true"><path pathLength="1" d="M12 8C40 -1 88 1 96 17c6 15-34 22-62 20C10 36-1 26 5 14 12 4 44 1 66 5"/></svg>';

export class Book {
  constructor({ page, say, map, shoot }) { Object.assign(this, { page, say, map, shoot }); this.asked = []; this.turn = {}; this.subject = 'Fractions'; }
  sumFor(subject) { this.subject = subject; const list = subjects[subject], i = this.turn[subject] = ((this.turn[subject] ?? -1) + 1) % list.length; return problemOf(list[i]); }
  // the right answer and the best wrong ones, as scraps of paper
  options(p, must) {
    const f = forge(p, 3), list = [{ answer: f.right, right: true }, ...f.traps]; if (p.kind === 'streak') list.push({ answer: { k: 'text', s: 'heads' } });
    if (must && !list.some(x => same(x.answer, must))) list[list.length - 1] = { answer: must }; return shuffle(list, ask(p).length + show(f.right).length);
  }
  chips(p, onpick, must) {
    const box = el('div', { class: 'chips' }); for (const c of this.options(p, must)) { const text = speak(c.answer), b = el('button', { class: `chip${text || show(c.answer).length > 9 ? ' words' : ''}`, 'data-touch': '', html: answerHTML(c.answer), 'aria-label': `Answer ${text || plain(show(c.answer))}` }); this.grab(b, how => onpick(c.answer, b, how)); box.append(el('span', {}, b, el('kbd', { 'aria-hidden': 'true' }, String(box.children.length + 1)))); } return box;
  }
  // press it, or pick it up and throw it
  grab(b, go) {
    let from = null, last, v = [0, 0]; b.addEventListener('pointerdown', e => { from = last = [e.clientX, e.clientY, e.timeStamp]; v = [0, 0]; b.setPointerCapture(e.pointerId); });
    b.addEventListener('pointermove', e => { if (!from) return; const d = Math.max(1, e.timeStamp - last[2]); v = [0.6 * (e.clientX - last[0]) / d + 0.4 * v[0], 0.6 * (e.clientY - last[1]) / d + 0.4 * v[1]]; last = [e.clientX, e.clientY, e.timeStamp]; b.style.transform = `translate(${e.clientX - from[0]}px,${e.clientY - from[1]}px) rotate(${Math.max(-14, Math.min(14, v[0] * 9))}deg)`; b.style.position = 'relative'; b.style.zIndex = 9; });
    const end = e => { if (!from) return; const far = Math.hypot(e.clientX - from[0], e.clientY - from[1]); from = null; if (e.type === 'pointercancel') { b.style.transform = ''; return; } if (far > 14) { b.dataset.thrown = '1'; setTimeout(() => delete b.dataset.thrown, 60); const m = this.map.root.getBoundingClientRect(), over = e.clientX > m.left && e.clientX < m.right && e.clientY > m.top && e.clientY < m.bottom; if (over || Math.hypot(...v) > 0.45) go('throw'); else { const s = b.style.transform.match(/-?[\d.]+/g).map(Number); spring({ from: 1, to: 0, onUpdate: k => { b.style.transform = `translate(${s[0] * k}px,${s[1] * k}px)`; } }); } } };
    b.addEventListener('contextmenu', e => e.preventDefault()); b.addEventListener('pointerup', end); b.addEventListener('pointercancel', end); b.addEventListener('click', () => { if (!b.dataset.thrown) go('press'); });
  }
  head(text) { if (innerWidth < 900 && scrollY > 30 && document.documentElement.dataset.ready) scrollTo({ top: 0, behavior: calm.matches ? 'auto' : 'smooth' }); const n = text.length; this.say.className = n > 22 ? 'l' : n > 15 ? 'm' : ''; this.say.textContent = text; void this.say.offsetWidth; this.say.classList.add('new'); }
  put(...kids) { this.onput?.(); this.page.replaceChildren(...kids.filter(Boolean)); }

  askSum(p, head = 'Get this wrong.') {
    this.p = p; this.head(head); this.map.route = null;
    const err = el('p', { class: 'err', role: 'alert' }), input = el('input', { placeholder: '1/2 + 1/3 = 2/5', 'aria-label': 'Your own sum and a wrong answer', autocomplete: 'off', autocapitalize: 'off', spellcheck: false, enterkeyhint: 'go' });
    const own = el('form', { class: 'ownsum', hidden: true, onsubmit: e => { e.preventDefault(); this.typed(input.value, input, err); } }, input, el('button', { class: 'go', 'data-touch': '' }, 'Throw'));
    const pen = el('button', { class: 'chip words pen', 'data-touch': '', onclick: () => { own.hidden = !own.hidden; if (!own.hidden) input.focus({ preventScroll: true }); } }, 'my own sum');
    const chips = this.chips(p, (a, b) => this.answer(p, a, b)); chips.append(el('span', {}, pen));
    this.put(el('div', { class: `sum${wordy(p) ? ' long' : ''}`, html: sumHTML(p) }), chips, own, err);
  }
  typed(text, from, err) {
    err.textContent = ''; if (!text.trim()) { err.textContent = 'Write a sum and a wrong answer, like 0.3 × 0.2 = 0.6'; return; } let r; try { r = read(text); } catch (e) { err.textContent = /straight-line|exactly|never ends|number/.test(e.message) ? e.message : 'I cannot read that one. Try 0.3 × 0.2 = 0.6'; return; }
    try { if (!r.answer) { this.askSum(r.problem); return; } this.loose = true; this.answer(r.problem, r.answer, from); } catch (e) { err.textContent = 'I cannot work that one out.'; }
  }
  async answer(p, a, from) {
    if (this.busy) return; this.busy = true;
    try {
      const d = diagnose(p, a); history.replaceState(null, '', `#${encodeURIComponent(`${ask(p)} = ${show(a)}`)}`.slice(0, 200));
      if (d.isRight) { await this.shoot(from, answerHTML(a), null, 'bounce'); this.head('That is right. Now get it wrong.'); return; }
      const top = d.ideas[0], known = d.best.exact && top?.rule; this.asked = [p];
      await this.map.pull('maths').catch(() => {});
      if (!known) { const slip = d.best.slip; await this.shoot(from, answerHTML(a), slip ? { x: 655, y: 445 } : { x: 560, y: 60 }, 'splash'); this.head(slip ? 'Only a slip.' : 'Uncharted.'); const c = reality(p, a); this.put(el('div', { class: `sum tiny${wordy(p) ? ' long' : ''}`, html: sumHTML(p, a) }), el('p', { class: 'idea' }, slip ? `The idea was fine. The pen ${slip.how}.` : 'No wrong idea I know leads there.'), c && this.check(c), this.acts(el('button', { class: 'go', 'data-touch': '', onclick: () => this.askSum(this.sumFor(this.subject)) }, 'Another sum'))); return; }
      await this.shoot(from, answerHTML(a), top.id); this.found(p, a, d, top);
    } finally { this.busy = false; }
  }
  // turn to the tab this idea belongs under, by where it stands on the map
  turnTo(id) {
    const d = this.map.maths, p = d?.at[id]; if (!p) return; let town = null, near = 1e9; for (const t of d.towns) { const r = Math.hypot(t.x - p.x, t.y - p.y); if (r < near) { near = r; town = t; } }
    const c = d.countries[town.of], tab = c.name === 'Calculus' ? 'Calculus' : { Algebra: 'Letters', 'Geometry and Measure': 'Shapes', 'Data and Statistics': 'Chance' }[c.of] || (/^Fractions$/.test(c.name) ? 'Fractions' : /Decimal|Rounding/.test(c.name) ? 'Decimals' : /Negative/.test(c.name) ? 'Minus' : /Percent|Ratio|Proportion/.test(c.name) ? 'Percent' : /Surd|Indices/.test(c.name) ? 'Powers' : 'Numbers'); this.subject = tab; this.mark?.(tab);
  }
  // the page after a landing: name, thought, working, objection
  found(p, a, d, top) {
    if (this.loose) { this.turnTo(top.id); this.loose = false; }
    this.head(`${top.rule.name}.`); const best = d.best, fix = fixFor(top.id), next = predict(top.id, this.asked), c = reality(p, a);
    this.put(el('div', { class: `sum tiny${wordy(p) ? ' long' : ''}`, html: sumHTML(p, a) }), el('p', { class: 'idea' }, top.rule.says), this.working(p, best), c && this.check(c), fix && this.source('What works', fix.text, fix.who, fix.url),
      this.acts(next && el('button', { class: 'go', 'data-touch': '', onclick: () => this.guess(top, next) }, 'Read my mind'), el('button', { class: 'go quiet', 'data-touch': '', onclick: () => this.askSum(this.sumFor(this.subject)) }, 'Another sum')));
  }
  acts(...b) { return el('div', { class: 'acts' }, ...b); }
  check(c) { return el('div', { class: 'check', html: `<p>${plain(c.say)}</p>${picture(c.pic)}` }); }
  source(tag, text, who, url) { return el('small', { class: 'src', html: `<b>${tag}.</b> ${text} <a href="${url}" target="_blank" rel="noopener">${who}</a>`, style: 'margin-top:10px' }); }
  working(p, best) {
    const box = el('div', { class: 'work' }); let i = 1;
    if (best.column) { const { op, a, b, cells, crossed = [], wrong = [] } = best.column, n = Math.max(a.length, b.length, cells.length); let used = n; while (used > 1 && !(+cells[used - 1]) && a[used - 1] === undefined | (used > a.length)) used--; const g = el('div', { class: 'col', style: `grid-template-columns:repeat(${n + 1},auto)` }), lead = k => cells.slice(k).every(x => !+x), at = (arr, k) => (arr[k] === undefined || arr.slice(k).every(x => !+x) && k > 0 ? '' : arr[k]);
      const row = (sign, f) => { g.append(el('b', {}, sign)); for (let k = n - 1; k >= 0; k--) g.append(f(k)); }; row('', k => { const x = crossed.find(c => c[0] === k); return el('b', { class: x ? 'x' : '' }, String(at(a, k))); }); row(op === '-' ? '−' : op === '*' ? '×' : '+', k => el('b', {}, String(at(b, k)))); g.append(el('span', { class: 'r' })); row('', k => el('b', { class: wrong.includes(k) ? 'bad' : '' }, lead(k) && k > 0 ? '' : String(cells[k] ?? ''))); box.append(g); return box; }
    const steps = best.steps.filter((s, k) => k || s.wrong), first = ask(p); for (const s of steps) { if (s.s === first && !s.wrong) continue; const e = el('div', { style: `--i:${i++}`, class: s.wrong ? 'bad' : '', html: `${typeset(s.s)}${s.wrong ? ring : ''}` }); box.append(e); } return box.children.length > 1 || (box.children.length && steps.at(-1).s !== show(best.answer)) ? box : null;
  }
  // the envelope: the next wrong answer, written down before you give it
  guess(top, next) {
    this.head('I know your next one.'); this.asked.push(next.p); const env = el('div', { class: 'envelope', role: 'img', 'aria-label': 'A sealed envelope' }, el('div', { class: 'slip' }), el('div', { class: 'body' }), el('div', { class: 'flap' }), el('div', { class: 'wax' }));
    const chips = this.chips(next.p, async a => { if (env.classList.contains('open')) return; $('.slip', env).innerHTML = answerHTML(next.says); env.classList.add('open'); chips.style.pointerEvents = 'none'; await wait(650); const hit = same(a, next.says), right = same(a, diagnoseRight(next.p)); this.head(hit ? 'Told you.' : right ? 'You changed your mind.' : 'You surprised me.'); $('.sum', this.page).innerHTML = sumHTML(next.p, a); chips.remove(); const d = !hit && !right ? diagnose(next.p, a) : null, id = d?.ideas[0]?.rule && d.best.exact ? d.ideas[0] : top; const c = reality(next.p, next.says);
      this.page.append(...[c && this.check(c), this.acts(el('button', { class: 'go', 'data-touch': '', onclick: () => (hit || right ? this.askSum(this.sumFor(this.subject)) : this.answer(next.p, a, env)) }, hit || right ? 'Another sum' : 'See where that goes'))].filter(Boolean)); }, next.says);
    this.put(el('p', { class: 'idea', style: 'color:var(--ink)' }, 'Sealed. Answer it the same way.'.replace('“', '')), env, el('div', { class: `sum${wordy(next.p) ? ' long' : ''}`, html: sumHTML(next.p) }), chips); $('.idea', this.page).className = 'fact';
  }
  // a pin was pressed: show the sum that lives there
  visit(id) { this.loose = true; const p = questionsFor(id)[0], m = p.mindsHere.find(m => m.mind.ids.length === 1 && m.mind.ids[0] === id && !m.mind.only); this.asked = [p]; this.map.plant(id); const d = diagnose(p, m.answer), top = { id, rule: rules[id] }; this.found(p, m.answer, { ...d, best: d.minds.find(x => x.mind.ids.length === 1 && x.mind.ids[0] === id && !x.mind.only) || d.best }, top); }
}
const diagnoseRight = p => forge(p, 0).right;
