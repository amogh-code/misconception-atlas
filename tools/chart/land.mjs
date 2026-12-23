// Makes country out of points: ground rises where wrong ideas crowd together, then rain wears valleys into it.
import zlib from 'zlib';

export const rng = seed => () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

// Circles that attract their kin and never overlap. links: [i, j, strength]
export function pack(nodes, links, { cx, cy, gap, rounds = 900, pull = 0.004, aspect = 1 }) {
  for (let t = 0; t < rounds; t++) {
    const heat = 1 - t / rounds;
    for (const n of nodes) { n.x += ((n.ax ?? cx) - n.x) * pull * (n.ax ? 5 : 1); n.y += ((n.ay ?? cy) - n.y) * pull * aspect * (n.ax ? 5 : 1); }
    for (const [i, j, s] of links) { const a = nodes[i], b = nodes[j], dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1, want = a.r + b.r + gap, f = ((d - want) / d) * s * 0.03 * heat; if (d > want) { a.x += dx * f; a.y += dy * f; b.x -= dx * f; b.y -= dy * f; } }
    for (let k = 0; k < 3; k++) for (let i = 0; i < nodes.length; i++) for (let j = i + 1; j < nodes.length; j++) {
      const a = nodes[i], b = nodes[j], g = a.group !== undefined && a.group !== b.group ? gap * 4 : gap, dx = b.x - a.x || 0.01, dy = b.y - a.y || 0.01, d = Math.hypot(dx, dy), want = a.r + b.r + g;
      if (d < want) { const f = (want - d) / d / 2, wa = b.r / (a.r + b.r), wb = 1 - wa; a.x -= dx * f * 2 * wa; a.y -= dy * f * 2 * wa; b.x += dx * f * 2 * wb; b.y += dy * f * 2 * wb; }
    }
  }
}

const hash = (x, y, s) => { let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(s, 1274126177); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const noise = (x, y, s) => { const X = Math.floor(x), Y = Math.floor(y), u = x - X, v = y - Y, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v), h = (i, j) => hash(X + i, Y + j, s); return (h(0, 0) * (1 - a) + h(1, 0) * a) * (1 - b) + (h(0, 1) * (1 - a) + h(1, 1) * a) * b; };
export const fbm = (x, y, s, o = 5) => { let v = 0, a = 0.5, t = 0; for (let i = 0; i < o; i++) { v += a * noise(x, y, s + i); t += a; x = x * 2.03 + 17; y = y * 2.03 + 9; a *= 0.5; } return v / t; };

function blur(src, W, H, r) { // three box blurs, close to a Gaussian
  let a = src; for (let pass = 0; pass < 3; pass++) {
    const b = new Float32Array(W * H), c = new Float32Array(W * H), n = 2 * r + 1;
    for (let y = 0; y < H; y++) { let s = 0; for (let x = -r; x <= r; x++) s += a[y * W + Math.min(W - 1, Math.max(0, x))]; for (let x = 0; x < W; x++) { b[y * W + x] = s / n; s += a[y * W + Math.min(W - 1, x + r + 1)] - a[y * W + Math.max(0, x - r)]; } }
    for (let x = 0; x < W; x++) { let s = 0; for (let y = -r; y <= r; y++) s += b[Math.min(H - 1, Math.max(0, y)) * W + x]; for (let y = 0; y < H; y++) { c[y * W + x] = s / n; s += b[Math.min(H - 1, y + r + 1) * W + x] - b[Math.max(0, y - r) * W + x]; } }
    a = c;
  } return a;
}

export function raise(points, W, H, { seed = 5, near = 9, far = 26, land = 0.42, rain = 220000, gain = 1, bend = 1 }) {
  const rand = rng(seed), hits = new Float32Array(W * H);
  for (const p of points) hits[Math.round(p.y) * W + Math.round(p.x)] += p.w || 1;
  const a = blur(hits, W, H, near), b = blur(hits, W, H, far);
  let top = 0; for (const v of a) top = Math.max(top, v); let topB = 0; for (const v of b) topB = Math.max(topB, v);
  const h = new Float32Array(W * H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x, n = fbm(x / 60, y / 60, seed), m = fbm(x / 19, y / 19, seed + 40), ridge = 1 - Math.abs(2 * fbm(x / 46, y / 46, seed + 80) - 1);
    const d = 0.55 * Math.pow(a[i] / top, 0.62) + 0.6 * Math.pow(b[i] / topB, 0.8), edge = Math.min(x, y, W - 1 - x, H - 1 - y) / 26;
    const shore = Math.min(1, 0.5 + d * 6); // open sea stays calm, coasts get ragged
    h[i] = (d + ((n - 0.5) * 0.22 + (m - 0.5) * 0.08) * shore + ridge * ridge * 0.32 * Math.min(1, d * 1.6) * gain) * Math.min(1, Math.max(0, edge));
  }
  // sea level: the chosen share of the sheet stays dry
  const sorted = Float32Array.from(h).sort(), sea = sorted[Math.floor((1 - land) * sorted.length)];
  for (let i = 0; i < h.length; i++) h[i] -= sea;
  for (const p of points) for (let dy = -5; dy <= 5; dy++) for (let dx = -5; dx <= 5; dx++) { const x = Math.round(p.x) + dx, y = Math.round(p.y) + dy; if (x < 0 || y < 0 || x >= W || y >= H) continue; const k = Math.max(0, 1 - Math.hypot(dx, dy) / 5.5), i = y * W + x; h[i] = Math.max(h[i], 0.03 * k - 0.012 * (1 - k)); }
  erode(h, W, H, rain, rand);
  if (bend !== 1) { let hi = 0; for (const v of h) hi = Math.max(hi, v); for (let i = 0; i < h.length; i++) if (h[i] > 0) h[i] = Math.max(0.004, hi * (h[i] / hi) ** bend); }
  return h;
}

// Droplets run downhill, pick up soil where they are fast and drop it where they are slow.
function erode(h, W, H, drops, rand) {
  const at = (x, y) => { const X = x | 0, Y = y | 0, u = x - X, v = y - Y, i = Y * W + X, a = h[i], b = h[i + 1], c = h[i + W], d = h[i + W + 1]; return { i, u, v, gx: (b - a) * (1 - v) + (d - c) * v, gy: (c - a) * (1 - u) + (d - b) * u, z: a * (1 - u) * (1 - v) + b * u * (1 - v) + c * (1 - u) * v + d * u * v }; };
  const add = (p, m) => { h[p.i] += m * (1 - p.u) * (1 - p.v); h[p.i + 1] += m * p.u * (1 - p.v); h[p.i + W] += m * (1 - p.u) * p.v; h[p.i + W + 1] += m * p.u * p.v; };
  for (let k = 0; k < drops; k++) {
    let x = 2 + rand() * (W - 5), y = 2 + rand() * (H - 5), dx = 0, dy = 0, speed = 0.6, water = 1, mud = 0;
    if (h[(y | 0) * W + (x | 0)] < 0.02) continue;
    for (let s = 0; s < 46; s++) {
      const p = at(x, y); dx = dx * 0.12 - p.gx * 0.88; dy = dy * 0.12 - p.gy * 0.88; const l = Math.hypot(dx, dy); if (l < 1e-7) break; dx /= l; dy /= l; x += dx; y += dy;
      if (x < 2 || y < 2 || x > W - 4 || y > H - 4) break;
      const q = at(x, y), dz = q.z - p.z, cap = Math.max(-dz, 0.0006) * speed * water * 5;
      if (dz > 0 || mud > cap) { const drop = dz > 0 ? Math.min(dz, mud) : (mud - cap) * 0.25; mud -= drop; add(p, drop); } else { const take = Math.min((cap - mud) * 0.22, -dz * 0.8); mud += take; add(p, -take); }
      speed = Math.sqrt(Math.max(0, speed * speed - dz * 4)); water *= 0.985; if (q.z < -0.01) break;
    }
  }
}

// Where the water goes: fill the pits, send each cell downhill, keep the big streams as lines.
export function rivers(h, W, H, { need = 420, min = 14 }) {
  const N = W * H, f = Float32Array.from(h), to = new Int32Array(N).fill(-1), done = new Uint8Array(N), heap = [];
  const push = i => { heap.push(i); let c = heap.length - 1; while (c && f[heap[(c - 1) >> 1]] > f[heap[c]]) { const p = (c - 1) >> 1; [heap[p], heap[c]] = [heap[c], heap[p]]; c = p; } };
  const pop = () => { const r = heap[0], l = heap.pop(); if (heap.length) { heap[0] = l; let c = 0; for (;;) { let m = c; const a = 2 * c + 1, b = a + 1; if (a < heap.length && f[heap[a]] < f[heap[m]]) m = a; if (b < heap.length && f[heap[b]] < f[heap[m]]) m = b; if (m === c) break; [heap[m], heap[c]] = [heap[c], heap[m]]; c = m; } } return r; };
  for (let i = 0; i < N; i++) if (h[i] <= 0) { done[i] = 1; const x = i % W; if ((x && h[i - 1] > 0) || (x < W - 1 && h[i + 1] > 0) || (i >= W && h[i - W] > 0) || (i < N - W && h[i + W] > 0)) push(i); }
  const order = []; const D = [[-1, -1], [0, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [0, 1], [1, 1]];
  while (heap.length) { const i = pop(), x = i % W, y = (i / W) | 0; order.push(i); for (const [dx, dy] of D) { const X = x + dx, Y = y + dy; if (X < 0 || Y < 0 || X >= W || Y >= H) continue; const j = Y * W + X; if (done[j]) continue; done[j] = 1; f[j] = Math.max(f[j], f[i] + 1e-6); to[j] = i; push(j); } }
  const flow = new Float32Array(N).fill(1); for (let k = order.length - 1; k >= 0; k--) { const i = order[k]; if (to[i] >= 0) flow[to[i]] += flow[i]; }
  const fed = new Uint8Array(N); for (const i of order) if (to[i] >= 0 && flow[i] >= need) fed[to[i]] = 1;
  const used = new Uint8Array(N), out = [], heads = order.filter(i => h[i] > 0 && flow[i] >= need && !fed[i]).sort((a, b) => f[b] - f[a]);
  for (const s of heads) { const line = []; let i = s; while (i >= 0) { line.push([i % W, (i / W) | 0, flow[i]]); if (used[i] || h[i] <= 0) break; used[i] = 1; i = to[i]; } if (line.length < min) continue;
    let pts = line; for (let r = 0; r < 4; r++) pts = pts.map((p, k) => (k && k < pts.length - 1 ? [(pts[k - 1][0] + 2 * p[0] + pts[k + 1][0]) / 4, (pts[k - 1][1] + 2 * p[1] + pts[k + 1][1]) / 4, p[2]] : p));
    out.push(pts.filter((p, k) => k % 3 === 0 || k === pts.length - 1).map(p => [+p[0].toFixed(1), +p[1].toFixed(1), +Math.min(3, Math.sqrt(p[2] / need) * 0.9).toFixed(1)]).flat()); }
  return out;
}

// 12-bit heights, stored as differences along each row and gzipped.
export function save(h, W, H) {
  let hi = 0, lo = 0; for (const v of h) { hi = Math.max(hi, v); lo = Math.min(lo, v); } lo = Math.max(lo, -0.25 * hi);
  const q = new Uint16Array(W * H); for (let i = 0; i < q.length; i++) q[i] = Math.round((Math.max(lo, h[i]) - lo) / (hi - lo) * 4095);
  const a = new Uint8Array(W * H), b = new Uint8Array(W * H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = y * W + x, L = x ? q[i - 1] : 0, U = y ? q[i - W] : 0, UL = x && y ? q[i - W - 1] : 0, guess = y && x ? L + U - UL : x ? L : U, d = (q[i] - guess + 65536) & 65535, z = d > 32767 ? (65536 - d) * 2 - 1 : d * 2; a[i] = z & 255; b[i] = z >> 8; }
  return { bytes: zlib.gzipSync(Buffer.concat([a, b]), { level: 9 }), lo, hi, sea: Math.round((0 - lo) / (hi - lo) * 4095) };
}
