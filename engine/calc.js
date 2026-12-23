// Reads and works through arithmetic with several operations, brackets, powers and roots.
import { int, frac, mixed, dec, show, toQ } from './num.js';
import { tidy } from './sym.js';
import { operate, power, root } from './arith.js';

export function parseCalc(text) {
  const src = tidy(text).replace(/\s*÷\s*/g, ' ÷ ');
  let i = 0;
  const skip = () => { while (src[i] === ' ') i++; };
  const take = re => { const m = re.exec(src.slice(i)); if (m) i += m[0].length; return m; };
  const fail = () => { throw new Error('I could not read that.'); };
  function seq() {
    const xs = [], ops = [];
    skip(); xs.push(factor(true));
    for (;;) {
      skip(); const c = src[i];
      if (c && '+-*÷/'.includes(c)) { i++; ops.push(c === '/' ? '÷' : c); skip(); xs.push(factor(true)); }
      else if (c === '(' || src.startsWith('sqrt', i)) { ops.push('*'); xs.push(factor(false)); }
      else break;
    }
    return xs.length === 1 ? xs[0] : { t: 'seq', xs, ops };
  }
  function factor(signed) {
    skip();
    if (signed && src[i] === '-') {
      i++; const f = factor(false);
      if (f.t === 'val' && f.v.k !== 'pct') return val(negated(f.v));
      return { t: 'neg', a: f };
    }
    let base;
    if (src.startsWith('sqrt', i)) { i += 4; skip(); base = { t: 'root', a: open(factor(false)) }; }
    else if (src[i] === '(') { i++; const s = seq(); skip(); if (src[i] !== ')') fail(); i++; base = s.t === 'seq' ? { ...s, paren: true } : s.t === 'val' ? { ...s, paren: true } : s; }
    else base = number();
    skip();
    if (src[i] === '^') {
      i++; skip(); let e;
      if (src[i] === '-') { i++; const n = number(); e = val(negated(n.v)); } else e = factor(false);
      base = { t: 'pow', b: base, e };
    }
    return base;
  }
  function number() {
    let m;
    if ((m = take(/^(\d+) (\d+)\/(\d+)/))) return val(mixed(+m[1], +m[2], +m[3]));
    if ((m = take(/^(\d+)\/(\d+)(?![\d.])/))) return val(frac(+m[1], +m[2]));
    if ((m = take(/^(\d*\.\d+)/))) return pct(dec(m[1]));
    if ((m = take(/^\d+/))) { if (m[0].length > 9) fail(); return pct(int(+m[0])); }
    fail();
  }
  const pct = v => { if (src[i] === '%') { i++; return val({ k: 'pct', v }); } return val(v); };
  const e = seq(); skip();
  if (i !== src.length) fail();
  return e;
}
const val = v => ({ t: 'val', v });
const open = n => (n.paren ? { ...n, paren: false } : n);
const negated = v => (v.k === 'int' ? int(-v.n) : v.k === 'frac' ? frac(-v.n, v.d) : { ...v, neg: true });

export function render(n, first = true) {
  switch (n.t) {
    case 'val': { const s = show(n.v); return s.startsWith('-') && !first ? `(${s})` : s; }
    case 'neg': return `-${render(n.a, false)}`;
    case 'root': return `√(${render(n.a)})`;
    case 'pow': { const b = render(n.b), solid = n.b.t === 'val' && !/[-/ ]/.test(b); return `${solid ? b : `(${b.replace(/^\((.*)\)$/, '$1')})`}^${/[-/]/.test(render(n.e)) ? `(${render(n.e)})` : render(n.e)}`; }
    case 'seq': { const s = n.xs.map((x, k) => (k ? ` ${n.ops[k - 1]} ` : '') + render(x, k === 0)).join(''); return n.paren ? `(${s})` : s; }
  }
}

export function runCalc(tree, T) {
  const holder = { n: structuredClone(tree) };
  const single = tree.t === 'seq' && tree.ops.length === 1 && tree.xs.every(x => x.t === 'val');
  const draw = () => T.line(render(holder.n));
  const calmly = f => { if (single) return f(); T.quiet++; try { return f(); } finally { T.quiet--; } };
  draw();
  const plain = n => n.t === 'val';
  const square = n => plain(n) && n.v.k === 'int' && n.v.n >= 0 && Number.isInteger(Math.sqrt(n.v.n));

  function go(n) {
    if (n.t === 'val') { delete n.paren; return; }
    if (n.t === 'neg') {
      if (n.a.t === 'pow' && plain(n.a.b) && plain(n.a.e) && toQ(n.a.e.v).n % 2 === 0 && T.fork({ 'minus-gets-squared-too': 1 })) return put(n, calmly(() => power(n.a.b.v, n.a.e.v, T)));
      go(n.a); return put(n, negated(n.a.v));
    }
    if (n.t === 'root') {
      const a = n.a;
      if (a.t === 'seq' && a.ops.length === 1 && '+-'.includes(a.ops[0]) && a.xs.every(square) && T.fork({ 'root-splits-the-sum': 1 })) {
        const s = a.xs.map(x => int(Math.sqrt(x.v.n)));
        Object.assign(n, { t: 'seq', xs: s.map(val), ops: a.ops }); delete n.a; draw(); return go(n);
      }
      if (a.t !== 'val') go(a);
      return put(n, calmly(() => root(n.a.v, T)));
    }
    if (n.t === 'pow') {
      if (n.b.t === 'seq' && n.b.ops.length === 1 && '+-'.includes(n.b.ops[0]) && n.b.xs.every(plain) && plain(n.e) && show(n.e.v) === '2' && T.fork({ 'square-each-part': 1 })) {
        const xs = n.b.xs.map(x => ({ t: 'pow', b: x, e: val(int(2)) })), ops = n.b.ops;
        Object.assign(n, { t: 'seq', xs, ops }); delete n.b; delete n.e; draw(); return go(n);
      }
      go(n.b); go(n.e); return put(n, calmly(() => power(n.b.v, n.e.v, T)));
    }
    // a run of terms
    for (let k = 0; k < n.xs.length; k++) {
      const x = n.xs[k];
      if (x.t === 'seq' && x.paren) {
        const before = n.ops[k - 1], after = n.ops[k], low = x.ops.some(o => '+-'.includes(o));
        if (T.fork({ 'brackets-ignored': low && ('*÷'.includes(before || 'x') || '*÷'.includes(after || 'x') || before === '-') })) {
          n.xs.splice(k, 1, ...x.xs); n.ops.splice(k, 0, ...x.ops); draw(); k--; continue;
        }
        go(x);
      }
    }
    for (let k = 1; k < n.xs.length; k++) {
      const x = n.xs[k], p = n.xs[k - 1];
      if (x.t === 'pow' && n.ops[k - 1] === '*' && plain(p) && plain(x.b) && plain(x.e) && toQ(p.v).n !== toQ(p.v).d && T.fork({ 'times-before-power': 1 })) {
        const b = calmly(() => operate(p.v, '*', x.b.v, T)); n.xs.splice(k - 1, 2, { t: 'pow', b: val(b), e: x.e }); n.ops.splice(k - 1, 1); draw();
      }
    }
    n.xs.forEach(x => { if (!plain(x)) go(x); });
    if (n.xs.length === 1) return put(n, n.xs[0].v);
    while (n.ops.length) {
      const k = next(n.ops);
      const v = calmly(() => operate(n.xs[k].v, n.ops[k], n.xs[k + 1].v, T));
      n.xs.splice(k, 2, val(v)); n.ops.splice(k, 1);
      if (!n.ops.length) return put(n, n.xs[0].v);
      draw();
    }
  }
  function put(n, v) { for (const k in n) delete n[k]; n.t = 'val'; n.v = v; draw(); }
  function next(ops) {
    const mul = ops.findIndex(o => '*÷'.includes(o)), add = ops.findIndex(o => '+-'.includes(o));
    if (mul >= 0 && add >= 0) {
      const f = T.fork({ 'left-to-right-always': add === 0, 'plus-and-minus-first': 1 });
      if (f === 'left-to-right-always') return 0;
      if (f) return add;
    }
    if (mul >= 0) { if (ops[mul] === '÷' && ops[mul + 1] === '*' && T.fork({ 'times-always-before-divide': 1 })) return mul + 1; return mul; }
    if (ops[0] === '-' && ops[1] === '+' && T.fork({ 'plus-always-before-minus': 1 })) return 1;
    return 0;
  }
  go(holder.n);
  return holder.n.v;
}
