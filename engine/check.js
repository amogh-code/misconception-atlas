// Reality checks: for any question and any wrong answer, one short line and one picture
// that let the answer trip over itself. Nothing here says "wrong"; the numbers do.
import { toQ, qNum, qAdd, qSub, show, isNum, int, Q, likeQ } from './num.js';
import { parseSym, evalSym, varsOf, tidy } from './sym.js';
import { work } from './problem.js';

const num = v => (v && isNum(v) ? qNum(toQ(v)) : NaN);
const r = (x, p = 3) => String(+x.toFixed(p));
const fr = v => show(v);
const words = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];
const Cap = s => s[0].toUpperCase() + s.slice(1);

export function reality(p, wrote) {
  let right; try { right = work(p).answer; } catch { return null; }
  const w = num(wrote), t = num(right);
  switch (p.kind) {
    case 'calc': return calc(p, wrote, right, w, t);
    case 'simplify': return trySome(p, wrote);
    case 'derive': return tangent(p, wrote, right);
    case 'solve': return putBack(p, wrote, right);
    case 'percentOf': {
      const n = num(p.n), q = num(p.p);
      return { say: `10% is ${r(n / 10)}. So ${r(q)}% is ${q === 10 ? 'that' : q < 10 ? 'less than that' : `${r(q / 10, 2)} of those`}.`, pic: { type: 'percent', whole: n, part: q, claim: w, truth: t } };
    }
    case 'percentChange': return { say: p.by.length > 1 ? `The second ${Math.abs(p.by[1])}% is of ${r(num(p.n) * (1 + p.by[0] / 100))}.` : `${Math.abs(p.by[0])}% of ${show(p.n)} is ${r(num(p.n) * Math.abs(p.by[0]) / 100)}.`, pic: { type: 'steps', values: p.by.reduce((a, b) => [...a, a[a.length - 1] * (1 + b / 100)], [num(p.n)]), claim: w } };
    case 'percentBefore': return { say: `${Math.abs(p.p)}% ${p.p < 0 ? 'off' : 'on'} ${show(wrote)} is ${r(w * (1 + p.p / 100))}. Not ${show(p.n)}.`, pic: { type: 'steps', values: [w, w * (1 + p.p / 100)], target: num(p.n) } };
    case 'ratio': return { say: `Each batch needs ${p.a} and ${p.b}. ${p.c % p.a ? 'Mix it and look.' : `Make ${p.c / p.a} batches.`}`, pic: { type: 'paint', a: [p.a, p.b], b: [p.c, w], c: [p.c, t] } };
    case 'shareRatio': return { say: `${p.a} parts and ${p.b} parts make ${p.a + p.b} parts.`, pic: { type: 'parts', a: p.a, b: p.b, n: p.n, claim: w } };
    case 'workers': return { say: `More hands. ${w > p.d ? 'Longer?' : 'Count the work.'}`, pic: { type: 'workers', w: p.w, d: p.d, w2: p.w2, claim: w, truth: t } };
    case 'blank': return { say: `${p.a + p.b} on the left. ${w + p.c} on the right.`, pic: { type: 'balance', left: p.a + p.b, right: w + p.c, L: `${p.a} + ${p.b}`, R: `${show(wrote)} + ${p.c}` } };
    case 'compare': {
      const all = p.items.map(v => ({ v: num(v), s: show(v) }));
      return p.items.every(v => v.k === 'frac') ? { say: 'Cut two bars and look.', pic: { type: 'bars', items: p.items.map(v => ({ n: v.n, d: v.d, s: show(v) })) } } : { say: 'Put them on the line.', pic: { type: 'line', marks: all, lit: show(right), claimMark: show(wrote) } };
    }
    case 'mean': return { say: 'Level the towers.', pic: { type: 'towers', xs: p.xs, claim: w, truth: t } };
    case 'median': return { say: 'Line them up by size first.', pic: { type: 'sort', xs: p.xs, truth: t, claim: w } };
    case 'mode': return { say: `${show(wrote)} is how many times. ${show(right)} is what came up.`, pic: { type: 'dots', xs: p.xs, truth: t } };
    case 'range': return { say: `They start at ${Math.min(...p.xs)}, not 0.`, pic: { type: 'line', marks: p.xs.map(x => ({ v: x, s: String(x) })), gap: [Math.min(...p.xs), Math.max(...p.xs)] } };
    case 'area': return { say: 'Count the squares inside.', pic: { type: 'grid', w: p.w, h: p.h, fill: true } };
    case 'perimeter': return { say: 'Walk all the way round.', pic: { type: 'grid', w: p.w, h: p.h, walk: true } };
    case 'triangle': return { say: `${p.b} by ${p.h} fills the whole box.`, pic: { type: 'half', b: p.b, h: p.h } };
    case 'hypotenuse': return { say: w >= p.a + p.b ? `Along and up is only ${p.a + p.b}. The short cut cannot be longer.` : 'Measure it.', pic: { type: 'shortcut', a: p.a, b: p.b, claim: w, truth: t } };
    case 'circle': { const R = p.given === 'd' ? p.r / 2 : p.r; return { say: `The box around it is ${r(4 * R * R)}. The circle is a bit over three quarters.`, pic: { type: 'circle', r: R, claim: wrote.pi ? wrote.pi * Math.PI : w } }; }
    case 'scaleUp': return { say: 'Tile it and count.', pic: { type: 'tiles', k: p.k, dim: p.dim } };
    case 'squareUnits': return { say: `${p.k} along and ${p.k} up.`, pic: { type: 'tiles', k: p.k, dim: 2, units: [p.from, p.to] } };
    case 'toDecimal': case 'toFraction': case 'toPercent': {
      const v = num(p.v);
      return { say: v < 1 && w > 1 ? `${show(p.v)} is less than one whole.` : `They land in different places.`, pic: { type: 'line', marks: [{ v, s: show(p.v) }], claim: { v: w, s: show(wrote) }, from: 0 } };
    }
    case 'round': { const step = 10 ** -p.to; return { say: `Is ${show(p.v)} nearer ${show(right)} or ${show(wrote)}?`, pic: { type: 'line', marks: [{ v: num(p.v), s: show(p.v) }], truth: { v: t, s: show(right) }, claim: { v: w, s: show(wrote) }, tight: step } }; }
    case 'slope': return { say: `For every 1 across, it climbs ${show(right)}.`, pic: { type: 'graph', pts: [[p.x1, p.y1], [p.x2, p.y2]], claim: w, truth: t } };
    case 'diceSum': return { say: `${Cap(words[6 - Math.abs(p.s - 7)])} of the 36 squares make ${p.s}.`, pic: { type: 'dice', s: p.s } };
    case 'bothHappen': return { say: 'Both at once is rarer than either.', pic: { type: 'both', a: num(p.a), b: num(p.b), A: show(p.a), B: show(p.b) } };
    case 'streak': return { say: 'The coin was not counting.', pic: { type: 'coins', n: p.n } };
  }
  return null;
}

function calc(p, wrote, right, w, t) {
  const n = p.tree;
  if (right.k === 'text') { const d = n.xs[0].v.n; return { say: `${show(wrote)} lots of 0 is 0. Not ${d}.`, pic: { type: 'balance', left: 0, right: d, L: `${show(wrote)} * 0`, R: String(d) } }; }
  if (wrote.k === 'text') return null;
  if (n.t === 'seq' && n.xs.length === 2 && n.xs.every(x => x.t === 'val')) {
    const A = n.xs[0].v, B = n.xs[1].v, a = num(A), b = num(B), op = n.ops[0];
    if (op === '+' && A.k !== 'pct') {
      const say = a > 0 && b > 0 && w < Math.max(a, b) - 1e-12 ? 'You added. It got smaller.' : a > 0 && b > 0 && w === Math.max(a, b) ? 'You added. Nothing moved.' : b < 0 && w > a ? 'You went the wrong way.' : a > 0 && b > 0 ? `${show(wrote)} take away ${fr(B)} is ${minus(wrote, B)}. Not ${fr(A)}.` : 'Take both hops. See where they land.';
      return { say, pic: { type: 'hops', start: a, hop: b, S: fr(A), H: `+ ${b < 0 ? `(${fr(B)})` : fr(B)}`, claim: { v: w, s: show(wrote) }, truth: { v: t, s: show(right) } } };
    }
    if (op === '-') {
      const say = a > 0 && b > 0 && w > a ? 'You took away. It got bigger.' : b < 0 && w < a ? 'Taking away a debt leaves you with more.' : a < 0 && b > 0 && w > a ? 'You went down from below zero. You cannot end up higher.' : `${show(wrote)} and ${b < 0 ? `(${fr(B)})` : fr(B)} make ${sum(wrote, B)}. Not ${fr(A)}.`;
      return { say, pic: { type: 'hops', start: a, hop: -b, S: fr(A), H: `- ${b < 0 ? `(${fr(B)})` : fr(B)}`, claim: { v: w, s: show(wrote) }, truth: { v: t, s: show(right) } } };
    }
    if (op === '*') {
      const [s, S, L] = Math.abs(a) < Math.abs(b) ? [a, A, B] : [b, B, A], big = num(L);
      if (a > 0 && b > 0 && a < 1 && b < 1) return { say: w > Math.min(a, b) ? `A piece of ${fr(S)} came out bigger than ${fr(S)}.` : 'Shade one across, the other down.', pic: { type: 'both', a, b, A: fr(A), B: fr(B), claim: w } };
      if (s > 0 && s < 1) return { say: `${fr(S)}, ${r(big)} times over.`, pic: { type: 'repeat', n: Math.round(big), v: s, s: fr(S), claim: { v: w, s: show(wrote) }, truth: { v: t, s: show(right) } } };
      if (a > 0 && b > 0) {
        if (B.k === 'int' && b === 10) return { say: w === a ? `${show(wrote)} is still ${fr(A)}.` : 'Ten of them, side by side.', pic: { type: 'line', marks: [{ v: a, s: fr(A) }], truth: { v: t, s: show(right) }, claim: { v: w, s: show(wrote) }, from: 0 } };
        const lo = lead(a, Math.floor), lo2 = lead(b, Math.floor), hi = lead(a, Math.ceil), hi2 = lead(b, Math.ceil);
        const say = w < lo * lo2 ? `${lo} × ${lo2} is already ${lo * lo2}.` : w > hi * hi2 ? `Even ${hi} × ${hi2} is only ${hi * hi2}.` : w < lo * b ? `${lo} × ${fr(B)} is already ${r(lo * b, 2)}.` : w < a * lo2 ? `${fr(A)} × ${lo2} is already ${r(a * lo2, 2)}.` : 'Cut it into four boxes.';
        return { say, pic: { type: 'boxes', a, b, claim: w, truth: t } };
      }
      return { say: a < 0 && b < 0 ? `Watch the pattern: ${r(a)} × 1, × 0, × −1.` : `${r(Math.max(a, b))} lots of ${r(Math.min(a, b))}.`, pic: { type: 'pattern', a: Math.min(a, b), b: Math.max(a, b), claim: w } };
    }
    if (op === '÷') {
      if (b > 0 && b < 1) return { say: `How many ${plural(B)} fit in ${fr(A)}?`, pic: { type: 'fit', whole: a, piece: b, s: fr(B), claim: { v: w, s: show(wrote) }, truth: { v: t, s: show(right) } } };
      return { say: `${show(wrote)} × ${fr(B)} is ${product(wrote, B)}. Not ${fr(A)}.`, pic: { type: 'balance', left: num(wrote) * b, right: a, L: `${show(wrote)} * ${fr(B)}`, R: fr(A) } };
    }
  }
  if (n.t === 'pow' && n.b.t === 'val' && n.e.t === 'val') {
    const b = num(n.b.v), e = num(n.e.v);
    if (e > 1) return { say: Array(Math.min(e, 6)).fill(show(n.b.v)).join(' × ').replace(/-/g, '−'), pic: { type: 'power', b, e, claim: w, truth: t } };
    if (e === 0.5) return { say: `${show(wrote)} × ${show(wrote)} is ${r(w * w)}. Not ${r(b)}.`, pic: { type: 'root', n: b, claim: w, truth: t } };
    return { say: 'Follow the ladder down. Divide each time.', pic: { type: 'ladder', b, e, claim: w } };
  }
  if (n.t === 'root') return { say: `${show(wrote)} × ${show(wrote)} is ${r(w * w)}. Not ${r(t * t)}.`, pic: { type: 'root', n: t * t, claim: w, truth: t } };
  const xs = n.xs || [];
  if (n.t === 'seq' && xs.length === 3 && xs.every(x => x.t === 'val' && x.v.k === 'int' && x.v.n > 0)) {
    const [a, b, c] = xs.map(x => x.v.n), [o, q] = n.ops;
    if (o === '+' && q === '*') return { say: `${Cap(words[a] || String(a))} loose. ${Cap(words[c] || String(c))} ${c === 1 ? 'bag' : 'bags'} of ${b}.`, pic: { type: 'bags', loose: a, bags: c, each: b, claim: w } };
    if (o === '-' && q === '*') return { say: `${a}, then give away ${words[b] || b} lots of ${c}.`, pic: { type: 'walk', start: a, moves: Array(b).fill(-c), claim: w } };
    if (/[+-]/.test(o) && /[+-]/.test(q)) return { say: `Walk it. ${o === '-' ? 'Back' : 'On'} ${b}, ${q === '-' ? 'back' : 'on'} ${c}.`, pic: { type: 'walk', start: a, moves: [o === '-' ? -b : b, q === '-' ? -c : c], claim: w } };
    if (o === '÷' && q === '*') return { say: `Share ${a} between ${b}. Then take ${c} shares.`, pic: { type: 'parts', a: c, b: Math.max(0, b - c), n: a, claim: w } };
  }
  if (n.t === 'seq' && xs.length === 2 && n.ops[0] === '*' && xs[0].t === 'val' && xs[1].t === 'seq' && xs[1].ops[0] === '+' && xs[1].xs.every(x => x.t === 'val')) { const [b, c] = xs[1].xs.map(x => num(x.v)); return { say: `${num(xs[0].v)} rows of ${b + c}.`, pic: { type: 'grid', w: b + c, h: num(xs[0].v), fill: true, split: b } }; }
  if (n.t === 'seq' && xs.length === 2 && xs[1].t === 'pow') { const a = num(xs[0].v), b = num(xs[1].b.v); return { say: `${Cap(words[a] || String(a))} squares, each ${b} by ${b}.`, pic: { type: 'squares', n: a, side: b } }; }
  if (n.t === 'neg') return { say: 'The square goes to the 3, not to the minus.'.replace('3', n.a.b ? show(n.a.b.v) : '3'), pic: { type: 'line', marks: [{ v: 0, s: '0' }], truth: { v: t, s: show(right) }, claim: { v: w, s: show(wrote) } } };
  return { say: 'Put both on the line.', pic: { type: 'line', marks: [{ v: 0, s: '0' }], truth: { v: t, s: show(right) }, claim: { v: w, s: show(wrote) } } };
}
const lead = (x, f) => { const p = 10 ** Math.floor(Math.log10(x)); return x < 10 ? (Number.isInteger(x) ? x : f(x)) : f(x / p) * p; };
const plain = (q, ...from) => { // written the way the question was
  if (from.some(v => v.k === 'mixed') && q.d !== 1 && q.n > q.d) return `${Math.floor(q.n / q.d)} ${q.n % q.d}/${q.d}`;
  return show(likeQ(q, from.some(v => v.k === 'frac' || v.k === 'mixed') ? 'frac' : 'dec'));
};
const sum = (a, b) => plain(qAdd(toQ(a), toQ(b)), a, b);
const minus = (a, b) => plain(qSub(toQ(a), toQ(b)), a, b);
const product = (a, b) => show(likeQ(Q(toQ(a).n * toQ(b).n, toQ(a).d * toQ(b).d), 'dec'));
const plural = v => (v.k === 'frac' && v.n === 1 ? { 2: 'halves', 3: 'thirds', 4: 'quarters', 5: 'fifths', 6: 'sixths', 8: 'eighths' }[v.d] || fr(v) + 's' : `${fr(v)}s`);

// Pick a number, try both sides. For squares of a sum, show the two missing strips instead.
function trySome(p, wrote) {
  const L = parseSym(p.src), R = parseSym(wrote.k === 'sym' ? tidy(wrote.s) : show(wrote)), v = [...varsOf(L), ...varsOf(R)][0] || 'x';
  for (const x of [2, 3, 1, 5, 4]) {
    const a = evalSym(L, { [v]: x }), b = evalSym(R, { [v]: x });
    if (!Number.isFinite(a) || !Number.isFinite(b) || Math.abs(a - b) < 1e-9) continue;
    const m = /^\((\w) ([+]) (\d+)\)\^2$/.exec(p.src);
    if (m && +m[3] <= 9) return { say: 'Two strips went missing.', pic: { type: 'strips', v: m[1], n: +m[3], x, a, b } };
    return { say: `Try ${v} = ${x}.`, pic: { type: 'try', v, x, left: p.src, right: wrote.s, a, b } };
  }
  return null;
}

// Put the answer back where the letter was.
function putBack(p, wrote, right) {
  const L = parseSym(p.left), R = parseSym(p.right), at = x => [evalSym(L, { [p.v]: x }), evalSym(R, { [p.v]: x })];
  const xs = wrote.k === 'set' ? wrote.items.map(num) : [num(wrote)];
  const bad = xs.find(x => Math.abs(at(x)[0] - at(x)[1]) > 1e-9);
  if (bad !== undefined) { const [a, b] = at(bad); return { say: `Put ${r(bad)} back in: ${r(a)}. Not ${r(b)}.`.replace(/-/g, '−'), pic: { type: 'balance', left: a, right: b, L: p.left.replace(new RegExp(`(\\d)${p.v}`, 'g'), `$1 * ${p.v}`).replace(new RegExp(p.v, 'g'), bad < 0 ? `(${r(bad)})` : r(bad)), R: p.right.replace(new RegExp(`(\\d)${p.v}`, 'g'), `$1 * ${p.v}`).replace(new RegExp(p.v, 'g'), r(bad)) } }; }
  const missed = right.k === 'set' ? right.items.map(num).find(x => !xs.includes(x)) : undefined;
  if (missed === undefined) return null;
  return { say: `That works. So does ${r(missed)}.`.replace(/-/g, '−'), pic: { type: 'parabola', src: [p.left, p.right], v: p.v, roots: right.items.map(num), have: xs } };
}

// Lay the claimed slope on the real curve.
function tangent(p, wrote, right) {
  const f = parseSym(p.src), c = parseSym(tidy(wrote.s ?? show(wrote))), g = parseSym(tidy(right.s ?? show(right)));
  for (const x of [1, 2, 0.5, 1.5, 0.8]) {
    const m = evalSym(c, { x }), t = evalSym(g, { x }), y = evalSym(f, { x });
    if ([m, t, y].every(Number.isFinite) && Math.abs(m - t) > 0.08 * (1 + Math.abs(t))) return { say: 'Lay your slope on the curve.', pic: { type: 'tangent', src: p.src, x, y, m, t } };
  }
  return null;
}
export { int };
