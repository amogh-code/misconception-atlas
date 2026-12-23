// The science page of the book: guess first, then watch both universes run.
import { el, calm } from './kit.js';
import { toys } from './toys.js';
import { fixFor } from '../data/fixes.mjs';

const order = ['moon', 'push', 'tube', 'fall', 'circuit', 'beetles', 'plane', 'seasons', 'tree', 'blanket', 'toss', 'burn'];
const home = { moon: 'The Earth’s Shadow', push: 'Needs a Push', tube: 'The Curved Exit', fall: 'Heavy Falls Faster', circuit: 'Used-Up Current', beetles: 'They Needed To', plane: 'Straight Down From the Plane', seasons: 'Closer in Summer', tree: 'Trees Are Made of Soil', blanket: 'Blankets Make Heat', toss: 'The Force That Runs Out', burn: 'Burnt Away' };
export class Stage {
  constructor({ book, map, shoot }) { Object.assign(this, { book, map, shoot }); this.turn = 0; }
  stop() { cancelAnimationFrame(this.loop); }
  next() { this.ask(order[this.turn++ % order.length]); }
  ask(id) {
    this.stop(); const t = toys[id]; this.book.head('Guess this one.'); this.map.route = null; const chips = el('div', { class: 'chips' });
    t.say.forEach((s, i) => { const b = el('button', { class: 'chip words', 'data-touch': '' }, s); this.book.grab(b, () => this.show(id, i, b, s)); chips.append(el('span', {}, b, el('kbd', { 'aria-hidden': 'true' }, String(i + 1)))); });
    const still = this.pane('', 'still', t, true); still.c.style.filter = 'none'; this.book.put(el('div', { class: 'sum long' }, t.ask), el('div', { class: 'stage' }, still), chips); this.run(t, [[still.c, true]], 0.12);
  }
  pane(name, cls, t, bare) { const c = el('canvas', { width: 800, height: 340 }), d = el('div', { class: `pane ${cls}` }, c, bare ? null : el('b', {}, name)); d.c = c; c.setAttribute('role', 'img'); c.setAttribute('aria-label', name || t.ask); return d; }
  run(t, list, hold) { this.stop(); this.again = hold === undefined ? () => this.run(t, list) : null; const t0 = performance.now(), step = now => { const s = hold !== undefined ? t.secs * hold : calm.matches ? t.secs * 0.8 : ((now - t0) / 1000) % (t.secs + 0.9); for (const [c, real] of list) { const x = c.getContext('2d'); x.setTransform(c.width / 400, 0, 0, c.height / 170, 0, 0); x.globalAlpha = 1; t.draw(x, 400, 170, Math.min(s, t.secs - 0.01), real); } if (hold === undefined && !calm.matches && list[0][0].isConnected && !this.away) this.loop = requestAnimationFrame(step); }; document.fonts?.load('700 16px Khand').then(() => step(performance.now())); step(t0); }
  async show(id, pick, from, text) {
    if (this.busy) return; this.busy = true; try {
      const t = toys[id], place = this.map.science.at[home[id]], right = pick === t.truth; this.onguess?.(place.name, right); await this.shoot(from, text, place.name, right ? 'right' : ''); this.book.head(right ? 'You got it.' : `${place.name}.`);
      const a = this.pane(right ? 'In most heads' : 'In your head', 'you', t), b = this.pane('Out here', 'real', t);
      this.book.put(el('div', { class: 'stage' }, a, b), el('p', { class: 'fact' }, place.truth), ...this.evidence(place), this.book.acts(el('button', { class: 'go', 'data-touch': '', onclick: () => this.next() }, 'Another world'))); this.run(t, [[a.c, false], [b.c, true]]);
    } finally { this.busy = false; }
  }
  evidence(p) { const s = p.src && this.map.science.studies[p.src], fix = fixFor(p.name); return [p.n && el('small', { class: 'src', html: `${p.n} <a href="${s[1]}" target="_blank" rel="noopener">${s[0]}</a>` }), fix && this.book.source('What works', fix.text, fix.who, fix.url)].filter(Boolean); }
  visit(p) {
    this.stop(); this.map.plant(p.name); if (p.toy && toys[p.toy] && home[p.toy] === p.name) { this.ask(p.toy); return; }
    this.book.head(`${p.name}.`); const t = p.toy && toys[p.toy], pane = t && this.pane('Out here', 'real', t);
    this.book.put(el('p', { class: 'belief' }, p.says), el('p', { class: 'fact', style: 'font-size:24px' }, p.truth), pane && el('div', { class: 'stage', style: 'margin-top:12px' }, pane), ...this.evidence(p), this.book.acts(el('button', { class: 'go', 'data-touch': '', onclick: () => this.next() }, 'Guess another')));
    if (pane) this.run(t, [[pane.c, true]]);
  }
}
