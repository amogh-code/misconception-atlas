// The wall map: one roller, two sheets, a pull-cord, and a camera that flies.
import { rules } from '../engine/rules.js';
import { $, el, spring, calm, ease } from './kit.js';
import { loadLand, painter, sketch } from './land.js';

const INK = '#17263a', RED = '#c8102e';
export class WallMap extends EventTarget {
  constructor(root) {
    super(); this.root = root; this.sheets = {}; this.now = 'maths'; this.flags = new Map(); this.route = null; this.here = null; this.drop = 0; this.open = false; this.grain = 1; this.cursor = null;
    this.roll = $('.roll', root); this.inner = $('.inner', root); this.gl = $('.ground', root); this.top = $('.names', root); this.c = this.top.getContext('2d');
    try { this.paint = painter(this.gl); } catch { this.redraw(); }
    this.gl.addEventListener('webglcontextlost', e => { e.preventDefault(); this.redraw(); });
    this.cam = { x: 640, y: 400, z: 1 }; this.size(); new ResizeObserver(() => this.size()).observe(this.inner);
    this.hands(); document.fonts?.ready.then(() => this.ask());
  }
  // resolves to the sheet, or throws; a failed load can be asked for again
  async load(name) {
    if (this.sheets[name]) return this.sheets[name];
    const job = (async () => { const res = await fetch(`data/${name}.json`); if (!res.ok) throw new Error('map sheet missing'); const d = await res.json(); const land = [await loadLand(`data/${name}.land`, d.w, d.h), d.w, d.h, d.sea]; (this.lands ||= {})[name] = land; this.paint.add(name, ...land); d.at = {}; for (const p of d.pins || d.places) d.at[p.id || p.name] = p; for (const id of this.saved?.[name] || []) if (d.at[id]) this.flags.set(`${name}/${id}`, 1); this[name] = d; return d; })();
    this.sheets[name] = job; try { await job; } catch (e) { delete this.sheets[name]; throw e; } this.ask(); return job;
  }
  // the graphics card gave up: carry on with an ordinary canvas
  redraw() { const old = this.gl; this.gl = old.cloneNode(); old.replaceWith(this.gl); this.paint = sketch(this.gl); for (const n of Object.keys(this.lands ||= {})) this.paint.add(n, ...this.lands[n]); if (this.W) this.ask(); }
  size() {
    const r = this.inner.getBoundingClientRect(), dpr = Math.min(2, devicePixelRatio || 1); this.W = this.inner.clientWidth || r.width; this.H = this.inner.clientHeight || r.height; this.dpr = dpr;
    for (const c of [this.gl, this.top]) { c.width = Math.round(this.W * dpr); c.height = Math.round(this.H * dpr); }
    this.fit = Math.max(this.W / 1280, this.H / 800); this.least = Math.min(this.W / 1280, this.H / 800); this.home(); 
  }
  home() { this.cam = this.homeCam(); this.ask(); }
  homeCam() { const z = this.open ? (this.H > this.W ? this.fit : this.least) : this.fit * (this.W < 560 ? 0.86 : 1); return this.keep({ x: 640, y: 400, z }); }
  keep(c) { const lo = this.open ? this.least : this.fit * (this.W < 560 ? 0.86 : 1), z = Math.max(Math.min(lo, this.homeZ || lo), Math.min(26, c.z)), hx = this.W / 2 / z, hy = this.H / 2 / z, pad = 10; const cl = (v, h, s) => (h * 2 >= s + 2 * pad ? s / 2 : Math.max(h - pad, Math.min(s - h + pad, v))); return { x: cl(c.x, hx, 1280), y: cl(c.y, hy, 800), z }; }
  px(p) { return [(p.x - this.cam.x) * this.cam.z + this.W / 2, (p.y - this.cam.y) * this.cam.z + this.H / 2]; }
  where(p) { const [x, y] = this.px(p), r = this.inner.getBoundingClientRect(); return [r.left + x * (r.width / this.W), r.top + y * (r.height / this.H)]; }
  ask() { if (!this.pending) this.pending = requestAnimationFrame(now => { this.pending = 0; this.pace(now); this.draw(); }); }
  // Keep every device smooth: if frames run late while the map moves, the ground is painted coarser, then sharp again at rest.
  pace(now) {
    const gap = now - (this.lastFrame || 0); this.lastFrame = now; if (gap < 90) { this.late = 0.8 * (this.late || 16) + 0.2 * gap; if (this.late > 21 && this.grain > 0.35) { this.grain *= 0.8; this.late = 16; this.cap = this.eased ? this.grain : 1; this.easy = 0; } else if (this.late < 17.6 && this.grain < (this.cap ?? 1) && ++this.easy > 90) { this.grain = Math.min(1, this.grain * 1.25); this.easy = 0; this.eased = true; } } else this.late = 16;
    clearTimeout(this.rest); if (this.grain < 1) this.rest = setTimeout(() => { const g = this.grain; this.grain = 1; this.lastFrame = 0; this.draw(); this.grain = g; }, 170);
  }
  fly(to, ms = 1100) {
    cancelAnimationFrame(this.flight); const a = { ...this.cam }, b = this.keep(to); if (calm.matches) { this.cam = b; this.ask(); return Promise.resolve(); }
    const d = Math.hypot(b.x - a.x, b.y - a.y), dip = Math.min(a.z, b.z) * Math.max(0.55, 1 - d * a.z / 2600);
    return new Promise(done => { const t0 = performance.now(), step = now => { const t = Math.min(1, (now - t0) / ms), k = ease(t), z = Math.exp(Math.log(a.z) * (1 - k) + Math.log(b.z) * k), sag = 1 - (1 - dip / Math.min(a.z, b.z)) * Math.sin(Math.PI * t) * (d > 40 ? 1 : 0); const w = a.z === b.z ? k : (z - a.z) / (b.z - a.z), mix = Math.abs(b.z / a.z - 1) < 0.05 ? k : (w * b.z) / z; const lo = this.homeZ; this.homeZ = 0.1; this.cam = this.keep({ x: a.x + (b.x - a.x) * mix, y: a.y + (b.y - a.y) * mix, z: z * sag }); this.homeZ = lo; this.ask(); if (t < 1) this.flight = requestAnimationFrame(step); else done(); }; this.flight = requestAnimationFrame(step); });
  }
  goto(id, z) { const p = this[this.now]?.at[id]; if (!p) return Promise.resolve(); this.here = id; if (!this.flags.has(`${this.now}/${id}`)) this.flags.set(`${this.now}/${id}`, 0); const wide = this.W > 560; return this.fly({ x: p.x, y: p.y, z: z || (wide ? 3.1 : 2.5) * Math.max(1, this.fit) }); }
  plant(id) { const k = `${this.now}/${id}`; this.here = id; this.flags.set(k, 0); this.dispatchEvent(new CustomEvent('plant', { detail: { sheet: this.now, id } })); spring({ from: 0, to: 1, stiffness: 260, damping: 13, onUpdate: v => { this.flags.set(k, v); this.ask(); } }); this.sway(1); }
  sway(f = 1) { this.swing?.stop(); this.roll.style.setProperty('--tilt', 0); let v0 = 1; this.swing = spring({ from: 0, to: 1, stiffness: 90, damping: 5, onUpdate: v => { v0 = 1 - v; this.roll.style.setProperty('--tilt', (v0 * -3.4 * f * (v0 < 0 ? 1 : v)).toFixed(3)); }, onDone: () => this.roll.style.setProperty('--tilt', 0) }); }
  // roll up, change the sheet, let it down again
  async pull(name, z) {
    if (name === this.now && this.drop === 1) return; await this.load(name);
    if (this.drop > 0) await new Promise(done => spring({ from: this.drop, to: 0.02, stiffness: 70, damping: 15, onUpdate: v => this.unroll(v), onDone: done }));
    this.now = name; this.route = null; this.here = null; this.root.dataset.sheet = name; this.cam = this.homeCam(); this.draw(); this.dispatchEvent(new CustomEvent('sheet', { detail: name }));
    await new Promise(done => spring({ from: 0.02, to: 1, stiffness: 60, damping: 11, onUpdate: v => this.unroll(v), onDone: done }));
  }
  unroll(v) { this.drop = v; this.roll.style.setProperty('--drop', Math.max(0.02, v).toFixed(4)); }

  draw() {
    const d = this[this.now], { c, W, H, dpr } = this; if (!d) return; const { x, y, z } = this.cam;
    const g = this.grain, gw = Math.round(W * dpr * g), gh = Math.round(H * dpr * g); if (this.gl.width !== gw || this.gl.height !== gh) { this.gl.width = gw; this.gl.height = gh; }
    this.paint.draw(this.now, x, y, z, dpr * g);
    c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, W, H); const X = v => (v - x) * z + W / 2, Y = v => (v - y) * z + H / 2, on = (a, b, m = 60) => a > -m && b > -m && a < W + m && b < H + m;
    // rivers
    c.strokeStyle = 'rgba(52,112,150,.75)'; c.lineCap = c.lineJoin = 'round'; for (const r of d.rivers) { if (!on(X(r[0]), Y(r[1]), 400)) continue; for (let k = 3; k < r.length; k += 3) { c.lineWidth = r[k + 2] * 0.42 * Math.min(2.4, Math.sqrt(z)); c.beginPath(); c.moveTo(X(r[k - 3]), Y(r[k - 2])); c.lineTo(X(r[k]), Y(r[k + 1])); c.stroke(); } }
    this.boxes = []; const tb = this.tagBox(X, Y); if (tb) this.boxes.push([tb.x - tb.w / 2, tb.y - 58, tb.x + tb.w / 2, tb.y + 14]); const fits = (a, b, w, h) => { const q = [a - w / 2, b - h / 2, a + w / 2, b + h / 2]; if (this.boxes.some(o => o[0] < q[2] && o[2] > q[0] && o[1] < q[3] && o[3] > q[1])) return false; this.boxes.push(q); return true; };
    if (this.now === 'maths') this.drawMaths(d, X, Y, on, fits); else this.drawScience(d, X, Y, on, fits);
    this.frame(X, Y);
    if (this.cursor && document.activeElement === this.top) { const a = X(this.cursor.x), b = Y(this.cursor.y); c.lineWidth = 6; c.strokeStyle = '#fffdf2'; c.beginPath(); c.arc(a, b, 14, 0, 7); c.stroke(); c.lineWidth = 3; c.strokeStyle = INK; c.stroke(); }
  }
  halo(t, a, b, fill = INK, glow = 'rgba(255,252,238,.86)', w = 3.2) { const { c } = this; c.lineJoin = 'round'; c.strokeStyle = glow; c.lineWidth = w; c.strokeText(t, a, b); c.fillStyle = fill; c.fillText(t, a, b); }
  spaced(t, a, b, px, gap) { const { c } = this; if ('letterSpacing' in c) c.letterSpacing = `${gap}px`; this.halo(t, a, b); if ('letterSpacing' in c) c.letterSpacing = '0px'; }
  drawMaths(d, X, Y, on, fits) {
    const { c } = this, z = this.cam.z, k = Math.min(1.25, 0.72 + this.W / 2600);
    c.textAlign = 'center'; c.textBaseline = 'middle';
    // where we are comes first, so nothing sits on it
    const pin = this.here && d.at[this.here]; if (pin) { const a = X(pin.x), b = Y(pin.y); this.boxes.push([a - 16, b - 60, a + 60, b + 12]); }
    if (this.route) this.drawRoute(d, X, Y);
    if (z > 2.1) { // every dot is one published wrong idea
      const r = Math.min(3.4, 0.55 * z ** 0.75); c.fillStyle = 'rgba(70,28,20,.62)'; c.beginPath(); for (const p of d.points) { const a = X(p[0]), b = Y(p[1]); if (!on(a, b, 4)) continue; c.moveTo(a + r, b); c.arc(a, b, r, 0, 7); } c.fill();
      if (z > 11) { c.font = `400 ${12.5 * k}px Hind`; for (const p of d.points) { const a = X(p[0]), b = Y(p[1]); if (!on(a, b, 0)) continue; const t = p[4].length > 46 ? p[4].slice(0, 44) + '…' : p[4], w = c.measureText(t).width; if (fits(a, b + 12, w + 10, 17)) this.halo(t, a, b + 12, '#40201a'); } }
    }
    if (z < 3.2) { const px = Math.max(11.5, Math.min(20, 13.4 * z * k)); for (const t of [...d.countries].sort((a, b) => b.n - a.n)) { const a = X(t.x), b = Y(t.y); if (!on(a, b)) continue; c.font = `700 ${px * (t.n > 300 ? 1.16 : t.n < 90 ? 0.86 : 1)}px Khand`; const ls = wrap(t.name.toUpperCase(), z < 1.6 ? 14 : 20), w = Math.max(...ls.map(l => c.measureText(l).width)) + ls[0].length * 0.6, lh = px * 0.92; if (!fits(a, b, w + 2, lh * ls.length)) continue; ls.forEach((l, i) => this.spaced(l, a, b + (i - (ls.length - 1) / 2) * lh, px, 0.6)); } }
    if (z > 1.75) { c.font = `600 ${Math.min(17, 9.4 + z * 1.15)}px Hind`; for (const t of [...d.towns].sort((a, b) => b.n - a.n)) { const a = X(t.x), b = Y(t.y); if (!on(a, b)) continue; const s = t.name.length > 34 ? t.name.slice(0, 32) + '…' : t.name, w = c.measureText(s).width; if (fits(a, b, w + 12, 19)) this.halo(s, a, b, '#2b2320'); } }
    c.font = `italic 500 ${Math.max(13, Math.min(26, 19 * z))}px Alegreya`; c.fillStyle = 'rgba(24,74,102,.8)'; for (const [t, x, y] of [['Sea of Right Answers', 560, 60], ['Bay of Slips', 655, 445], ['Gulf of I Forgot', 1210, 330], ['Sea of Guesses', 560, 745], ['The Quiet Water', 75, 700]]) { const b = Y(y), w = c.measureText(t).width, at = X(x), a = z < this.fit + 0.02 ? Math.max(w / 2 + 12, Math.min(this.W - w / 2 - 12, at)) : at; if (on(at, b, 90) && fits(a, b, w, 20)) c.fillText(t, a, b); }
    if (z > 1.9) for (const p of d.pins) if (!this.flags.has(`maths/${p.id}`)) { const a = X(p.x), b = Y(p.y); if (on(a, b)) this.stud(a, b); }
    for (const [key, v] of this.flags) if (key.startsWith('maths/')) { const p = d.at[key.slice(6)]; if (p) this.flag(X(p.x), Y(p.y), v, key.slice(6) === this.here); } this.tag(X, Y);
  }
  drawScience(d, X, Y, on, fits) {
    const { c } = this, z = this.cam.z, k = Math.min(1.2, 0.75 + this.W / 2800); c.textAlign = 'center'; c.textBaseline = 'middle';
    if (this.here && d.at[this.here]) { const p = d.at[this.here], a = X(p.x), b = Y(p.y); this.boxes.push([a - 14, b - 56, a + 56, b + 8]); }
    const names = () => { const px = Math.max(12, Math.min(22, 19 * z * k)); c.font = `700 ${px}px Khand`; for (const t of d.countries) { const a = X(t.x), b = Y(t.y - (z < 1.5 ? 0 : 74)); if (on(a, b) && fits(a, b, c.measureText(t.name.toUpperCase()).width + 12, px)) this.spaced(t.name.toUpperCase(), a, b, px, 1.4); } };
    c.font = `600 ${Math.max(11, Math.min(16, 10.6 * z * k + 1.5))}px Hind`; for (const p of [...d.places].sort((a, b) => b.w - a.w)) { const a = X(p.x), b = Y(p.y); if (!on(a, b)) continue; if (!this.flags.has(`science/${p.name}`)) this.stud(a, b, p.toy); if (z < 1.35) continue; const w = c.measureText(p.name).width; if (fits(a, b + 14, w + 4, 15)) this.halo(p.name, a, b + 14, '#2b2320'); }
    names();
    c.font = `italic 500 ${Math.max(13, Math.min(26, 20 * z))}px Alegreya`; c.fillStyle = 'rgba(24,74,102,.8)'; for (const [t, x, y] of [['Sea of Common Sense', 640, 400], ['The Open Question', 1010, 765], ['Bay of Looks Like', 1180, 90], ['Strait of Sort Of', 80, 700]]) { const w = c.measureText(t).width, at = X(x), b = Y(y), a = z < this.fit + 0.02 ? Math.max(w / 2 + 12, Math.min(this.W - w / 2 - 12, at)) : at; if (on(at, b, 90)) c.fillText(t, a, b); }
    for (const [key, v] of this.flags) if (key.startsWith('science/')) { const p = d.at[key.slice(8)]; if (p) this.flag(X(p.x), Y(p.y), v, key.slice(8) === this.here); } this.tag(X, Y);
  }
  stud(a, b, big) { const { c } = this, s = this.cam.z < 0.5 ? 0.55 : this.cam.z < 1 ? 0.8 : 1, r = (big ? 5 : 3.6) * s; c.fillStyle = '#fffdf2'; c.strokeStyle = RED; c.lineWidth = (big ? 2.6 : 2) * s; c.beginPath(); c.arc(a, b, r, 0, 7); c.fill(); c.stroke(); }
  // the name of the idea just found, on a paper tag under its flag
  tagBox(X, Y) { const id = this.here, v = this.flags.get(`${this.now}/${id}`), p = this[this.now].at[id]; if (!p || !v || v < 0.3) return null; const text = rules[id]?.name || p.name, { c } = this; c.font = '700 18px Khand'; const w = c.measureText(text).width + 18, x = Math.max(w / 2 + 6, Math.min(this.W - w / 2 - 6, X(p.x))); return { text, w, x, y: Y(p.y) + 20 }; }
  tag(X, Y) { const t = this.tagBox(X, Y); if (!t) return; const { c } = this; c.fillStyle = 'rgba(40,20,20,.25)'; c.fillRect(t.x - t.w / 2 + 2, t.y - 10, t.w, 24); c.fillStyle = '#fffdf2'; c.fillRect(t.x - t.w / 2, t.y - 12, t.w, 24); c.fillStyle = RED; c.font = '700 18px Khand'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(t.text, t.x, t.y + 2); }
  flag(a, b, v, now) { if (v <= 0) return; const { c } = this, h = (now ? 46 : 26) * v, w = (now ? 34 : 18); c.save(); c.translate(a, b); c.fillStyle = 'rgba(40,20,20,.28)'; c.beginPath(); c.ellipse(4, 1, 8, 3, 0, 0, 7); c.fill(); c.strokeStyle = '#241c1c'; c.lineWidth = now ? 2.6 : 1.8; c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -h); c.stroke(); c.fillStyle = RED; c.beginPath(); c.moveTo(0, -h); c.quadraticCurveTo(w * 0.5, -h - 4 + 6 * v, w, -h + h * 0.2); c.quadraticCurveTo(w * 0.5, -h + h * 0.28, 0, -h + h * 0.46); c.fill(); c.beginPath(); c.arc(0, 0, now ? 3.4 : 2.4, 0, 7); c.fillStyle = '#241c1c'; c.fill(); c.restore(); }
  drawRoute(d, X, Y) { const { c } = this, P = this.route.ids.map(i => d.at[i]).filter(Boolean).sort((a, b) => a.x - b.x), t = this.route.t ?? 1; if (P.length < 2) return; c.lineJoin = c.lineCap = 'round'; for (const [w, col] of [[9, '#fffdf2'], [5, this.route.color]]) { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(X(P[0].x), Y(P[0].y)); const n = (P.length - 1) * t; for (let i = 1; i <= Math.ceil(n); i++) { const f = Math.min(1, n - i + 1), a = P[i - 1], b = P[i]; c.lineTo(X(a.x + (b.x - a.x) * f), Y(a.y + (b.y - a.y) * f)); } c.stroke(); } for (const p of P) { c.fillStyle = '#fffdf2'; c.strokeStyle = INK; c.lineWidth = 2.5; c.beginPath(); c.arc(X(p.x), Y(p.y), 6, 0, 7); c.fill(); c.stroke(); } }
  frame(X, Y) { const { c } = this, z = this.cam.z, x0 = X(0), y0 = Y(0), x1 = X(1280), y1 = Y(800), t = 6; c.fillStyle = INK; for (let i = 0; i < 16; i++) if (i % 2) { const a = x0 + i * 80 * z; c.fillRect(a, y0 - t, 80 * z, t); c.fillRect(a, y1, 80 * z, t); } for (let i = 0; i < 10; i++) if (i % 2) { const a = y0 + i * 80 * z; c.fillRect(x0 - t, a, t, 80 * z); c.fillRect(x1, a, t, 80 * z); } c.strokeStyle = INK; c.lineWidth = 1; c.strokeRect(x0, y0, x1 - x0, y1 - y0); c.strokeRect(x0 - t, y0 - t, x1 - x0 + 2 * t, y1 - y0 + 2 * t); }

  // fingers, mouse, wheel
  hands() {
    const at = e => { const r = this.inner.getBoundingClientRect(); return [(e.clientX - r.left) * this.W / r.width, (e.clientY - r.top) * this.H / r.height]; }, on = new Map(); let moved = 0, vx = 0, vy = 0, last = 0;
    const zoom = (f, a, b) => { cancelAnimationFrame(this.flight); const c = this.cam, z = this.keep({ ...c, z: c.z * f }).z, wx = c.x + (a - this.W / 2) / c.z, wy = c.y + (b - this.H / 2) / c.z; this.cam = this.keep({ z, x: wx - (a - this.W / 2) / z, y: wy - (b - this.H / 2) / z }); this.ask(); };
    this.zoomBy = f => { const c = this.cam; this.fly({ ...c, z: c.z * f }, 420); };
    this.top.addEventListener('pointerdown', e => { on.set(e.pointerId, at(e)); moved = 0; vx = vy = 0; cancelAnimationFrame(this.flight); if (e.pointerType !== 'touch' || this.open) this.top.setPointerCapture(e.pointerId); });
    this.top.addEventListener('pointermove', e => {
      if (!on.has(e.pointerId)) { if (e.pointerType === 'mouse') this.hover(at(e)); return; }
      const was = on.get(e.pointerId), p = at(e); if (on.size === 2) { const o = [...on].find(([i]) => i !== e.pointerId)[1]; zoom(Math.hypot(p[0] - o[0], p[1] - o[1]) / (Math.hypot(was[0] - o[0], was[1] - o[1]) || 1), (p[0] + o[0]) / 2, (p[1] + o[1]) / 2); moved = 99; }
      else { vx = p[0] - was[0]; vy = p[1] - was[1]; last = e.timeStamp; moved += Math.hypot(vx, vy); this.cam = this.keep({ ...this.cam, x: this.cam.x - vx / this.cam.z, y: this.cam.y - vy / this.cam.z }); this.ask(); }
      on.set(e.pointerId, p);
    });
    const up = e => { if (!on.delete(e.pointerId) || on.size) return; if (e.type === 'pointerup' && moved < 7) { this.tap(at(e)); return; } if (e.timeStamp - last > 60 || calm.matches) return; const slide = () => { vx *= 0.93; vy *= 0.93; if (Math.hypot(vx, vy) < 0.3) return; this.cam = this.keep({ ...this.cam, x: this.cam.x - vx / this.cam.z, y: this.cam.y - vy / this.cam.z }); this.ask(); this.flight = requestAnimationFrame(slide); }; slide(); };
    for (const t of ['pointerup', 'pointercancel']) this.top.addEventListener(t, up);
    this.top.addEventListener('wheel', e => { if (!this.open && !e.ctrlKey && !e.metaKey) return; e.preventDefault(); zoom(Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.0022)), ...at(e)); }, { passive: false });
    this.top.addEventListener('dblclick', e => { const [a, b] = at(e), c = this.cam; this.fly({ x: c.x + (a - this.W / 2) / c.z, y: c.y + (b - this.H / 2) / c.z, z: c.z * 2.2 }, 500); });
    this.top.addEventListener('keydown', e => { const k = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (k) { e.preventDefault(); this.hop(...k); } else if ((e.key === 'Enter' || e.key === ' ') && this.cursor) { e.preventDefault(); e.stopPropagation(); this.dispatchEvent(new CustomEvent('pick', { detail: { kind: this.now === 'maths' ? 'pin' : 'place', p: this.cursor, at: this.px(this.cursor) } })); } });
    this.top.addEventListener('blur', () => { this.dispatchEvent(new CustomEvent('hover', { detail: null })); this.ask(); }); this.top.addEventListener('focus', () => this.ask());
  }
  // arrow keys step from one idea to the nearest one that way
  hop(dx, dy) {
    const d = this[this.now]; if (!d) return; const from = this.cursor || this.cam; let best = null; for (const p of d.pins || d.places) { const x = p.x - from.x, y = p.y - from.y, r = Math.hypot(x, y), k = (x * dx + y * dy) / (r || 1); if (r < 0.5 || k < 0.4) continue; const cost = r * (1 + 2.5 * (1 - k)); if (!best || cost < best.cost) best = { cost, p }; } if (!best && this.cursor) return; this.cursor = best ? best.p : (d.pins || d.places)[0];
    this.fly({ x: this.cursor.x, y: this.cursor.y, z: Math.max(this.cam.z, this.now === 'maths' ? 2.6 : 1.5) }, 320).then(() => this.dispatchEvent(new CustomEvent('hover', { detail: { p: this.cursor, kind: this.now === 'maths' ? 'pin' : 'place', at: this.px(this.cursor) } })));
  }
  // one sheet with every flag and its name, as a picture to keep
  snapshot(name, W, H, dpr = 1) {
    const was = { now: this.now, here: this.here, route: this.route, cursor: this.cursor, cam: this.cam, grain: this.grain, W: this.W, H: this.H, dpr: this.dpr, fit: this.fit }; Object.assign(this, { now: name, here: null, route: null, cursor: null, grain: 1, W, H, dpr, fit: Math.max(W / 1280, H / 800), cam: { x: 640, y: 400, z: Math.max(W / 1280, H / 800) } });
    this.top.width = W * dpr; this.top.height = H * dpr; this.draw(); const { c } = this, taken = [], z = this.cam.z, d = this[name]; c.setTransform(dpr, 0, 0, dpr, 0, 0); c.font = '700 24px Khand'; c.textAlign = 'center'; c.textBaseline = 'middle';
    for (const [key, v] of this.flags) { if (!key.startsWith(`${name}/`) || !v) continue; const id = key.slice(name.length + 1), p = d.at[id]; if (!p) continue; const text = rules[id]?.name || p.name, w = c.measureText(text).width + 14, x = Math.max(w / 2 + 6, Math.min(W - w / 2 - 6, (p.x - 640) * z + W / 2)), y0 = (p.y - 400) * z + H / 2; for (const dy of [20, -44, 50, -74, 80]) { const y = y0 + dy, q = [x - w / 2, y - 15, x + w / 2, y + 15]; if (taken.some(o => o[0] < q[2] && o[2] > q[0] && o[1] < q[3] && o[3] > q[1])) continue; taken.push(q); c.fillStyle = '#fffdf2'; c.fillRect(q[0], q[1], w, 30); c.fillStyle = RED; c.fillText(text, x, y + 1.5); break; } }
    const out = document.createElement('canvas'); out.width = W * dpr; out.height = H * dpr; const o = out.getContext('2d'); o.drawImage(this.gl, 0, 0, out.width, out.height); o.drawImage(this.top, 0, 0); Object.assign(this, was); const cam = was.cam; this.size(); this.cam = cam; this.draw(); return out;
  }
  pick([a, b]) {
    const d = this[this.now]; if (!d) return null; let best = null; const near = (p, r, kind) => { const [x, y] = this.px(p), q = Math.hypot(x - a, y - b); if (q < r && (!best || q < best.q)) best = { q, p, kind }; };
    if (this.now === 'science') for (const p of d.places) near(p, 26, 'place'); else { if (this.cam.z > 1.9) for (const p of d.pins) near(p, 20, 'pin'); if (!best && this.cam.z > 2.1) for (const p of d.points) near({ x: p[0], y: p[1], name: p[4], n: p[3], town: d.towns[p[2]].name }, 13, 'idea'); }
    return best;
  }
  hover(p) { const h = this.pick(p); this.top.style.cursor = h ? 'pointer' : 'grab'; this.dispatchEvent(new CustomEvent('hover', { detail: h && { ...h, at: this.px(h.p) } })); }
  tap(p) { const h = this.pick(p); if (h) this.dispatchEvent(new CustomEvent('pick', { detail: { ...h, at: this.px(h.p) } })); else { const c = this.cam; if (c.z < 2) this.fly({ x: c.x + (p[0] - this.W / 2) / c.z, y: c.y + (p[1] - this.H / 2) / c.z, z: c.z * 2.4 }, 700); this.dispatchEvent(new CustomEvent('miss')); } }
}
function wrap(t, n) { const out = ['']; for (const w of t.split(' ')) { if ((out[out.length - 1] + ' ' + w).length > n && out[out.length - 1]) out.push(w); else out[out.length - 1] = (out[out.length - 1] + ' ' + w).trim(); } return out; }
