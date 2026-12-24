// A class photo of the engine: 142 made-up pupils, each with one wrong idea. Ask them a sum and every
// slate is worked out by the real engine. Those whose idea gets in the way stand up.
import { calm } from './kit.js';
import { read } from '../engine/problem.js';
import { minds } from '../engine/diagnose.js';
import { show } from '../engine/num.js';
import { rules } from '../engine/rules.js';

const ids = Object.keys(rules), rnd = i => { const v = Math.sin(i * 12.9898 + 4.1) * 43758.5453; return v - Math.floor(v); };
// the seating plan is shuffled once, always the same way, so neighbours do not share a topic
const seats = ids.map((id, i) => [rnd(i), id]).sort((a, b) => a[0] - b[0]).map(x => x[1]);
const SKIN = ['#8a573a', '#a56f4a', '#c18d63', '#6d442d', '#b67f57'], HAIR = '#1f1a1c';
export const written = a => show(a).replace(/\^2/g, '²').replace(/\^3/g, '³').replace(/-/g, '−').replace(/ ([+−]) /g, '$1');

export class Crowd {
  constructor(canvas, { few = 0, still = false, onpoint } = {}) {
    this.canvas = canvas; this.c = canvas.getContext('2d'); this.few = few; this.still = still; this.onpoint = onpoint;
    this.list = (few ? seats.slice(0, few) : seats).map((id, i) => ({ id, i, say: '', odd: false, up: 0, goal: 0, v: 0, dim: 0, dimGoal: 0, flip: 1 }));
    new ResizeObserver(() => this.size()).observe(canvas.parentElement); this.size();
    if (!still) { canvas.addEventListener('pointermove', e => { if (e.pointerType === 'mouse') this.point(this.at(e)); }); canvas.addEventListener('pointerleave', () => this.point(null)); canvas.addEventListener('click', e => this.point(this.at(e), true));
      canvas.addEventListener('keydown', e => { const d = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -this.cols, ArrowDown: this.cols }[e.key]; if (!d) return; e.preventDefault(); const k = this.held ? this.held.i + d : 0; if (k >= 0 && k < this.list.length) this.point(this.list[k]); }); canvas.addEventListener('blur', () => this.point(null)); }
    document.fonts?.ready.then(() => this.wake());
  }
  size() {
    const box = this.canvas.parentElement, W = box.clientWidth; if (!W) return; const dpr = Math.min(2, devicePixelRatio || 1), n = this.list.length;
    this.cols = this.few ? 6 : W > 1000 ? 24 : W > 640 ? 18 : 12; this.cw = W / (this.cols + 0.5); this.ch = this.cw * (this.few ? 1.12 : W > 640 ? 1.14 : 1.2); this.rows = Math.ceil(n / this.cols); this.top = this.cw * (this.few ? 0.2 : 0.75);
    this.W = W; this.H = Math.round(this.top + this.rows * this.ch + this.cw * 0.42); this.dpr = dpr; this.canvas.style.height = `${this.H}px`; this.canvas.width = Math.round(W * dpr); this.canvas.height = Math.round(this.H * dpr); this.sprites = SKIN.flatMap((_, s) => [0, 1, 2, 3, 4, 5].map(h => this.sprite(s, h)));
    for (const p of this.list) { const row = Math.floor(p.i / this.cols), last = row === this.rows - 1 ? (this.cols - (n - row * this.cols)) / 2 : 0; p.x = (p.i % this.cols + last + 0.5 + (row % 2 && !last ? 0.5 : 0.25)) * this.cw; p.y = this.top + (row + 0.5) * this.ch; } this.spread(); this.wake();
  }
  sprite(s, h) {
    if (h === 3 && s % 2) h = 0; // fewer patkas than plaits
    const r = this.cw * 0.5 * this.dpr * 2, k = document.createElement('canvas'); k.width = k.height = Math.ceil(r * 2); const c = k.getContext('2d'); c.translate(r, r * 0.86); c.scale(r / 50, r / 50); c.lineCap = c.lineJoin = 'round';
    const ball = (x, y, a, b = a) => { c.beginPath(); c.ellipse(x, y, a, b, 0, 0, 7); c.fill(); };
    if (h === 1) { c.strokeStyle = HAIR; c.lineWidth = 7; for (const d of [-1, 1]) { c.beginPath(); c.moveTo(d * 18, -8); c.quadraticCurveTo(d * 29, 8, d * 25, 26); c.stroke(); c.fillStyle = '#c8102e'; ball(d * 25, 26, 5.5, 4); } } // plaits
    c.fillStyle = '#fbfaf3'; c.beginPath(); c.moveTo(-34, 56); c.quadraticCurveTo(-32, 24, -11, 21); c.lineTo(11, 21); c.quadraticCurveTo(32, 24, 34, 56); c.fill(); // shirt
    c.fillStyle = SKIN[s]; c.fillRect(-6.5, 12, 13, 13); c.fillStyle = '#2f5a55'; c.beginPath(); c.moveTo(-3.5, 25); c.lineTo(3.5, 25); c.lineTo(5.5, 44); c.lineTo(0, 50); c.lineTo(-5.5, 44); c.fill();
    if (h === 4) { c.fillStyle = HAIR; ball(0, -9, 24, 24); ball(-19, 2, 8); ball(19, 2, 8); } if (h === 2) { c.fillStyle = HAIR; ball(0, -30, 8.5); }
    c.fillStyle = SKIN[s]; ball(0, -3, 18.5, 20.5); ball(-18.5, -1, 3.6, 5); ball(18.5, -1, 3.6, 5);
    c.fillStyle = h === 3 ? '#1f5fa8' : HAIR; c.beginPath(); // hair, or a patka
    if (h === 0) { c.arc(0, -5, 20, Math.PI * 1.02, Math.PI * 1.98); c.quadraticCurveTo(10, -15, 2, -14); c.quadraticCurveTo(-10, -12, -20, -5); } else if (h === 3) { c.arc(0, -6, 20.5, Math.PI, 0); c.quadraticCurveTo(0, -19, -20.5, -6); c.fill(); ball(0, -28, 6, 5); c.beginPath(); } else if (h === 5) { c.arc(0, -5, 20.5, Math.PI * 0.98, Math.PI * 2.02); c.quadraticCurveTo(14, -8, 11, -14); c.quadraticCurveTo(0, -9, -11, -14); c.quadraticCurveTo(-15, -8, -20.5, -4); } else { c.arc(0, -5, 20.2, Math.PI, 0); c.quadraticCurveTo(15, -16, 0, -19); c.quadraticCurveTo(-15, -16, -20.2, -5); } c.fill();
    c.fillStyle = '#17110f'; ball(-7, -1, 2.1, 2.5); ball(7, -1, 2.1, 2.5); if ((s * 7 + h) % 5 === 1) { c.strokeStyle = '#17263a'; c.lineWidth = 1.8; for (const d of [-7, 7]) { c.beginPath(); c.arc(d, -1, 5.2, 0, 7); c.stroke(); } c.beginPath(); c.moveTo(-1.8, -1); c.lineTo(1.8, -1); c.stroke(); }
    c.strokeStyle = 'rgba(40,14,10,.75)'; c.lineWidth = 1.7; c.beginPath(); c.arc(0, 4, 5, 0.35, Math.PI - 0.35); c.stroke(); return k;
  }
  // returns what the class said, and how long the whole thing took on this machine
  ask(text, play = true) {
    const { problem } = read(text), t0 = performance.now(), alone = minds(problem, { pairs: false }).filter(m => !m.mind.only), all = minds(problem), ms = performance.now() - t0, by = {}; for (const m of alone.slice(1)) by[m.mind.ids[0]] = m;
    const right = written(alone[0].answer); this.said = []; for (const id in by) this.said.push({ id, answer: written(by[id].answer), raw: by[id].answer });
    for (const p of this.list) { p.odd = !!by[p.id]; p.say = p.odd ? written(by[p.id].answer) : right; p.goal = p.odd ? 1 : 0; p.dimGoal = 0; p.star = false; if (play && !calm.matches) { p.flip = -(p.x / this.W) * 0.55 - rnd(p.i) * 0.12; } else { p.flip = 1; p.up = p.goal; p.dim = 0; } }
    if (this.few) for (const id in by) if (!this.list.some(p => p.id === id)) { const p = this.list[(id.length * 5 + 3) % this.list.length]; p.id = id; p.odd = true; p.say = written(by[id].answer); p.goal = p.up = 1; }
    this.spread(); this.wake(); return { right, said: this.said, pairs: all.length - alone.length, ms };
  }
  // two raised slates side by side lean apart, so both can be read
  spread() { for (const p of this.list) p.push = 0; const up = this.list.filter(p => p.odd); for (const a of up) for (const b of up) if (a.x < b.x && Math.abs(a.y - b.y) < this.ch * 0.6) { const over = this.cw * 1.62 - (b.x - a.x); if (over > 0) { const room = Math.min(over / 2, this.W - this.cw * 0.95 - b.x); b.push = Math.max(0, room); a.push = -(over - Math.max(0, room)); } } }
  find(id) { for (const p of this.list) { p.star = p.id === id; p.goal = p.star ? 1.75 : p.odd ? 0.55 : 0; p.dimGoal = p.star ? 0 : 1; } this.wake(); const p = this.list.find(p => p.star); return p; }
  spot(p) { return [p.x + (p.push || 0) * Math.min(1, p.goal), p.y - this.cw * 0.42 * (1 + p.goal * 0.7), this.cw]; }
  at(e) { const r = this.canvas.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top; let best = null, d = this.cw * 0.62; for (const p of this.list) { const q = Math.hypot(p.x - x, p.y - y) / (1 + p.up * 0.5); if (q < d) { d = q; best = p; } } return best; }
  point(p) { if (p === this.held) return; this.held = p; this.canvas.style.cursor = p ? 'pointer' : ''; this.onpoint?.(p, p && this.spot(p)); this.wake(); }
  wake() { if (!this.id && this.W) { this.last = 0; this.id = requestAnimationFrame(t => this.step(t)); } }
  step(now) {
    this.id = 0; const dt = Math.min(0.034, this.last ? (now - this.last) / 1000 : 0.016); this.last = now; let busy = false;
    for (const p of this.list) { if (p.flip < 1) { p.flip = Math.min(1, p.flip + dt * 3.4); busy = true; if (p.flip < 0.5) continue; } if (Math.abs(p.goal - p.up) > 0.002 || Math.abs(p.v) > 0.01) { for (let i = 0; i < 2; i++) { p.v += ((p.goal - p.up) * 170 - p.v * 13) * dt / 2; p.up += p.v * dt / 2; } busy = true; } else p.up = p.goal; if (Math.abs(p.dimGoal - p.dim) > 0.01) { p.dim += (p.dimGoal - p.dim) * Math.min(1, dt * 9); busy = true; } else p.dim = p.dimGoal; }
    this.draw(); if (busy) this.id = requestAnimationFrame(t => this.step(t));
  }
  draw() { const { c, W, H, dpr } = this; c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, W, H); for (const p of this.list) if (p.up < 0.02) this.one(p); for (const p of [...this.list].filter(p => p.up >= 0.02).sort((a, b) => a.up - b.up)) this.one(p); if (this.held) this.one(this.held); }
  one(p) {
    const { c, cw } = this, big = 1 + Math.max(0, p.up) * 0.62 + (p === this.held ? 0.16 : 0), s = cw * big, x = Math.max(s * 0.62, Math.min(this.W - s * 0.62, p.x + (p.push || 0) * Math.min(1, Math.max(0, p.up)))), y = p.y - cw * 0.16 * p.up, sp = this.sprites[(p.i * 7 + Math.floor(rnd(p.i + 9) * 30)) % 30]; c.globalAlpha = 1 - p.dim * 0.62;
    if (p.up > 0.05) { c.fillStyle = 'rgba(20,35,35,.22)'; c.beginPath(); c.ellipse(x, y + s * 0.62, s * 0.5, s * 0.1, 0, 0, 7); c.fill(); }
    c.drawImage(sp, x - s * 0.5 * 1.04, y - s * 0.56, s * 1.04, s * 1.04);
    // the slate
    const w = s * (p.odd ? 0.86 : 0.7), h = s * 0.4, sy = y + s * 0.34, turn = p.flip >= 1 ? 1 : p.flip < 0 ? 1 : Math.abs(Math.cos(p.flip * Math.PI)); c.save(); c.translate(x, sy); c.rotate((rnd(p.i + 77) - 0.5) * 0.14); c.scale(1, Math.max(0.06, turn)); c.fillStyle = '#a9713d'; c.fillRect(-w / 2, -h / 2, w, h); const f = s * 0.035; c.fillStyle = p.odd && p.flip > 0.5 ? '#c8102e' : '#26343a'; c.fillRect(-w / 2 + f, -h / 2 + f, w - f * 2, h - f * 2);
    if (p.say && p.flip > 0.5) { const size = Math.min(h * 0.86, (w - f * 4) / Math.max(1.2, p.say.length * 0.47)); c.fillStyle = '#fffef8'; if (size * big > 5.2 || p.odd) { c.font = `400 ${size.toFixed(1)}px Kalam`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(p.say, 0, h * 0.06); } else { c.globalAlpha *= 0.8; c.fillRect(-w * 0.28, -h * 0.05, w * 0.56, h * 0.09); } } c.restore();
    c.globalAlpha = 1;
  }
}
