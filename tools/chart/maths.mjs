// node tools/chart/maths.mjs <folder with the dataset csv files>
// Draws the maths sheet: 8,117 wrong ideas from the Eedi Misconceptions Graph (CC BY 4.0), laid out by meaning.
import fs from 'fs';
import path from 'path';
import { csv, tfidf, squash, dot, mean } from './text.mjs';
import { rng, pack, raise, rivers, save } from './land.mjs';
import { pins } from './pins.mjs';

const dir = process.argv[2], W = 1280, H = 800, rand = rng(20), out = path.resolve(import.meta.dirname, '../../data');
const rows = csv(path.join(dir, 'misconception-map.csv'));
const ideas = new Map();
for (const r of rows) {
  const w = +r.PercentageMisconceptionExistsInThisConstruct, k = r.MisconceptionId;
  const m = ideas.get(k) || { id: +k, name: r.MisconceptionName, at: [], n: 0 }; m.n++; m.at.push([w, r.SubjectName, r.TopicName, r.SubTopicName, r.ConstructName]); ideas.set(k, m);
}
const all = [...ideas.values()];
for (const m of all) { // an idea lives in the sub-topic that holds most of its weight
  const sum = {}; for (const a of m.at) sum[a[3]] = (sum[a[3]] || 0) + a[0];
  m.at.sort((a, b) => sum[b[3]] - sum[a[3]] || b[0] - a[0]); [, m.subject, m.topic, m.sub] = m.at[0];
}
const vec = squash(tfidf(all.map(m => [[m.name, 2], [m.sub, 1], [m.topic, 0.5], ...m.at.slice(0, 2).map(a => [a[4], 0.6])])), 64, rand);
all.forEach((m, i) => { m.v = vec[i]; });

const group = f => { const g = new Map(); for (const m of all) { const k = f(m); if (!g.has(k)) g.set(k, []); g.get(k).push(m); } return g; };
const topics = [...group(m => m.topic)].map(([name, list]) => ({ name, list, group: list[0].subject, r: 3.05 * Math.sqrt(list.length) + 5, v: mean(list.map(m => m.v)) }));
const home = { Number: [420, 330], Algebra: [935, 230], 'Geometry and Measure': [900, 575], 'Data and Statistics': [330, 655] };
topics.forEach(t => { [t.ax, t.ay] = home[t.group]; t.x = t.ax + (rand() - 0.5) * 300; t.y = t.ay + (rand() - 0.5) * 200; });
const links = []; topics.forEach((a, i) => topics.map((b, j) => [j, dot(a.v, b.v)]).filter(([j]) => j !== i).sort((p, q) => q[1] - p[1]).slice(0, 5).forEach(([j, s]) => links.push([i, j, Math.max(0, s) * (topics[j].group === a.group ? 1.4 : 0.7)])));
pack(topics, links, { cx: W / 2, cy: H / 2, gap: 6, rounds: 1400, pull: 0.0035 });
{ // fit to the sheet
  const x0 = Math.min(...topics.map(t => t.x - t.r)), x1 = Math.max(...topics.map(t => t.x + t.r)), y0 = Math.min(...topics.map(t => t.y - t.r)), y1 = Math.max(...topics.map(t => t.y + t.r));
  const s = Math.min((W - 130) / (x1 - x0), (H - 110) / (y1 - y0)), sx = Math.min((W - 130) / (x1 - x0), s * 1.18);
  for (const t of topics) { t.x = W / 2 + (t.x - (x0 + x1) / 2) * sx; t.y = H / 2 + (t.y - (y0 + y1) / 2) * s; t.r *= s; t.sx = sx / s; }
  console.log('fit', s.toFixed(2));
}
const subs = [];
for (const t of topics) {
  const g = new Map(); for (const m of t.list) g.set(m.sub, [...(g.get(m.sub) || []), m]);
  const kids = [...g].map(([name, list]) => ({ name, topic: t.name, list, r: 2.6 * Math.sqrt(list.length) + 1.5, v: mean(list.map(m => m.v)), x: t.x + (rand() - 0.5) * t.r, y: t.y + (rand() - 0.5) * t.r }));
  const l = []; kids.forEach((a, i) => kids.forEach((b, j) => i < j && l.push([i, j, Math.max(0, dot(a.v, b.v))])));
  pack(kids, l, { cx: t.x, cy: t.y, gap: 1, rounds: 300, pull: 0.05 });
  for (const s of kids) { const d = Math.hypot(s.x - t.x, s.y - t.y), lim = Math.max(0, t.r * 1.02 - s.r); if (d > lim) { s.x = t.x + (s.x - t.x) * lim / d; s.y = t.y + (s.y - t.y) * lim / d; } }
  subs.push(...kids); t.subs = kids;
}
// ideas inside a sub-topic: like pulls like, nobody stands on anybody
for (const s of subs) {
  const L = s.list, n = L.length; L.forEach((m, i) => { const a = i * 2.39996, r = s.r * 0.8 * Math.sqrt((i + 0.5) / n); m.x = s.x + r * Math.cos(a); m.y = s.y + r * Math.sin(a); });
  const kin = L.map((a, i) => L.map((b, j) => [j, dot(a.v, b.v)]).filter(([j]) => j !== i).sort((p, q) => q[1] - p[1]).slice(0, 4));
  for (let t = 0; t < 160; t++) {
    L.forEach((a, i) => { for (const [j, w] of kin[i]) { const b = L[j], k = 0.05 * Math.max(0, w); const dx = b.x - a.x, dy = b.y - a.y; a.x += dx * k; a.y += dy * k; b.x -= dx * k; b.y -= dy * k; } a.x += (s.x - a.x) * 0.012; a.y += (s.y - a.y) * 0.012; });
    const gap = 3.6; for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) { const a = L[i], b = L[j], dx = b.x - a.x || rand() - 0.5, dy = b.y - a.y || rand() - 0.5, d = Math.hypot(dx, dy); if (d < gap) { const f = (gap - d) / d / 2; a.x -= dx * f; a.y -= dy * f; b.x += dx * f; b.y += dy * f; } }
  }
}
for (const m of all) { m.x = Math.min(W - 40, Math.max(40, m.x)); m.y = Math.min(H - 40, Math.max(40, m.y)); }

// calculus has no school-age data: a small island of its own, off the coast of algebra
const isle = { name: 'Calculus', x: W - 118, y: 92, r: 34, subs: [], own: true };
let spot = 0; const own = [];
const placed = pins.map(p => {
  if (p.own) { const a = spot++ * 0.898, r = 9 + 17 * ((spot * 0.618) % 1); const q = { x: isle.x + r * Math.cos(a) * 1.3, y: isle.y + r * Math.sin(a) }; own.push(q); return { id: p.id, x: q.x, y: q.y }; }
  if (p.town) { const s = subs.find(s => s.name === p.town); if (!s) throw new Error('no such sub-topic: ' + p.town); const k = s.pinned = (s.pinned || 0) + 1, a = k * 2.4, r = s.r * 0.3 * Math.sqrt(k); return { id: p.id, x: s.x + r * Math.cos(a), y: s.y + r * Math.sin(a) }; }
  const m = all.find(m => m.id === p.eedi); if (!m) throw new Error('no such idea ' + p.id); return { id: p.id, x: m.x, y: m.y, eedi: m.id };
});
const h = raise([...all.map(m => ({ x: m.x, y: m.y, w: 1 })), ...own.map(p => ({ ...p, w: 5 }))], W, H, { seed: 11, near: 6, far: 19, land: 0.44, bend: 1.08 });
const R = rivers(h, W, H, { need: 520, min: 16 });
const { bytes, sea } = save(h, W, H);
fs.mkdirSync(out, { recursive: true }); fs.writeFileSync(path.join(out, 'maths.land'), bytes);
const f1 = x => +x.toFixed(1), subIndex = new Map(subs.map((s, i) => [s, i]));
fs.writeFileSync(path.join(out, 'maths.json'), JSON.stringify({
  sheet: 'maths', w: W, h: H, sea,
  continents: Object.keys(home).map(name => { const t = topics.filter(t => t.group === name), n = t.reduce((a, b) => a + b.list.length, 0); return { name, n, x: f1(t.reduce((a, b) => a + b.x * b.list.length, 0) / n), y: f1(t.reduce((a, b) => a + b.y * b.list.length, 0) / n) }; }),
  countries: [...topics.map(t => ({ name: t.name, of: t.group, n: t.list.length, x: f1(t.x), y: f1(t.y), r: f1(t.r) })), { name: 'Calculus', of: 'Algebra', n: own.length, x: isle.x, y: isle.y, r: isle.r }],
  towns: subs.map(s => ({ name: s.name, of: topics.findIndex(t => t.name === s.topic), n: s.list.length, x: f1(s.x), y: f1(s.y) })),
  points: subs.flatMap(s => s.list.map(m => [f1(m.x), f1(m.y), subIndex.get(s), m.n, m.name])),
  pins: placed.map(p => ({ id: p.id, x: f1(p.x), y: f1(p.y), ...(p.eedi ? { eedi: all.find(m => m.id === p.eedi).name } : {}) })),
  rivers: R,
}));
console.log('ideas', all.length, 'topics', topics.length, 'subs', subs.length, 'rivers', R.length, 'land kB', (bytes.length / 1024) | 0, 'json kB', (fs.statSync(path.join(out, 'maths.json')).size / 1024) | 0);
