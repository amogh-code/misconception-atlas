// Letters: expanding, collecting, solving and differentiating, with the wrong turns.
import { parseSym, polyOf, showPoly, showTerm, term, mulTerm, collect, key, varsOf } from './sym.js';
import { Q, likeQ, int } from './num.js';

const isSum = e => e.op === '+' || e.op === '-';
const bracket = p => `(${showPoly(p)})`;
const sym = s => ({ k: 'sym', s });
const one = t => Object.keys(t.m).filter(v => t.m[v]).length === 0;

// Splits a parsed expression into signed chunks at its top level.
function chunks(e, sign = 1, out = []) {
  if (isSum(e) && !(e.paren && (out.length || sign < 0))) { chunks(e.a, sign, out); chunks(e.b, e.op === '-' ? -sign : sign, out); }
  else if (e.op === 'neg') chunks(e.a, -sign, out);
  else out.push({ sign, e });
  return out;
}
const hasBracket = e => !!(e.paren || (e.a && hasBracket(e.a)) || (e.b && hasBracket(e.b)));
const flat = e => { const p = polyOf(e); return p && p.length > 1 ? p : null; };
const monomial = e => { const p = polyOf(e); return p && p.length === 1 ? p[0] : null; };
const factors = e => (e.op === '*' ? [...factors(e.a), ...factors(e.b)] : [e]);

export function simplify(expr, T) {
  const e = typeof expr === 'string' ? parseSym(expr) : expr;
  const parts = chunks(e), done = parts.map(() => null);
  const view = () => parts.map((c, i) => {
    const s = done[i] ? showPoly(done[i]) : c.e.paren && parts.length > 1 ? `(${raw(c.e)})` : raw(c.e), neg = !done[i] && c.sign < 0;
    if (i === 0) return (neg ? '-' : '') + s;
    return done[i] ? (s.startsWith('-') ? ` - ${s.slice(1)}` : ` + ${s}`) : (neg ? ' - ' : ' + ') + s;
  }).join('');
  T.line(view());
  parts.forEach((c, i) => {
    if (monomial(c.e) && !hasPowerWork(c.e)) { const m = monomial(c.e); done[i] = [term(m.c * c.sign, m.m)]; }
  });
  parts.forEach((c, i) => { if (!done[i]) { done[i] = work(c, i, T); T.line(view()); } });
  let p = done.flat().filter(t => t.c !== 0);
  return gather(p, T);
}

const hasPowerWork = e => factors(e).filter(f => !('num' in f)).length > 1 && (() => { const seen = new Set(); for (const f of factors(e)) for (const v of varsOf(f)) { if (seen.has(v)) return true; seen.add(v); } return false; })() || (e.op === '^' && !('v' in e.a));

export function raw(e) {
  if ('num' in e) return String(e.num);
  if ('v' in e) return e.v;
  if (e.fn) return e.fn === 'sqrt' ? `√(${raw(e.a)})` : `${e.fn} ${/^[\w^]+$/.test(raw(e.a)) ? raw(e.a) : `(${raw(e.a)})`}`;
  const w = x => (isSum(x) || x.op === 'neg' ? `(${raw(x)})` : raw(x));
  switch (e.op) {
    case 'neg': return `-${w(e.a)}`;
    case '+': return `${raw(e.a)} + ${raw(e.b)}`;
    case '-': return `${raw(e.a)} - ${w(e.b)}`;
    case '*': return `${w(e.a)}${/^\d/.test(raw(e.b)) || (e.b.fn) || (e.a.fn) ? ' * ' : (varsOf(e.a).size && varsOf(e.b).size && !isSum(e.a) && !isSum(e.b)) ? ' * ' : ''}${w(e.b)}`;
    case '/': return `${isSum(e.a) ? `(${raw(e.a)})` : raw(e.a)}/${/^\w+$/.test(raw(e.b)) ? raw(e.b) : `(${raw(e.b)})`}`;
    case '^': return `${/^\w$/.test(raw(e.a)) || /^\d+$/.test(raw(e.a)) ? raw(e.a) : `(${raw(e.a)})`}^${/^(\w|\d+)$/.test(raw(e.b)) ? raw(e.b) : `(${raw(e.b)})`}`;
  }
}

function work({ sign, e }, at, T) {
  // (a + b)^2, (2x)^3, (x^2)^3
  if (e.op === '^' && 'num' in e.b) {
    const n = e.b.num, inner = flat(e.a), m = monomial(e.a);
    if (inner && n === 2) {
      if (T.fork({ 'square-each-part': 1 })) return inner.map(t => scale(powTerm(t, 2, true), sign));
      T.line(`${sign < 0 ? '-' : ''}${bracket(inner)}${bracket(inner)}`);
      return times(inner, inner).map(t => scale(t, sign));
    }
    if (m) {
      const nested = Object.values(m.m).some(p => p > 1), numbered = m.c !== 1 && !one(m);
      const f = T.fork({ 'powers-of-powers-add': nested, 'power-skips-the-number': numbered });
      if (f === 'powers-of-powers-add') return [term(sign * m.c ** n, map(m.m, p => p + n))];
      if (f) return [term(sign * m.c, map(m.m, p => p * n))];
      return [scale(powTerm(m, n), sign)];
    }
  }
  if (e.op === '/') {
    const top = flat(e.a), k = monomial(e.b);
    if (top && k) {
      const whole = t => one(k) ? Number.isInteger(t.c / k.c) : false;
      const f = T.fork({ 'cancels-only-one-term': top.length === 2 && top.some(whole) });
      if (f) { const hit = top.findLastIndex(whole); const r = top.map((t, i) => (i === hit ? term(t.c / k.c, t.m) : t)); return (top[hit].c === k.c && one(top[hit]) ? r.filter((_, i) => i !== hit) : r).map(t => scale(t, sign)); }
      return top.map(t => term((sign * t.c) / k.c, map2(t.m, k.m)));
    }
    const m = monomial(e.a);
    if (m && k) {
      const shared = Object.keys(k.m).find(v => m.m[v] > 0 && m.m[v] % k.m[v] === 0 && m.m[v] / k.m[v] !== m.m[v] - k.m[v]);
      if (shared && T.fork({ 'powers-divide-too': 1 })) return [term((sign * m.c) / k.c, { ...m.m, [shared]: m.m[shared] / k.m[shared] })];
      return [term((sign * m.c) / k.c, map2(m.m, k.m))];
    }
  }
  const fs = factors(e), sums = fs.filter(f => flat(f)), rest = fs.filter(f => !flat(f)).map(monomial);
  if (rest.some(r => !r)) throw new Error('That is beyond what I can work through.');
  if (sums.length === 0) {
    const same = rest.filter(r => !one(r)), share = same.length === 2 && Object.keys(same[0].m).find(v => same[1].m[v]);
    if (share) {
      const [a, b] = same, pa = a.m[share], pb = b.m[share];
      const f = T.fork({ 'x-times-x-is-two-x': pa === 1 && pb === 1, 'powers-multiply-in-a-product': pa * pb !== pa + pb && pa > 1 && pb > 1 });
      if (f === 'x-times-x-is-two-x') return [a.c === 1 && b.c === 1 ? term(2 * sign, a.m) : term(sign * a.c * b.c, a.m)];
      if (f) return [term(sign * a.c * b.c, { ...a.m, [share]: pa * pb })];
    }
    return [scale(rest.reduce(mulTerm), sign)];
  }
  if (sums.length === 1) {
    const inner = flat(sums[0]), k = scale(rest.length ? rest.reduce(mulTerm) : term(1), sign);
    const lone = rest.length === 0;
    if (lone && sign > 0) return inner;
    const f = T.fork({
      'bracket-only-meets-first': !lone,
      'minus-only-meets-first': k.c < 0,
    });
    if (f === 'bracket-only-meets-first') return [mulTerm(k, inner[0]), ...inner.slice(1)];
    if (f) return [mulTerm(k, inner[0]), ...inner.slice(1).map(t => mulTerm(term(Math.abs(k.c), k.m), t))];
    return inner.map(t => mulTerm(k, t));
  }
  if (sums.length === 2) {
    const [a, b] = sums.map(flat), k = scale(rest.length ? rest.reduce(mulTerm) : term(1), sign);
    if (T.fork({ 'only-firsts-and-lasts': a.length === 2 && b.length === 2 })) return [mulTerm(a[0], b[0]), mulTerm(a[1], b[1])].map(t => mulTerm(k, t));
    return times(a, b).map(t => mulTerm(k, t));
  }
  throw new Error('That is beyond what I can work through.');
}
const map = (m, f) => Object.fromEntries(Object.entries(m).map(([v, p]) => [v, f(p)]));
const map2 = (a, b) => { const m = { ...a }; for (const v in b) m[v] = (m[v] || 0) - b[v]; return m; };
const scale = (t, k) => term(t.c * k, t.m);
const powTerm = (t, n, positive) => term(positive ? Math.abs(t.c) ** n * Math.sign(t.c) : t.c ** n, map(t.m, p => p * n));
const times = (a, b) => a.flatMap(x => b.map(y => mulTerm(x, y)));

function gather(p, T) {
  const before = showPoly(p);
  const kinds = new Map(); p.forEach(t => { const k = key(t.m); kinds.set(k, (kinds.get(k) || 0) + 1); });
  const like = [...kinds.values()].some(n => n > 1), letters = p.filter(t => !one(t));
  const twoLike = p.length === 2 && kinds.size === 1 && !one(p[0]);
  const f = T.fork({
    'adding-makes-powers': twoLike && p[0].c > 0 && p[1].c > 0 && Object.keys(p[0].m).length === 1,
    'taking-away-the-letter': twoLike && Math.abs(p[1].c) === 1 && p[1].c < 0 && p[0].c > 1,
    'unlike-terms-stick-together': collect(p).length === 2 && collect(p).every(t => t.c > 0) && Object.values(Object.assign({}, ...p.map(t => t.m))).every(x => x === 1),
  });
  if (f === 'adding-makes-powers') { const v = Object.keys(p[0].m)[0]; const r = [term(p[0].c + p[1].c === 2 && p[0].c === 1 ? 1 : p[0].c + p[1].c, { [v]: p[0].m[v] + p[1].m[v] })]; T.line(showPoly(r)); return sym(showPoly(r)); }
  if (f === 'taking-away-the-letter') { T.line(String(p[0].c)); return sym(String(p[0].c)); }
  if (f) { const c = collect(p); const r = [term(c[0].c + c[1].c, Object.assign({}, c[0].m, c[1].m))]; T.line(showPoly(r)); return sym(showPoly(r)); }
  const out = collect(p).sort((a, b) => Math.max(0, ...Object.values(b.m)) - Math.max(0, ...Object.values(a.m)));
  if (showPoly(out) !== before) T.line(showPoly(out));
  return sym(showPoly(out));
}

// ---- equations ----
export function solveEquation(left, right, v, T) {
  const L = parseSym(left), R = parseSym(right);
  T.line(`${raw(L)} = ${raw(R)}`);
  // x^2 = k
  if (L.op === '^' && 'v' in L.a && L.b.num === 2 && 'num' in R) {
    const k = R.num;
    const f = T.fork({ 'square-undone-by-halving': 1, 'one-root-only': 1 });
    if (f === 'square-undone-by-halving') return ans(k / 2, v, T);
    const r = Math.sqrt(k); if (!Number.isInteger(r)) throw new Error('That root does not come out exactly.');
    if (f) return ans(r, v, T);
    T.line(`${v} = ${r} or ${-r}`); return { k: 'set', items: [int(r), int(-r)] };
  }
  // x^2 = kx
  if (L.op === '^' && 'v' in L.a && L.b.num === 2) {
    const m = polyOf(R);
    if (m && m.length === 1 && m[0].m[v] === 1) {
      if (T.fork({ 'divides-away-a-solution': 1 })) { T.line(`${v} = ${m[0].c}`); return int(m[0].c); }
      T.line(`${v}(${v} - ${m[0].c}) = 0`); T.line(`${v} = 0 or ${m[0].c}`); return { k: 'set', items: [int(0), int(m[0].c)] };
    }
  }
  // (x - a)(x + b) = 0
  if (L.op === '*' && 'num' in R && R.num === 0) {
    const a = polyOf(L.a), b = polyOf(L.b);
    if (a && b && [a, b].every(p => p.length <= 2)) {
      const rt = p => (p.length === 1 ? 0 : -p[1].c / p[0].c);
      const f = T.fork({ 'roots-copy-the-signs': a.length === 2 || b.length === 2 });
      const r = [a, b].map(p => (f ? -rt(p) : rt(p)) || 0);
      T.line(`${v} = ${r[0]} or ${r[1]}`); return { k: 'set', items: r.map(x => likeQ(ratio(x), 'frac')) };
    }
  }
  // brackets first
  const open = side => {
    const p = polyOf(side); if (p && !hasBracket(side)) return p;
    T.quiet++; const s = simplify(side, T); T.quiet--; return polyOf(parseSym(s.s));
  };
  // x / k ± b = c
  const frac = side => { const c = chunks(side); const i = c.findIndex(q => q.e.op === '/' && 'v' in q.e.a && 'num' in q.e.b); return i < 0 ? null : { k: c[i].e.b.num, s: c[i].sign, rest: c.filter((_, j) => j !== i).reduce((t, q) => t + q.sign * ('num' in q.e ? q.e.num : NaN), 0) }; };
  const fL = frac(L);
  if (fL && 'num' in R && fL.s > 0) {
    let c = R.num;
    if (fL.rest) { c = T.fork({ 'crosses-without-changing-sign': 1 }) ? c + fL.rest : c - fL.rest; T.line(`${v}/${fL.k} = ${c}`); }
    return ans(T.fork({ 'undoes-division-by-dividing': 1 }) ? c / fL.k : c * fL.k, v, T);
  }
  let l = open(L), r = open(R); if (!l || !r) throw new Error('I can only solve straight-line equations and simple squares.');
  if ([...l, ...r].some(t => Object.values(t.m).some(p => p !== 1 && p !== 0))) throw new Error('I can only solve straight-line equations and simple squares.');
  if (hasBracket(L) || hasBracket(R)) T.line(`${showPoly(l)} = ${showPoly(r)}`);
  const cf = (p, letter) => p.filter(t => !one(t) === letter).reduce((s, t) => s + t.c, 0);
  let a = cf(l, true), b = cf(l, false), c = cf(r, true), d = cf(r, false);
  const eq = () => T.line(`${showPoly([term(a, { [v]: 1 }), term(b)])} = ${showPoly([term(c, { [v]: 1 }), term(d)])}`);
  if (l.length > 2 || r.length > 2) eq();
  if (a && b && !c && a > 0 && T.fork({ 'unlike-terms-stick-together': b > 0 })) { a += b; b = 0; eq(); }
  if (a > 1 && b && !c && d % a === 0 && T.fork({ 'divides-only-one-term': 1 })) { T.line(`${showPoly([term(1, { [v]: 1 }), term(b)])} = ${d / a}`); return ans(d / a - b, v, T); }
  if (c) {
    if (a === 0) { [a, b, c, d] = [c, d, a, b]; }
    else { a = T.fork({ 'crosses-without-changing-sign': 1 }) ? a + c : a - c; c = 0; eq(); }
  }
  if (b) { d = T.fork({ 'crosses-without-changing-sign': 1 }) ? d + b : d - b; b = 0; eq(); }
  if (a === 0) return { k: 'text', s: 'no solution' };
  if (a === 1) return ans(d, v, T);
  const f = T.fork({
    'undoes-times-by-subtracting': a > 1,
    'undoes-times-by-multiplying': a > 1,
    'divides-the-wrong-way-up': Math.abs(d) < Math.abs(a) && d !== 0 && a > 0,
    'minus-lost-on-the-way': a < 0 && d !== 0,
  });
  if (f === 'undoes-times-by-subtracting') return ans(d - a, v, T);
  if (f === 'undoes-times-by-multiplying') return ans(d * a, v, T);
  if (f === 'divides-the-wrong-way-up') return ans(a / d, v, T);
  if (f === 'minus-lost-on-the-way') return ans(-d / a, v, T);
  return ans(d / a, v, T);
}
function ratio(x) { for (let d = 1; d < 1000; d++) if (Math.abs(x * d - Math.round(x * d)) < 1e-9) return Q(Math.round(x * d), d); return Q(NaN, 1); }
function ans(x, v, T) { const a = likeQ(ratio(x), 'frac'); T.line(`${v} = ${a.k === 'int' ? a.n : `${a.n}/${a.d}`}`); return a; }

// ---- slopes of curves ----
export function differentiate(text, T, v = 'x') {
  const e = parseSym(text);
  const dep = n => varsOf(n).has(v), N = num => ({ num }), mul = (a, b) => ('num' in a && a.num === 1 ? b : 'num' in b && b.num === 1 ? a : { op: '*', a, b });
  const D = {
    sin: u => ({ fn: 'cos', a: u }), cos: u => ({ op: 'neg', a: { fn: 'sin', a: u } }), tan: u => ({ op: '/', a: N(1), b: { op: '^', a: { fn: 'cos', a: u }, b: N(2) } }),
    ln: u => ({ op: '/', a: N(1), b: u }), exp: u => ({ fn: 'exp', a: u }), sqrt: u => ({ op: '/', a: N(1), b: { op: '*', a: N(2), b: { fn: 'sqrt', a: u } } }),
  };
  const isE = n => 'v' in n && n.v === 'e';
  const chain = (outer, u) => { const du = d(u); if ('num' in du && du.num === 1) return outer; return T.fork({ 'chain-rule-inside-forgotten': 1 }) ? outer : mul(du, outer); };
  function d(n) {
    if (!dep(n)) return N(0);
    if ('v' in n) return N(1);
    if (n.fn) return chain(D[n.fn](n.a), n.a);
    switch (n.op) {
      case 'neg': return { op: 'neg', a: d(n.a) };
      case '+': case '-': {
        const c = !dep(n.b) ? n.b : null, a = d(n.a);
        if (c) return T.fork({ 'constants-survive': n === e }) ? { op: n.op, a, b: c } : a;
        return { op: n.op, a, b: d(n.b) };
      }
      case '*':
        if (!dep(n.a)) return mul(n.a, d(n.b));
        if (T.fork({ 'product-rule-is-just-times': 1 })) return mul(d(n.a), d(n.b));
        return { op: '+', a: mul(d(n.a), n.b), b: mul(n.a, d(n.b)) };
      case '/':
        if (!dep(n.b)) return { op: '/', a: d(n.a), b: n.b };
        if (T.fork({ 'quotient-rule-is-just-divide': dep(n.a) })) return { op: '/', a: d(n.a), b: d(n.b) };
        return { op: '/', a: { op: '-', a: mul(d(n.a), n.b), b: mul(n.a, d(n.b)) }, b: { op: '^', a: n.b, b: N(2) } };
      case '^':
        if (!dep(n.b)) {
          const p = n.b.num ?? (n.b.op === 'neg' ? -n.b.a.num : NaN);
          if (p < 0 && T.fork({ 'negative-power-steps-up': 1 })) return chain(mul(N(p), { op: '^', a: n.a, b: N(p + 1) }), n.a);
          const f = T.fork({ 'power-never-drops': p > 1 });
          const q = f ? p : p - 1;
          return chain(mul(N(p), q === 1 ? n.a : { op: '^', a: n.a, b: N(q) }), n.a);
        }
        if (T.fork({ 'power-rule-on-an-exponential': !dep(n.a) && 'v' in n.b })) return mul(n.b, { op: '^', a: n.a, b: { op: '-', a: n.b, b: N(1) } });
        return chain(isE(n.a) ? n : mul(n, { fn: 'ln', a: n.a }), n.b);
    }
  }
  T.line(`d/dx (${raw(e)})`);
  const out = d(e); T.line(neat(out));
  return sym(neat(out));
}
// Tidies 1*x, 0+..., and pulls numbers together so the line reads as a person would write it.
function neat(e) {
  const p = (() => { try { return polyOf(e); } catch { return null; } })();
  if (p) return showPoly(p);
  const go = n => {
    if (!n.op || n.op === 'neg') return n.fn ? { fn: n.fn, a: go(n.a) } : n.op ? { op: 'neg', a: go(n.a) } : n;
    const a = go(n.a), b = go(n.b);
    if (n.op === '*' && (a.num === 0 || b.num === 0)) return { num: 0 };
    if (n.op === '*' && a.num === 1) return b; if (n.op === '*' && b.num === 1) return a;
    if (n.op === '*' && 'num' in b && !('num' in a)) return { op: '*', a: b, b: a };
    if (n.op === '*' && 'num' in a && b.op === '*' && 'num' in b.a) return { op: '*', a: { num: a.num * b.a.num }, b: b.b };
    if (n.op === '*' && b.op === '/' && b.a.num === 1) return { op: '/', a, b: b.b };
    if (n.op === '+' && a.num === 0) return b; if ((n.op === '+' || n.op === '-') && b.num === 0) return a;
    if (n.op === '^' && b.num === 1) return a;
    return { op: n.op, a, b };
  };
  return raw(go(e));
}
