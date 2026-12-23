// Every single operation on numbers, with the wrong turns students take inside it.
import { Q, qAdd, qSub, qMul, qDiv, toQ, likeQ, int, frac, mixed, dec, show, lcm, gcd } from './num.js';
import { addWhole, subWhole, mulWhole } from './whole.js';

const neg = v => (v.k === 'int' ? int(-v.n) : v.k === 'frac' ? frac(-v.n, v.d) : v.k === 'dec' ? { ...v, neg: !v.neg } : { ...v, neg: !v.neg });
const wrap = v => { const s = show(v); return s.startsWith('-') ? `(${s})` : s; };
const under = v => (v.k === 'frac' ? v : frac(v.n, 1));
const simple = (n, d) => { if (!d) return { k: 'text', s: 'undefined' }; const g = gcd(n, d); return d / g === 1 ? int(n / g) : frac(n / g, d / g); };
const isMixed = v => v.k === 'mixed';
const improper = v => { const q = toQ(v); return frac((v.neg ? -1 : 1) * (v.w * v.d + v.n), v.d); };

export function operate(a, op, b, T) {
  if (a.k === 'text' || b.k === 'text') return { k: 'text', s: 'undefined' };
  if (a.k === 'pct') a = likeQ(toQ(a), 'dec'); if (b.k === 'pct') b = likeQ(toQ(b), 'dec');
  if (a.k === 'dec' || b.k === 'dec') return withDecimals(a, op, b, T);
  if (a.k === 'int' && b.k === 'int') return withInts(a.n, op, b.n, T);
  return withFractions(a, op, b, T);
}

function withInts(a, op, b, T) {
  if (op === '+') {
    if (a >= 0 && b >= 0) return int(addWhole(a, b, T));
    if (a < 0 && b < 0) { const f = T.fork({ 'two-minuses-make-a-plus': 1, 'minus-minus-shrinks': a !== b }); return int(f === 'two-minuses-make-a-plus' ? -a - b : f ? Math.abs(a - b) : a + b); }
    if (b < 0) { const f = T.fork({ 'plus-minus-means-plus': 1, 'minus-sticks-to-the-answer': a > -b }); if (f) return int(f === 'plus-minus-means-plus' ? a - b : -(a + b)); T.line(`${a} - ${-b}`); return withInts(a, '-', -b, T); }
    const f = T.fork({ 'minus-sticks-to-the-answer': 1, 'minus-gets-lost': -a > b });
    return int(f === 'minus-sticks-to-the-answer' ? a - b : f ? -a - b : a + b);
  }
  if (op === '-') {
    if (b < 0) {
      if (T.fork({ 'double-minus-ignored': 1 })) { T.line(`${a} - ${-b}`); return withInts(a, '-', -b, T); }
      T.line(`${a} + ${-b}`); return withInts(a, '+', -b, T);
    }
    if (a < 0) {
      const f = T.fork({ 'two-minuses-make-a-plus': 1, 'minus-minus-shrinks': -a !== b });
      return int(f === 'two-minuses-make-a-plus' ? -a + b : f ? -Math.abs(-a - b) : a - b);
    }
    if (a >= b) return int(subWhole(a, b, T));
    const f = T.fork({ 'always-take-small-from-big': 1, 'cannot-go-below-zero': 1 });
    return int(f === 'always-take-small-from-big' ? b - a : f ? 0 : a - b);
  }
  const sign = Math.sign(a) * Math.sign(b) || 1, x = Math.abs(a), y = Math.abs(b);
  const signed = v => {
    if (a < 0 && b < 0 && T.fork({ 'two-negatives-stay-negative': 1 })) return negate(v);
    if (sign < 0) return T.fork({ 'minus-forgotten-in-times': 1 }) ? v : negate(v);
    return v;
  };
  if (op === '*') return signed(int(mulWhole(x, y, T)));
  return signed(divide(x, y, T));
}
const negate = v => (v.k === 'text' ? v : neg(v));

function divide(a, b, T) {
  if (b === 0) { const f = a ? T.fork({ 'divide-by-zero-is-zero': 1, 'divide-by-zero-changes-nothing': 1 }) : null; return f === 'divide-by-zero-is-zero' ? int(0) : f ? int(a) : { k: 'text', s: 'undefined' }; }
  if (a === 0) return int(0);
  if (a < b && T.fork({ 'always-divide-big-by-small': 1 })) return divide(b, a, T);
  if (a % b === 0) {
    const q = a / b, s = String(q);
    if (/[1-9]0+[1-9]/.test(s) && T.fork({ 'zero-lost-in-division': 1 })) return int(Number(s.replace(/0/g, '')));
    return int(q);
  }
  if (a > b) {
    const q = Math.floor(a / b), r = a % b;
    const f = T.fork({ 'remainder-becomes-decimal': likeQ(Q(a, b), 'dec').k !== 'dec' || toQ(dec(`${q}.${r}`)).n / toQ(dec(`${q}.${r}`)).d !== a / b, 'remainder-thrown-away': 1 });
    if (f === 'remainder-becomes-decimal') return dec(`${q}.${r}`);
    if (f) return int(q);
    const v = likeQ(Q(a, b), 'dec'); v.rem = { q, r }; return v;
  }
  return likeQ(Q(a, b), 'dec');
}

function withDecimals(a, op, b, T) {
  const qa = toQ(a), qb = toQ(b), plain = qa.n >= 0 && qb.n >= 0 && a.k !== 'frac' && b.k !== 'frac' && a.k !== 'mixed' && b.k !== 'mixed';
  const A = a.k === 'int' ? dec(String(Math.abs(a.n))) : a, B = b.k === 'int' ? dec(String(Math.abs(b.n))) : b;
  if (op === '+' || op === '-') {
    if (plain) {
      const places = Math.max(A.f.length, B.f.length), go = (x, y) => (op === '+' ? x + y : x - y);
      const wall = A.f && B.f && (() => { const w = go(+A.i, +B.i), p = op === '+' ? +A.f + +B.f : Math.abs(+A.f - +B.f); return w < 0 ? null : dec(`${w}.${p}`); })();
      const right = A.f.length !== B.f.length && (() => { const r = go(+(A.i + A.f), +(B.i + B.f)); if (r < 0) return null; const s = String(r).padStart(places + 1, '0'); return dec(`${s.slice(0, -places)}.${s.slice(-places)}`); })();
      const truth = op === '+' ? qAdd(qa, qb) : qSub(qa, qb), off = v => v && (q => q.n * truth.d !== truth.n * q.d)(toQ(v));
      // 24.8 - 2.26: nothing above the 6, so the 6 is copied down
      const down = op === '-' && B.f.length > A.f.length && +B.f.slice(A.f.length) > 0 && (() => { const k = A.f.length, w = +(A.i + A.f) - +(B.i + B.f.slice(0, k)); if (w < 0) return null; const s = String(w).padStart(k + 1, '0'); return dec(`${k ? s.slice(0, -k) : s}.${k ? s.slice(-k) : ''}${B.f.slice(k)}`); })();
      const f = T.fork({ 'point-is-a-wall': off(wall), 'decimals-lined-up-right': off(right), 'zero-minus-n-is-n': off(down) });
      if (f) return f === 'point-is-a-wall' ? wall : f === 'zero-minus-n-is-n' ? down : right;
      if (op === '-' && truth.n < 0 && T.fork({ 'always-take-small-from-big': 1 })) return likeQ(Q(-truth.n, truth.d), 'dec');
    }
    return likeQ(op === '+' ? qAdd(qa, qb) : qSub(qa, qb), 'dec');
  }
  if (op === '*') {
    if (plain) {
      const ten = [10, 100, 1000].includes(qb.n) && qb.d === 1 ? b.n : [10, 100, 1000].includes(qa.n) && qa.d === 1 ? a.n : 0;
      if (ten) {
        const D = qb.n === ten && qb.d === 1 ? A : B, z = String(ten).slice(1);
        const f = T.fork({ 'times-ten-adds-a-zero': !!D.f, 'times-ten-both-sides': !!D.f && +D.i > 0 });
        if (f) return dec(f === 'times-ten-adds-a-zero' ? `${D.i}.${D.f}${z}` : `${D.i}${z}.${D.f}${z}`);
      } else if (A.f && B.f) {
        const raw = +(A.i + A.f) * +(B.i + B.f), p = Math.max(A.f.length, B.f.length), s = String(raw).padStart(p + 1, '0');
        const f = T.fork({ 'keeps-the-places-in-times': 1, 'point-is-a-wall': +A.i > 0 && +B.i > 0 });
        if (f === 'keeps-the-places-in-times') return dec(`${s.slice(0, -p)}.${s.slice(-p)}`);
        if (f) return dec(`${+A.i * +B.i}.${+A.f * +B.f}`);
      }
    }
    return likeQ(qMul(qa, qb), 'dec');
  }
  if (plain && qb.n > 0 && qb.n < qb.d && qa.n > 0 && T.fork({ 'dividing-always-shrinks': 1 })) return likeQ(qMul(qa, qb), 'dec');
  if (plain && qa.n > 0 && qa.n * qb.d < qb.n * qa.d && T.fork({ 'always-divide-big-by-small': 1 })) return likeQ(qDiv(qb, qa), 'dec');
  return likeQ(qDiv(qa, qb), 'dec');
}

function withFractions(a, op, b, T) {
  const mixedIn = isMixed(a) || isMixed(b);
  const positive = toQ(a).n >= 0 && toQ(b).n >= 0;
  if (mixedIn && positive) {
    const part = v => (v.k === 'mixed' ? [v.w, frac(v.n, v.d)] : v.k === 'int' ? [v.n, null] : [0, v]);
    const [wa, fa] = part(a), [wb, fb] = part(b);
    if (op === '*' && fa && fb && wa && wb && T.fork({ 'mixed-numbers-part-by-part': 1 })) return joinWhole(wa * wb, simple(fa.n * fb.n, fa.d * fb.d));
    if (op === '-' && fa && fb && fa.n * fb.d < fb.n * fa.d && wa > wb && T.fork({ 'smaller-fraction-from-larger': 1 })) { const q = qSub(toQ(fb), toQ(fa)); return joinWhole(wa - wb, simple(q.n, q.d)); }
    if (op === '-' && !fa && fb && wa > wb && T.fork({ 'zero-minus-n-is-n': 1 })) return joinWhole(wa - wb, fb);
    if (op === '-' && fa && fb && wa > wb && fa.d !== fb.d && fa.n !== fb.n && T.fork({ 'tops-and-bottoms': 1 })) return mixed(wa - wb, Math.abs(fa.n - fb.n), Math.abs(fa.d - fb.d));
    if (op === '+' && fa && fb) { const f = plusMinus(fa, '+', fb, T); T.line(`${wa + wb} + ${show(f)}`); const q = qAdd(Q(wa + wb), toQ(f)); return asMixed(q); }
    a = isMixed(a) ? improper(a) : a; b = isMixed(b) ? improper(b) : b; T.line(`${show(a)} ${op} ${wrap(b)}`);
    const v = withFractions(a, op, b, T); return v.k === 'frac' && Math.abs(v.n) > v.d ? asMixed(toQ(v)) : v;
  }
  if (mixedIn) { a = isMixed(a) ? improper(a) : a; b = isMixed(b) ? improper(b) : b; }
  if (op === '-' && a.k === 'int' && b.k === 'frac' && a.n > 0 && b.n > 0 && b.n < b.d && T.fork({ 'zero-minus-n-is-n': 1 })) return mixed(a.n, b.n, b.d);
  if (op === '+' || op === '-') return plusMinus(under(a), op, under(b), T, a.k === 'int' || b.k === 'int');
  const A = under(a), B = under(b), hasInt = a.k === 'int' || b.k === 'int';
  if (op === '*') {
    if (hasInt) {
      const k = a.k === 'int' ? a.n : b.n, f = a.k === 'int' ? B : A;
      if (T.fork({ 'whole-times-top-and-bottom': k !== 1 && k !== 0 })) return frac(k * f.n, k * f.d);
    } else {
      const f = T.fork({ 'cross-multiplied-a-product': 1, 'common-bottom-kept-in-times': A.d === B.d });
      if (f === 'cross-multiplied-a-product') return simple(A.n * B.d, A.d * B.n);
      if (f) return simple(A.n * B.n, A.d);
    }
    if (!hasInt) T.line(`${A.n * B.n}/${A.d * B.d}`);
    return simple(A.n * B.n, A.d * B.d);
  }
  const share = a.k === 'int' && b.k === 'frac' && B.n === 1;
  const f = T.fork({ 'dividing-always-shrinks': share, 'forgot-to-flip': !share, 'flipped-the-first': b.k !== 'int' || a.k !== 'int', 'flipped-both': !hasInt, 'bottom-kept-in-divide': !hasInt && A.d === B.d && A.n % B.n === 0 });
  if (f === 'dividing-always-shrinks') return simple(A.n, B.d);
  if (f === 'forgot-to-flip') return simple(A.n * B.n, A.d * B.d);
  if (f === 'flipped-the-first') { T.line(`${A.d}/${A.n} * ${show(b)}`); return simple(A.d * B.n, A.n * B.d); }
  if (f === 'flipped-both') { T.line(`${A.d}/${A.n} * ${B.d}/${B.n}`); return simple(A.d * B.d, A.n * B.n); }
  if (f === 'bottom-kept-in-divide') return frac(A.n / B.n, A.d);
  T.line(`${show(a)} * ${B.n === 1 ? B.d : `${B.d}/${B.n}`}`);
  return simple(A.n * B.d, A.d * B.n);
}

function plusMinus(a, op, b, T, whole = false) {
  const L = lcm(a.d, b.d), big = Math.max(a.d, b.d), sum = (x, y) => (op === '+' ? x + y : x - y), positive = a.n > 0 && b.n > 0;
  const f = positive && T.fork({
    'tops-and-bottoms': op === '+' || (a.d !== b.d && a.n !== b.n),
    'bottoms-matched-tops-forgotten': a.d !== b.d && !whole && sum(a.n, b.n) !== 0,
    'took-the-bigger-bottom': a.d !== b.d && L !== big && sum(a.n, b.n) !== 0,
  });
  if (f === 'tops-and-bottoms') return op === '+' ? frac(a.n + b.n, a.d + b.d) : frac(Math.abs(a.n - b.n), Math.abs(a.d - b.d));
  if (f === 'bottoms-matched-tops-forgotten') { T.line(`${a.n}/${L} ${op} ${b.n}/${L}`); return frac(sum(a.n, b.n), L); }
  if (f === 'took-the-bigger-bottom') return frac(sum(a.n, b.n), big);
  if (a.d !== b.d) T.line(`${(a.n * L) / a.d}/${L} ${op} ${(b.n * L) / b.d}/${L}`);
  const n = sum((a.n * L) / a.d, (b.n * L) / b.d);
  return simple(n, L);
}
const joinWhole = (w, f) => (f.k === 'int' ? int(w + f.n) : f.n > f.d ? asMixed(qAdd(Q(w), toQ(f))) : w ? mixed(w, f.n, f.d) : f);
const asMixed = q => { if (q.d === 1) return int(q.n); const n = Math.abs(q.n), w = Math.floor(n / q.d); return w ? mixed(w, n % q.d, q.d, q.n < 0) : frac(q.n, q.d); };

export function power(b, e, T) {
  const E = toQ(e), B = toQ(b), kind = b.k === 'dec' ? 'dec' : 'frac';
  if (E.d === 2 && E.n === 1) return root(b, T, 'half-power-halves');
  if (E.d !== 1) return { k: 'text', s: 'undefined' };
  const n = E.n;
  if (n === 0) { const f = T.fork({ 'power-zero-is-zero': 1, 'power-zero-changes-nothing': B.n !== B.d }); return f === 'power-zero-is-zero' ? int(0) : f ? b : int(1); }
  const raise = k => Q(B.n ** k, B.d ** k);
  if (n < 0) {
    const f = T.fork({ 'negative-power-goes-negative': 1, 'power-is-times': 1 });
    if (f === 'power-is-times') return likeQ(qMul(B, E), kind);
    const r = raise(-n);
    return f ? likeQ(Q(-r.n, r.d), kind) : simple(r.d, r.n);
  }
  if (n > 1 && B.n * n !== B.n ** n && T.fork({ 'power-is-times': 1 })) { T.line(`${wrap(b)} * ${n}`); return likeQ(qMul(B, E), kind); }
  const r = raise(n);
  if (B.n < 0 && n % 2 === 0 && T.fork({ 'minus-survives-the-square': 1 })) return likeQ(Q(-r.n, r.d), kind);
  return likeQ(r, kind);
}

export function root(v, T, id = 'root-is-half') {
  const q = toQ(v);
  if (q.n < 0) return { k: 'text', s: 'undefined' };
  if (T.fork({ [id]: q.n !== 4 * q.d && q.n !== 0 })) return likeQ(Q(q.n, q.d * 2), 'dec');
  const a = Math.sqrt(q.n), b = Math.sqrt(q.d);
  if (Number.isInteger(a) && Number.isInteger(b)) return likeQ(Q(a, b), v.k);
  throw new Error('That root does not come out exactly.');
}
export { neg, wrap, simple };
