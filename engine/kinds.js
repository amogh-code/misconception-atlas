// The other sorts of question: percent, ratio, comparing, averages, shapes, chance, converting.
import { Q, int, frac, dec, toQ, likeQ, qMul, qAdd, qSub, qDiv, qNum, show, decimalOf } from './num.js';

const D = q => likeQ(q, 'dec');

export const kinds = {
  // p% of n
  percentOf({ p, n }, T) {
    const P = toQ(p), N = toQ(n);
    T.line(`${show(p)}% of ${show(n)}`);
    const f = T.fork({ 'percent-means-divide-by': P.n > 0 && P.n !== 10 * P.d, 'percent-is-just-the-number': qNum(P) !== qNum(N) });
    if (f === 'percent-means-divide-by') { T.line(`${show(n)} ÷ ${show(p)}`); return D(qDiv(N, P)); }
    if (f) return p;
    T.line(`${show(p)}/100 * ${show(n)}`);
    return D(qMul(Q(P.n, P.d * 100), N));
  },
  // n changed by a run of percentages, e.g. [+10, -10]
  percentChange({ n, by }, T) {
    let v = toQ(n);
    T.line(`${show(n)} ${by.map(b => `${b < 0 ? '-' : '+'} ${Math.abs(b)}%`).join(' ')}`);
    if (by.length > 1 && T.fork({ 'percents-just-add-up': 1 })) { const s = by.reduce((a, b) => a + b, 0); T.line(`${show(n)} ${s < 0 ? '-' : '+'} ${Math.abs(s)}%`); by = [s]; }
    for (const b of by) {
      const f = T.fork({ 'percent-is-just-the-number': qNum(v) !== 100 && b !== 0, 'stops-at-the-change': by.length === 1 && b !== 0 });
      if (f === 'percent-is-just-the-number') v = qAdd(v, Q(b));
      else if (f) v = qMul(v, Q(Math.abs(b), 100));
      else v = qMul(v, Q(100 + b, 100));
      T.line(show(D(v)));
    }
    return D(v);
  },
  // after a change of p%, it is n. What was it before?
  percentBefore({ p, n }, T) {
    T.line(`? ${p < 0 ? '-' : '+'} ${Math.abs(p)}% = ${show(n)}`);
    if (T.fork({ 'undoes-percent-with-same-percent': 1 })) { T.line(`${show(n)} ${p < 0 ? '+' : '-'} ${Math.abs(p)}%`); return D(qMul(toQ(n), Q(100 - p, 100))); }
    T.line(`${show(n)} ÷ ${show(D(Q(100 + p, 100)))}`);
    return D(qDiv(toQ(n), Q(100 + p, 100)));
  },
  ratio({ a, b, c }, T) {
    T.line(`${a} : ${b} = ${c} : ?`);
    if (T.fork({ 'ratios-grow-by-adding': a !== b && c !== a })) { T.line(`${b} + ${c - a}`); return int(b + c - a); }
    T.line(`${b} * ${show(D(Q(c, a)))}`);
    return D(Q(b * c, a));
  },
  shareRatio({ n, a, b }, T) {
    T.line(`${n} in ${a} : ${b}`);
    if (T.fork({ 'ratio-read-as-a-fraction': a < b })) { T.line(`${a}/${b} of ${n}`); return D(Q(n * a, b)); }
    T.line(`${a}/${a + b} of ${n}`); return D(Q(n * a, a + b));
  },
  // more workers, less time
  workers({ w, d, w2 }, T) {
    T.line(`${w} * ${d} = ${w2} * ?`);
    if (T.fork({ 'more-always-means-more': 1 })) { T.line(`${d} * ${show(D(Q(w2, w)))}`); return D(Q(d * w2, w)); }
    return D(Q(w * d, w2));
  },
  // a + b = ? + c
  blank({ a, b, c }, T) {
    T.line(`${a} + ${b} = [] + ${c}`);
    const f = T.fork({ 'equals-means-here-comes-the-answer': 1, 'adds-everything-in-sight': 1 });
    if (f === 'equals-means-here-comes-the-answer') { T.line(`${a} + ${b} = ${a + b}`); return int(a + b); }
    if (f) { T.line(`${a} + ${b} + ${c}`); return int(a + b + c); }
    return int(a + b - c);
  },
  compare({ items }, T) {
    const q = items.map(v => qNum(toQ(v))), best = score => { let k = 0; score.forEach((s, i) => { if (s > score[k]) k = i; }); return score.filter(s => s === score[k]).length > 1 ? null : items[k]; };
    T.line(items.map(show).join('  ?  '));
    const kind = items.every(v => v.k === 'dec' || v.k === 'int') ? (q.every(x => x < 0) ? 'neg' : 'dec') : items.every(v => v.k === 'frac') ? 'frac' : '';
    if (kind === 'dec' && items.some(v => v.k === 'dec') && new Set(items.map(v => (v.k === 'dec' ? v.i : v.n))).size === 1) {
      const tail = v => (v.k === 'dec' ? v.f : ''), longer = best(items.map(v => Number(tail(v) || 0))), shorter = best(items.map(v => -tail(v).length + qNum(toQ(v)) / 100)), digits = best(items.map(v => tail(v).length));
      const f = T.fork({ 'longer-decimal-is-bigger': longer, 'more-digits-is-bigger': digits && (!longer || show(digits) !== show(longer)), 'shorter-decimal-is-bigger': shorter && new Set(items.map(v => tail(v).length)).size > 1 });
      if (f) return f === 'longer-decimal-is-bigger' ? longer : f === 'more-digits-is-bigger' ? digits : shorter;
    }
    if (kind === 'neg' && T.fork({ 'bigger-digits-beat-the-minus': 1 })) return best(q.map(Math.abs));
    if (kind === 'frac') {
      const bottom = best(items.map(v => v.d)), top = best(items.map(v => v.n + v.d / 1000)), gap = best(items.map(v => -(v.d - v.n)));
      const f = T.fork({ 'bigger-bottom-is-bigger': bottom, 'both-numbers-bigger-is-bigger': top && bottom && show(top) === show(bottom) && items.every(v => v.n !== items[0].n || v === items[0]), 'smallest-gap-is-biggest': gap });
      if (f) return f === 'smallest-gap-is-biggest' ? gap : f === 'bigger-bottom-is-bigger' ? bottom : top;
    }
    return best(q) || { k: 'text', s: 'equal' };
  },
  mean({ xs }, T) {
    const s = xs.reduce((a, b) => a + b, 0); T.line(`(${xs.join(' + ')}) ÷ ${xs.length}`);
    const f = T.fork({ 'zero-does-not-count': xs.includes(0), 'divides-only-the-last': xs[xs.length - 1] % xs.length === 0 });
    if (f === 'zero-does-not-count') { const n = xs.filter(Boolean).length; T.line(`${s} ÷ ${n}`); return D(Q(s, n)); }
    if (f) { const l = xs[xs.length - 1]; T.line(`${s - l} + ${l} ÷ ${xs.length}`); return D(qAdd(Q(s - l), Q(l, xs.length))); }
    T.line(`${s} ÷ ${xs.length}`); return D(Q(s, xs.length));
  },
  median({ xs }, T) {
    const sorted = [...xs].sort((a, b) => a - b), mid = a => (a.length % 2 ? Q(a[a.length >> 1]) : Q(a[a.length / 2 - 1] + a[a.length / 2], 2));
    T.line(xs.join(', '));
    if (sorted.join() !== xs.join() && T.fork({ 'middle-without-sorting': 1 })) return D(mid(xs));
    T.line(sorted.join(', ')); return D(mid(sorted));
  },
  mode({ xs }, T) {
    const c = {}; xs.forEach(x => { c[x] = (c[x] || 0) + 1; }); const m = Math.max(...Object.values(c)), v = +Object.keys(c).find(k => c[k] === m);
    T.line(xs.join(', ')); return int(T.fork({ 'mode-is-the-count': m !== v }) ? m : v);
  },
  range({ xs }, T) {
    T.line(xs.join(', ')); const hi = Math.max(...xs), lo = Math.min(...xs);
    if (T.fork({ 'range-is-the-biggest': lo !== 0 })) return int(hi);
    T.line(`${hi} - ${lo}`); return int(hi - lo);
  },
  area({ w, h }, T) {
    T.line(`${w} by ${h}`); if (T.fork({ 'area-is-the-edge': 1 })) { T.line(`${w} + ${h} + ${w} + ${h}`); return int(2 * (w + h)); }
    T.line(`${w} * ${h}`); return D(qMul(rq(w), rq(h)));
  },
  perimeter({ w, h }, T) {
    T.line(`${w} by ${h}`); const f = T.fork({ 'edge-is-the-area': 1, 'only-two-sides-counted': 1 });
    if (f === 'edge-is-the-area') { T.line(`${w} * ${h}`); return int(w * h); }
    if (f) { T.line(`${w} + ${h}`); return int(w + h); }
    T.line(`2 * (${w} + ${h})`); return int(2 * (w + h));
  },
  triangle({ b, h }, T) {
    if (T.fork({ 'triangle-forgets-the-half': 1 })) { T.line(`${b} * ${h}`); return int(b * h); }
    T.line(`1/2 * ${b} * ${h}`); return D(Q(b * h, 2));
  },
  hypotenuse({ a, b }, T) {
    T.line(`√(${a}^2 + ${b}^2)`); const f = T.fork({ 'root-splits-the-sum': 1, 'forgets-to-root-at-the-end': 1 });
    if (f === 'root-splits-the-sum') { T.line(`${a} + ${b}`); return int(a + b); }
    T.line(`√(${a * a + b * b})`); if (f) return int(a * a + b * b);
    const r = Math.sqrt(a * a + b * b); if (!Number.isInteger(r)) throw new Error('That root does not come out exactly.');
    return int(r);
  },
  // every side k times longer: how many times the area (or volume)?
  scaleUp({ k, dim }, T) {
    T.line(`${k} times as ${dim === 3 ? 'long, wide and tall' : 'long and wide'}`);
    if (T.fork({ 'double-the-side-double-the-area': 1 })) return int(k);
    T.line(Array(dim).fill(k).join(' * ')); return int(k ** dim);
  },
  squareUnits({ n, k, from, to }, T) {
    T.line(`${n} ${from}^2 = ? ${to}^2`);
    if (T.fork({ 'square-units-scale-like-lengths': 1 })) { T.line(`${n} * ${k}`); return int(n * k); }
    T.line(`${n} * ${k} * ${k}`); return int(n * k * k);
  },
  circle({ r, given }, T) {
    T.line(given === 'd' ? `diameter ${r}` : `radius ${r}`); const R = given === 'd' ? r / 2 : r;
    const f = T.fork({ 'circle-area-uses-the-rim': R !== 2, 'diameter-used-as-radius': given === 'd' });
    const pi = c => { T.line(`${c}π`); return { k: 'sym', s: `${c}π`, pi: c }; };
    if (f === 'circle-area-uses-the-rim') { T.line(`2 * π * ${R}`); return pi(2 * R); }
    if (f) { T.line(`π * ${r}^2`); return pi(r * r); }
    T.line(`π * ${R}^2`); return pi(R * R);
  },
  toDecimal({ v }, T) {
    const t = show(v); T.line(`${t} = ?`);
    if (v.k === 'frac') {
      const f = T.fork({ 'fraction-bar-is-a-point': 1, 'fraction-digits-in-a-row': v.d < 10 || v.n < 10, 'one-over-is-point': v.n === 1 && v.d < 10 });
      if (f === 'fraction-bar-is-a-point') return dec(`${v.n}.${v.d}`);
      if (f === 'one-over-is-point') return dec(`0.${v.d}`);
      if (f) return dec(`0.${v.n}${v.d}`);
      T.line(`${v.n} ÷ ${v.d}`); const s = decimalOf(toQ(v)); if (!s) throw new Error('That decimal never ends.'); return dec(s);
    }
    const p = v.v; if (qNum(toQ(p)) < 10 && T.fork({ 'percent-drops-into-tenths': 1 })) return dec(`0.${show(p).replace('.', '')}`);
    return D(toQ(v));
  },
  toFraction({ v }, T) {
    T.line(`${show(v)} = ?`);
    if (v.k === 'dec' && +v.i === 0 && T.fork({ 'point-becomes-one-over': +v.f !== 1 })) return frac(1, +v.f);
    const q = toQ(v); if (v.f) T.line(`${+(v.i + v.f)}/${10 ** v.f.length}`); return frac(q.n, q.d);
  },
  toPercent({ v }, T) {
    T.line(`${show(v)} = ?%`);
    const pct = x => ({ k: 'pct', v: x });
    if (v.k === 'dec') { if (T.fork({ 'percent-just-drops-the-point': v.f.length !== 2 && +v.i === 0 })) return pct(int(+v.f)); }
    else if (v.k === 'frac') { const f = T.fork({ 'fraction-digits-in-a-row': v.n < 10 && v.d < 10, 'top-number-is-the-percent': v.d !== 100 }); if (f) return pct(int(f === 'fraction-digits-in-a-row' ? +`${v.n}${v.d}` : v.n)); }
    return pct(D(qMul(toQ(v), Q(100))));
  },
  round({ v, to }, T) {
    const s = show(v); T.line(`${s} → ${to === 0 ? 'whole number' : `${to} decimal place${to > 1 ? 's' : ''}`}`);
    const at = (x, n) => { const p = 10 ** n; return Math.floor(x * p + 0.5 + 1e-9) / p; };
    const x = +s, steps = []; let y = x; for (let n = v.f.length - 1; n >= to; n--) { y = at(y, n); steps.push(y.toFixed(n)); }
    const f = T.fork({ 'rounds-in-a-chain': y !== at(x, to), 'just-chops-it-off': Math.floor(x * 10 ** to) / 10 ** to !== at(x, to) });
    if (f === 'rounds-in-a-chain') { steps.forEach(k => T.line(k)); return likeQ(toQ(dec(steps[steps.length - 1])), 'dec'); }
    if (f) return likeQ(toQ(dec((Math.floor(x * 10 ** to) / 10 ** to).toFixed(to))), 'dec');
    return likeQ(toQ(dec(at(x, to).toFixed(to))), 'dec');
  },
  slope({ x1, y1, x2, y2 }, T) {
    T.line(`(${x1}, ${y1}) → (${x2}, ${y2})`);
    if (T.fork({ 'slope-upside-down': 1 })) { T.line(`${x2 - x1}/${y2 - y1}`); return likeQ(Q(x2 - x1, y2 - y1), 'frac'); }
    T.line(`${y2 - y1}/${x2 - x1}`); return likeQ(Q(y2 - y1, x2 - x1), 'frac');
  },
  diceSum({ s }, T) {
    T.line(`two dice, total ${s}`); if (T.fork({ 'every-outcome-equally-likely': 1 })) return frac(1, 11);
    const w = 6 - Math.abs(s - 7); return likeQ(Q(w, 36), 'frac');
  },
  bothHappen({ a, b }, T) {
    T.line(`${show(a)} and ${show(b)}`); if (T.fork({ 'and-means-add': 1 })) { T.line(`${show(a)} + ${show(b)}`); return likeQ(qAdd(toQ(a), toQ(b)), 'frac'); }
    T.line(`${show(a)} * ${show(b)}`); return likeQ(qMul(toQ(a), toQ(b)), 'frac');
  },
  streak({ n }, T) {
    T.line(`${n} heads in a row. Next?`); if (T.fork({ 'tails-is-due': 1 })) return { k: 'text', s: 'tails' };
    return { k: 'text', s: 'same' };
  },
};
const rq = x => toQ(Number.isInteger(x) ? int(x) : dec(String(x)));
