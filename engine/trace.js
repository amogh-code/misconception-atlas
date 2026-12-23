// One run of a mind through a problem. At every fork the mind either takes the
// correct branch or a wrong turn it believes in; the trace remembers which.
export class Trace {
  constructor(mind = { ids: [] }) {
    this.mind = mind; this.seen = new Set(); this.used = []; this.steps = []; this.times = {}; this.pending = null; this.quiet = 0;
  }
  // options: { wrongTurn: isItPossibleHere }. Returns the wrong turn taken, or null.
  fork(options) {
    let took = null;
    for (const id in options) {
      if (!options[id]) continue;
      this.seen.add(id);
      if (took || !this.mind.ids.includes(id)) continue;
      const n = this.times[id] = (this.times[id] || 0) + 1;
      if (this.mind.only && this.mind.only !== n) continue;
      took = id;
    }
    if (took) { if (!this.used.includes(took)) this.used.push(took); this.pending = took; }
    return took;
  }
  line(s) {
    if (this.quiet) return;
    const last = this.steps[this.steps.length - 1];
    if (last && last.s === s) { if (this.pending) { last.wrong = last.wrong || this.pending; this.pending = null; } return; }
    this.steps.push({ s, wrong: this.pending }); this.pending = null;
  }
}
