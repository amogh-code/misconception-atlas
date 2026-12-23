// Small symbolic algebra: parse, evaluate, print. Two expressions count as the same
// when they agree at several awkward points, so any correct rearrangement is accepted.
import { gcd } from './num.js';

const FN = ['sin', 'cos', 'tan', 'ln', 'log', 'sqrt', 'exp'];
const SUP = { '⁰': 0, '¹': 1, '²': 2, '³': 3, '⁴': 4, '⁵': 5, '⁶': 6, '⁷': 7, '⁸': 8, '⁹': 9 };

export function tidy(s) {
  return String(s)
    .replace(/[−–—]/g, '-').replace(/[×·✕∗]/g, '*').replace(/÷/g, '÷').replace(/√/g, 'sqrt')
    .replace(/½/g, ' 1/2').replace(/⅓/g, ' 1/3').replace(/⅔/g, ' 2/3').replace(/¼/g, ' 1/4').replace(/¾/g, ' 3/4').replace(/⅕/g, ' 1/5').replace(/⅛/g, ' 1/8').replace(/⅜/g, ' 3/8').replace(/⅖/g, ' 2/5').replace(/⅗/g, ' 3/5').replace(/⅘/g, ' 4/5').replace(/⅙/g, ' 1/6').replace(/⅚/g, ' 5/6').replace(/⅝/g, ' 5/8').replace(/⅞/g, ' 7/8')
    .replace(/⁻?[⁰¹²³⁴⁵⁶⁷⁸⁹]+/g, m => '^' + (m[0] === '⁻' ? '(-' : '') + [...m].filter(c => c in SUP).map(c => SUP[c]).join('') + (m[0] === '⁻' ? ')' : ''))
    .replace(/\s+/g, ' ').trim();
}

export function parseSym(text) {
  const src = tidy(text).replace(/ /g, '');
  let i = 0;
  const fail = () => { throw new Error('cannot read'); };
  const peek = () => src[i];
  function expr() {
    let left = peek() === '-' ? (i++, { op: 'neg', a: term() }) : term();
    while (peek() === '+' || peek() === '-') { const o = src[i++]; left = { op: o, a: left, b: term() }; }
    return left;
  }
  function term() {
    let left = factor();
    for (;;) {
      const c = peek();
      if (c === '*') { i++; left = { op: '*', a: left, b: signed() }; }
      else if (c === '/' || c === '÷') { i++; left = { op: '/', a: left, b: signed() }; }
      else if (c && /[a-z0-9(]/i.test(c)) left = { op: '*', a: left, b: factor() };
      else return left;
    }
  }
  function signed() { if (peek() === '-') { i++; return { op: 'neg', a: factor() }; } return factor(); }
  function factor() {
    let base = atom();
    if (peek() === '^') { i++; let e; if (peek() === '-') { i++; e = { op: 'neg', a: atom() }; } else e = atom(); base = { op: '^', a: base, b: e }; }
    return base;
  }
  function atom() {
    const m = /^\d+(\.\d+)?|^\.\d+/.exec(src.slice(i));
    if (m) { i += m[0].length; return { num: Number(m[0]) }; }
    for (const f of FN) if (src.startsWith(f, i)) {
      i += f.length;
      let p = null; if (peek() === '^') { i++; p = atom(); }
      let a; if (peek() === '(') a = atom(); else { a = factor(); while (peek() && /[a-z(]/i.test(peek()) && f !== 'sqrt') a = { op: '*', a, b: factor() }; }
      const node = { fn: f, a }; return p ? { op: '^', a: node, b: p } : node;
    }
    if (peek() === '(') { i++; const e = expr(); if (peek() !== ')') fail(); i++; return e.op === '+' || e.op === '-' ? { ...e, paren: true } : e; }
    if (peek() && /[a-z]/i.test(peek())) return { v: src[i++] };
    fail();
  }
  if (!src) fail();
  const e = expr();
  if (i !== src.length) fail();
  return e;
}

export function evalSym(e, env) {
  if ('num' in e) return e.num;
  if ('v' in e) return e.v === 'e' && !('e' in env) ? Math.E : e.v in env ? env[e.v] : NaN;
  if (e.fn) {
    const x = evalSym(e.a, env);
    return { sin: Math.sin, cos: Math.cos, tan: Math.tan, ln: Math.log, log: Math.log10, sqrt: Math.sqrt, exp: Math.exp }[e.fn](x);
  }
  const a = evalSym(e.a, env);
  if (e.op === 'neg') return -a;
  const b = evalSym(e.b, env);
  switch (e.op) { case '+': return a + b; case '-': return a - b; case '*': return a * b; case '/': return a / b; case '^': return a ** b; }
}

export function varsOf(e, out = new Set()) {
  if ('v' in e) { if (e.v !== 'e') out.add(e.v); } else { if (e.a) varsOf(e.a, out); if (e.b) varsOf(e.b, out); }
  return out;
}

const POINTS = [1.37, 2.71, 0.59, 3.23, 1.83, 4.11];
export function sameSym(a, b) {
  if (typeof a === 'string') a = parseSym(a);
  if (typeof b === 'string') b = parseSym(b);
  const vs = [...new Set([...varsOf(a), ...varsOf(b)])];
  let ok = 0;
  for (let p = 0; p < 6; p++) {
    const env = {}; vs.forEach((v, k) => { env[v] = POINTS[(p + k * 2) % 6] + k * 0.31; });
    const x = evalSym(a, env), y = evalSym(b, env);
    if (!Number.isFinite(x) || !Number.isFinite(y)) continue;
    if (Math.abs(x - y) > 1e-7 * Math.max(1, Math.abs(x), Math.abs(y))) return false;
    ok++;
  }
  return ok > 1;
}

// ---- polynomials as lists of terms, in the order a student would write them ----
export const term = (c, m = {}) => ({ c, m });
export const key = m => Object.keys(m).filter(v => m[v]).sort().map(v => v + m[v]).join('');
const coef = c => {
  if (Number.isInteger(c)) return String(c);
  for (let d = 2; d < 200; d++) if (Math.abs(c * d - Math.round(c * d)) < 1e-9) { const n = Math.round(c * d), g = gcd(n, d); return `${n / g}/${d / g}`; }
  return String(+c.toFixed(4));
};
export function showTerm(t, lead = true) {
  const vs = Object.keys(t.m).filter(v => t.m[v]).sort((a, b) => (t.m[b] - t.m[a]) * 0 || (a < b ? -1 : 1));
  const body = vs.map(v => (t.m[v] === 1 ? v : `${v}^${t.m[v] < 0 || t.m[v] > 9 ? `(${t.m[v]})` : t.m[v]}`)).join('');
  const a = Math.abs(t.c), s = body ? (a === 1 ? body : (Number.isInteger(a) ? '' + a : `(${coef(a)})`) + body) : coef(a);
  return lead ? (t.c < 0 ? '-' : '') + s : (t.c < 0 ? ' - ' : ' + ') + s;
}
export const showPoly = p => { const q = p.filter(t => t.c !== 0); return q.length ? q.map((t, i) => showTerm(t, i === 0)).join('') : '0'; };

// Reads a plain sum of terms (no brackets) into a polynomial, or returns null.
export function polyOf(e) {
  const go = (x, sign) => {
    if ('num' in x) return [term(sign * x.num)];
    if ('v' in x) return [term(sign, { [x.v]: 1 })];
    if (x.op === 'neg') return go(x.a, -sign);
    if (x.op === '+' || x.op === '-') { const a = go(x.a, sign), b = go(x.b, x.op === '-' ? -sign : sign); return a && b && [...a, ...b]; }
    if (x.op === '*') { const a = go(x.a, sign), b = go(x.b, 1); if (!a || !b || a.length > 1 || b.length > 1) return null; if ('v' in x.b || x.b.op === '^' || 'num' in x.a) return [mulTerm(a[0], b[0])]; return [mulTerm(a[0], b[0])]; }
    if (x.op === '^' && 'v' in x.a && 'num' in x.b) return [term(sign, { [x.a.v]: x.b.num })];
    if (x.op === '/' && 'num' in x.b) { const a = go(x.a, sign); return a && a.length === 1 ? [term(a[0].c / x.b.num, a[0].m)] : null; }
    return null;
  };
  return go(e, 1);
}
export function mulTerm(a, b) { const m = { ...a.m }; for (const v in b.m) m[v] = (m[v] || 0) + b.m[v]; return term(a.c * b.c, m); }
export function collect(p) {
  const out = [], at = new Map();
  for (const t of p) { const k = key(t.m); if (at.has(k)) out[at.get(k)].c += t.c; else { at.set(k, out.length); out.push(term(t.c, { ...t.m })); } }
  return out.filter(t => t.c !== 0);
}
