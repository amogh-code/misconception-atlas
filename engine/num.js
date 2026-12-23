// Numbers as they are written, not just what they are worth.
// Misconceptions live in the notation: 0.30 and 0.3 are equal, but a student may not treat them so.

export const gcd = (a, b) => { a = Math.abs(a); b = Math.abs(b); while (b) [a, b] = [b, a % b]; return a || 1; };
export const lcm = (a, b) => Math.abs(a * b) / gcd(a, b);

// Exact fractions, always reduced, sign on top.
export function Q(n, d = 1) {
  if (d === 0) return { n: NaN, d: 1 };
  const g = gcd(n, d), s = d < 0 ? -1 : 1;
  return { n: (s * n) / g, d: (s * d) / g };
}
export const qAdd = (a, b) => Q(a.n * b.d + b.n * a.d, a.d * b.d);
export const qSub = (a, b) => Q(a.n * b.d - b.n * a.d, a.d * b.d);
export const qMul = (a, b) => Q(a.n * b.n, a.d * b.d);
export const qDiv = (a, b) => (b.n === 0 ? { n: NaN, d: 1 } : Q(a.n * b.d, a.d * b.n));
export const qNum = q => q.n / q.d;
export const qEq = (a, b) => a.n === b.n && a.d === b.d;

// ---- written values ----
export const int = n => ({ k: 'int', n });
export const frac = (n, d) => (d < 0 ? { k: 'frac', n: -n, d: -d } : { k: 'frac', n, d });
export const mixed = (w, n, d, neg = false) => ({ k: 'mixed', w, n, d, neg });
export const dec = s => {
  s = String(s); const neg = s.startsWith('-'); if (neg) s = s.slice(1);
  let [i, f = ''] = s.split('.'); i = i.replace(/^0+(?=\d)/, '') || '0';
  return { k: 'dec', neg, i, f };
};
export const rem = (q, r) => ({ k: 'rem', q, r });

export function toQ(v) {
  switch (v.k) {
    case 'int': return Q(v.n);
    case 'frac': return Q(v.n, v.d);
    case 'mixed': { const q = Q(v.w * v.d + v.n, v.d); return v.neg ? Q(-q.n, q.d) : q; }
    case 'dec': { const p = 10 ** v.f.length; return Q((v.neg ? -1 : 1) * Number(v.i + v.f), p); }
    case 'pct': { const q = toQ(v.v); return Q(q.n, q.d * 100); }
    default: return { n: NaN, d: 1 };
  }
}

// A rational as a decimal, if it ends; otherwise null.
export function decimalOf(q, places = 8) {
  let d = q.d, p = 0;
  while (d % 10 === 0) d /= 10;
  while (d % 2 === 0) d /= 2;
  while (d % 5 === 0) d /= 5;
  if (d !== 1) return null;
  while ((q.n * 10 ** p) % q.d !== 0) if (++p > places) return null;
  const n = Math.round(Math.abs(q.n * 10 ** p / q.d)), s = String(n).padStart(p + 1, '0');
  const out = p ? `${s.slice(0, -p)}.${s.slice(-p)}` : s;
  return (q.n < 0 ? '-' : '') + out;
}

// Turns an exact answer back into the kind of number the question used.
export function likeQ(q, kind) {
  if (Number.isNaN(q.n)) return { k: 'text', s: 'undefined' };
  if (q.d === 1) return int(q.n);
  if (kind === 'dec' || kind === 'int') { const s = decimalOf(q); if (s !== null) return dec(s); }
  return frac(q.n, q.d);
}

export function show(v) {
  switch (v.k) {
    case 'int': return String(v.n);
    case 'dec': return `${v.neg ? '-' : ''}${v.i}${v.f ? '.' + v.f : ''}`;
    case 'frac': return `${v.n}/${v.d}`;
    case 'mixed': return `${v.neg ? '-' : ''}${v.w} ${v.n}/${v.d}`;
    case 'rem': return `${v.q} r ${v.r}`;
    case 'pct': return `${show(v.v)}%`;
    case 'set': return v.items.length ? v.items.map(show).join(' or ') : 'nothing';
    case 'text': return v.s;
    case 'sym': return v.s;
    default: return '?';
  }
}
export const isNum = v => ['int', 'dec', 'frac', 'mixed', 'pct'].includes(v.k);
export const numeric = v => (isNum(v) ? qNum(toQ(v)) : NaN);
