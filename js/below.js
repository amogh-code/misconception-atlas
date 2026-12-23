// Below the map: the railway of root ideas, and thirty papers that sort themselves.
import { $, el } from './kit.js';
import { typeset } from './typeset.js';
import { sumHTML, answerHTML } from './book.js';
import { questionsFor } from '../engine/bank.js';
import { sortPapers } from '../engine/play.js';
import { read, readAnswer, ask } from '../engine/problem.js';
import { show } from '../engine/num.js';
import { minds } from '../engine/diagnose.js';

export const tracks = [
  { name: 'Bigger digits, bigger number', color: '#c8102e', ids: ['tops-and-bottoms', 'longer-decimal-is-bigger', 'bigger-bottom-is-bigger', 'fraction-bar-is-a-point', 'point-is-a-wall', 'bigger-digits-beat-the-minus'] },
  { name: 'Do it bit by bit', color: '#1f5fa8', ids: ['only-matching-digits-times', 'mixed-numbers-part-by-part', 'root-splits-the-sum', 'square-each-part', 'cancels-only-one-term', 'product-rule-is-just-times'] },
  { name: 'More goes with more', color: '#2b8a57', ids: ['dividing-always-shrinks', 'ratios-grow-by-adding', 'percents-just-add-up', 'double-the-side-double-the-area', 'square-units-scale-like-lengths', 'more-always-means-more'] },
  { name: 'A rhyme I remember', color: '#8a4aa0', ids: ['two-minuses-make-a-plus', 'times-ten-adds-a-zero', 'percent-means-divide-by', 'power-is-times', 'and-means-add', 'power-rule-on-an-exponential'] },
  { name: 'Always small from big', color: '#b8701a', ids: ['smaller-from-larger', 'always-divide-big-by-small', 'always-take-small-from-big', 'smaller-fraction-from-larger', 'divides-the-wrong-way-up'] },
  { name: 'An answer must be one thing', color: '#0f7d86', ids: ['equals-means-here-comes-the-answer', 'adds-everything-in-sight', 'unlike-terms-stick-together', 'one-root-only', 'divides-away-a-solution'] },
];
export function network(root, { visit, ride }) {
  for (const t of tracks) root.append(el('div', { class: 'track', style: `--c:${t.color}` }, el('button', { class: 'name', 'data-touch': '', 'aria-label': `Ride the line: ${t.name}`, onclick: () => ride(t) }, t.name), el('div', { class: 'stops' }, ...t.ids.map(id => { const p = questionsFor(id)[0], m = p.mindsHere.find(m => m.mind.ids.length === 1 && m.mind.ids[0] === id && !m.mind.only); return el('button', { class: 'stop', onclick: () => visit(id), html: `<span>${small(p, m.answer)}</span>` }); }))));
}
function small(p, a) {
  if (p.kind === 'compare') { const o = p.items.find(x => show(x) !== show(a)); return `${typeset(show(a))} &gt; ${typeset(show(o))}`; }
  if (p.kind === 'solve') return `${typeset(ask(p))}, ${p.v} = ${answerHTML(a)}`;
  if (p.kind === 'scaleUp') return `sides × ${p.k}, area × ${show(a)}`; if (p.kind === 'workers') return `${p.w} people, ${p.d} days.<br>${p.w2} people, ${show(a)} days`; if (p.kind === 'percentChange') return `${typeset(ask(p))} = ${answerHTML(a)}`; if (p.kind === 'bothHappen') return `${typeset(show(p.a))} and ${typeset(show(p.b))}: ${typeset(show(a))}`;
  return sumHTML(p, a).replace(/<\/?b>/g, '').replace(' as a decimal', '');
}

// a class that does not exist, made of the engine's own minds; the same every time
function madeUp(text, mixOf) { const p = read(text).problem, all = minds(p, { pairs: false }), out = []; for (const [id, n] of Object.entries(mixOf)) { const m = id === 'right' ? all[0] : all.find(m => m.mind.ids[0] === id && !m.mind.only); for (let i = 0; i < n; i++) out.push(m ? m.answer : readAnswer(id, p)); } return { p, answers: out.map((a, i) => [Math.sin(i * 78.2 + 4) * 1e4 % 1, a]).sort((a, b) => a[0] - b[0]).map(x => x[1]) }; }
const demo = [['1/2 + 1/3', { right: 11, 'tops-and-bottoms': 10, 'bottoms-matched-tops-forgotten': 5, 'took-the-bigger-bottom': 3, '7/6': 1 }], ['52 - 38', { right: 12, 'smaller-from-larger': 9, 'borrow-never-paid': 6, 15: 2, 90: 1 }], ['3x = 12', { right: 14, 'undoes-times-by-subtracting': 8, 'undoes-times-by-multiplying': 5, 3: 3 }]];
export class Pile {
  constructor({ visit }) { this.visit = visit; this.floor = $('#floor'); this.head = $('#pilehead'); demo.forEach(([q, m], i) => $('#sums').append(el('button', { 'data-touch': '', 'aria-pressed': String(!i), html: typeset(ask(read(q).problem)), onclick: e => { for (const b of $('#sums').children) b.setAttribute('aria-pressed', String(b === e.currentTarget)); this.lay(madeUp(q, m)); } }))); this.lay(madeUp(...demo[0])); $('#sort').addEventListener('click', () => (this.sorted ? this.lay(this.now) : this.sort()));
    $('#mine').addEventListener('submit', e => { e.preventDefault(); const err = $('#merr'); err.textContent = ''; try { const p = read($('#mq').value).problem, answers = $('#ma').value.split(/[,;\n]+/).map(s => s.trim()).filter(Boolean).slice(0, 60).map(s => readAnswer(s, p)); if (!answers.length) throw 0; minds(p); this.lay({ p, answers }); requestAnimationFrame(() => requestAnimationFrame(() => this.sort())); this.head.scrollIntoView({ behavior: 'smooth' }); } catch { err.textContent = 'I need one sum, then answers with commas between them.'; } });
    new ResizeObserver(() => { const w = this.floor.clientWidth; if (w !== this.w) { this.w = w; this.place(); } }).observe(this.floor); }
  lay(now) { this.now = now; this.sorted = false; this.piles = null; this.w = this.floor.clientWidth; this.floor.className = 'floor'; const n = now.answers.length; this.head.textContent = n === 30 ? 'Thirty papers.' : `${n} papers.`; $('#sort').textContent = 'Sort them'; this.floor.replaceChildren(...now.answers.map((a, i) => { const s = el('div', { class: 'sheet', style: `--i:${i}`, html: `<span>${answerHTML(a)}</span>` }); return s; })); this.place(); }
  sort() { const { p, answers } = this.now; this.piles = sortPapers(answers.map((answer, who) => ({ who, problem: p, answer }))); this.sorted = true; const ideas = this.piles.filter(x => x.rule).length, W = ['No', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven']; this.head.textContent = `${W[ideas] || ideas} wrong ${ideas === 1 ? 'idea' : 'ideas'}.`; $('#sort').textContent = 'Mix them up'; for (const x of this.piles) this.floor.append(x.el = el('div', { class: 'heap' }, el('b', {}, String(x.papers.length)), x.rule ? el('button', { onclick: () => this.visit(x.id) }, x.rule.name) : x.id === 'right' ? 'Right' : 'One of a kind')); requestAnimationFrame(() => { this.floor.classList.add('sorted'); this.place(); }); }
  place() {
    const W = this.floor.clientWidth, sheets = [...this.floor.querySelectorAll('.sheet')]; if (!sheets.length || !W) return; const sw = sheets[0].offsetWidth, sh = sheets[0].offsetHeight, put = (s, x, y, r) => { s.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) rotate(${r.toFixed(1)}deg)`; }, rnd = i => { const v = Math.sin(i * 12.9898 + 1) * 43758.5453; return v - Math.floor(v); };
    if (!this.piles) { const cols = Math.max(3, Math.floor(W / (sw * 1.25))), rows = Math.ceil(sheets.length / cols), gapY = Math.min(sh * 1.12, (this.floor.clientHeight - sh) / Math.max(1, rows)); this.floor.style.height = ''; sheets.forEach((s, i) => put(s, (i % cols) * (W - sw) / Math.max(1, cols - 1) + (rnd(i) - 0.5) * 16, 8 + Math.floor(i / cols) * gapY + (rnd(i + 50) - 0.5) * 18, (rnd(i + 99) - 0.5) * 22)); return; }
    const n = this.piles.length, per = W < 700 ? 2 : n, cw = W / per; let y0 = 0, tall = 0; this.piles.forEach((x, k) => { const c = k % per; if (k && !c) { y0 += tall + 34; tall = 0; } const across = Math.max(1, Math.floor((cw - 18) / (sw * 0.72))), X = c * cw; x.el.style.transform = `translate(${X}px,${y0}px)`; x.el.style.width = `${Math.min(cw - 14, 230)}px`; const top = 98; x.papers.forEach((q, i) => put(sheets[q.who], X + (i % across) * sw * 0.72, y0 + top + Math.floor(i / across) * sh * 0.76, (rnd(q.who) - 0.5) * 9)); tall = Math.max(tall, top + Math.floor((x.papers.length - 1) / across) * sh * 0.76 + sh); }); this.floor.style.height = `${Math.max(300, y0 + tall + 20)}px`;
  }
}
