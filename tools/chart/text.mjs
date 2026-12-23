// Reads the public dataset and turns each wrong idea into a vector, so that similar ideas can live near each other.
import fs from 'fs';

export function csv(path) {
  const s = fs.readFileSync(path, 'utf8').replace(/^\uFEFF/, ''), rows = []; let row = [], cell = '', q = false;
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (q) { if (c === '"') { if (s[i + 1] === '"') { cell += '"'; i++; } else q = false; } else cell += c; }
    else if (c === '"') q = true; else if (c === ',') { row.push(cell); cell = ''; } else if (c === '\n') { row.push(cell.replace(/\r$/, '')); rows.push(row); row = []; cell = ''; } else cell += c;
  }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  const head = rows.shift(); return rows.filter(r => r.length === head.length).map(r => Object.fromEntries(head.map((h, i) => [h, r[i]])));
}

const stop = new Set('a an the of to in on for and or is are be with when that than it its as by from at into not does do has have will can their they this which if thinks believes student students'.split(' '));
const stem = w => w.replace(/(ing|ed|es|s)$/, '').replace(/(.)\1$/, '$1');
export const words = t => t.toLowerCase().replace(/[^a-z0-9%<>=+/.-]+/g, ' ').split(' ').map(w => w.replace(/^[.-]+|[.-]+$/g, '')).filter(w => w && !stop.has(w)).map(w => (w.length > 4 ? stem(w) : w));

export function tfidf(docs) {
  const df = new Map(), toks = docs.map(d => { const c = new Map(); for (const [t, k] of d) for (const w of words(t)) c.set(w, (c.get(w) || 0) + k); for (const w of c.keys()) df.set(w, (df.get(w) || 0) + 1); return c; });
  const id = new Map(); for (const [w, n] of df) if (n > 1 && n < docs.length * 0.4) id.set(w, id.size);
  const rows = toks.map(c => { const r = []; let l = 0; for (const [w, k] of c) if (id.has(w)) { const v = (1 + Math.log(k)) * Math.log(docs.length / df.get(w)); r.push([id.get(w), v]); l += v * v; } l = Math.sqrt(l) || 1; return r.map(([i, v]) => [i, v / l]); });
  return { rows, size: id.size };
}

// Randomised truncated SVD: rows of the sparse matrix in, dense unit vectors out.
export function squash({ rows, size }, dims, rand, rounds = 4) {
  const k = dims + 8, n = rows.length;
  const gauss = () => Math.sqrt(-2 * Math.log(rand() + 1e-12)) * Math.cos(2 * Math.PI * rand());
  let V = new Float64Array(size * k).map(gauss), U;
  const ortho = (M, m) => { for (let j = 0; j < k; j++) { for (let p = 0; p < j; p++) { let d = 0; for (let i = 0; i < m; i++) d += M[i * k + j] * M[i * k + p]; for (let i = 0; i < m; i++) M[i * k + j] -= d * M[i * k + p]; } let l = 0; for (let i = 0; i < m; i++) l += M[i * k + j] ** 2; l = Math.sqrt(l) || 1; for (let i = 0; i < m; i++) M[i * k + j] /= l; } };
  for (let r = 0; r < rounds; r++) {
    U = new Float64Array(n * k); rows.forEach((row, i) => { for (const [w, v] of row) for (let j = 0; j < k; j++) U[i * k + j] += v * V[w * k + j]; });
    if (r === rounds - 1) break; ortho(U, n);
    V = new Float64Array(size * k); rows.forEach((row, i) => { for (const [w, v] of row) for (let j = 0; j < k; j++) V[w * k + j] += v * U[i * k + j]; }); ortho(V, size);
  }
  return Array.from({ length: n }, (_, i) => { const v = U.subarray(i * k, i * k + dims), l = Math.hypot(...v) || 1; return Float32Array.from(v, x => x / l); });
}
export const dot = (a, b) => { let s = 0; for (let i = 0; i < a.length; i++) s += a[i] * b[i]; return s; };
export const mean = vs => { const m = new Float32Array(vs[0].length); for (const v of vs) for (let i = 0; i < m.length; i++) m[i] += v[i]; const l = Math.hypot(...m) || 1; return m.map(x => x / l); };
