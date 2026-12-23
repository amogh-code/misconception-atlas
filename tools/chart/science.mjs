// node tools/chart/science.mjs : draws the science sheet from the hand-made list in data/science.mjs
import fs from 'fs';
import path from 'path';
import { rng, pack, raise, rivers, save } from './land.mjs';
import { regions, studies } from '../../data/science.mjs';
const W = 1280, H = 800, rand = rng(4), out = path.resolve(import.meta.dirname, '../../data'), f1 = x => +x.toFixed(1);
const places = [], countries = [];
regions.forEach((g, gi) => {
  const r = g.places.map((p, i) => ({ ...p, i, r: 15 + p.w * 2.6, x: g.at[0] + (rand() - 0.5) * 90, y: g.at[1] + (rand() - 0.5) * 70 }));
  pack(r, [], { cx: g.at[0], cy: g.at[1], gap: 5, rounds: 500, pull: 0.03, aspect: 1.5 });
  countries.push({ name: g.name, n: r.length, x: f1(r.reduce((a, p) => a + p.x, 0) / r.length), y: f1(r.reduce((a, p) => a + p.y, 0) / r.length), r: 90 });
  r.forEach(p => places.push({ ...p, of: gi }));
});
for (const p of places) { p.x = Math.min(W - 60, Math.max(60, p.x)); p.y = Math.min(H - 60, Math.max(60, p.y)); }
const dust = places.flatMap(p => Array.from({ length: 7 + p.w * 5 }, () => { const a = rand() * 6.283, d = p.r * 1.25 * Math.sqrt(rand()); return { x: Math.min(W - 9, Math.max(8, p.x + d * Math.cos(a))), y: Math.min(H - 9, Math.max(8, p.y + d * Math.sin(a))), w: 1 }; }));
const h = raise([...places.map(p => ({ x: p.x, y: p.y, w: 6 + p.w * 5 })), ...dust], W, H, { seed: 31, near: 9, far: 24, land: 0.37, bend: 1.5 });
const R = rivers(h, W, H, { need: 520, min: 16 }), { bytes, sea } = save(h, W, H);
fs.writeFileSync(path.join(out, 'science.land'), bytes);
fs.writeFileSync(path.join(out, 'science.json'), JSON.stringify({ sheet: 'science', w: W, h: H, sea, countries, studies, places: places.map(({ name, says, truth, toy, n, src, w, x, y, of }) => ({ name, says, truth, toy, n, src, w, x: f1(x), y: f1(y), of })), rivers: R }));
console.log(places.length, 'places', R.length, 'rivers', (bytes.length / 1024) | 0, 'kB');
