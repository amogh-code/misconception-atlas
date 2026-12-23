// The mind reader. Given a question and an answer, it tries on every mind it can build
// (no wrong turn, one, two, or one taken only once), sees what each would answer,
// and weighs them up with Bayes' rule.
import { work, same } from './problem.js';
import { rules, prior } from './rules.js';
import { toQ, qNum, show } from './num.js';

const tryWork = (p, mind) => { try { const w = work(p, mind); return w.answer ? w : null; } catch { return null; } };
export const keyOf = mind => mind.ids.slice().sort().join('+') + (mind.only ? `@${mind.only}` : '');

// Every mind that behaves differently from the others on this question.
export function minds(p, { pairs = true, limit = 420 } = {}) {
  const base = work(p), out = new Map();
  const add = (mind, w) => { const k = keyOf(mind); if (!out.has(k)) out.set(k, { mind, ...w }); };
  add({ ids: [] }, base);
  const singles = [...base.seen];
  const first = [];
  for (const id of singles) {
    const w = tryWork(p, { ids: [id] });
    if (!w || !w.used.includes(id)) continue;
    add({ ids: [id] }, w); first.push([id, w]);
    const n = w.times[id] || 0;
    if (n > 1) for (let only = 1; only <= Math.min(n, 3); only++) {
      const once = tryWork(p, { ids: [id], only });
      if (once && once.used.length && !same(once.answer, w.answer)) add({ ids: [id], only }, once);
    }
  }
  if (pairs) for (const [id, w] of first) for (const next of w.seen) {
    if (next === id || out.size > limit) continue;
    const mind = { ids: [id, next] };
    if (out.has(keyOf(mind))) continue;
    const both = tryWork(p, mind);
    if (both && both.used.length === 2) add(mind, both);
  }
  return [...out.values()];
}

export const priorOf = mind => mind.ids.length === 0 ? 0.35
  : mind.ids.reduce((a, id) => a * prior(id), 1) * (mind.only ? 0.25 : 1) * (mind.ids.length === 2 ? 0.8 : 1);

// How might a careful student write down `wrote` when they meant `meant`?
export function slip(meant, wrote) {
  if (!meant || !wrote || meant.k === 'text' || wrote.k === 'text' || meant.k === 'set' || wrote.k === 'set' || meant.k === 'sym' || wrote.k === 'sym') return null;
  const a = show(meant), b = show(wrote);
  if (a === b) return null;
  const x = qNum(toQ(meant)), y = qNum(toQ(wrote));
  if (x === -y && x) return { how: 'dropped a sign', p: 0.02 };
  const A = a.replace('-', ''), B = b.replace('-', '');
  if (A.length === B.length && /^[\d.]+$/.test(A) && /^[\d.]+$/.test(B)) {
    const off = [...A].map((c, i) => c === B[i] ? null : i).filter(i => i !== null);
    if (off.length === 1 && Math.abs(A[off[0]] - B[off[0]]) === 1) return { how: 'was one out', p: 0.012 };
    if (off.length === 2 && off[1] === off[0] + 1 && A[off[0]] === B[off[1]] && A[off[1]] === B[off[0]]) return { how: 'swapped two digits', p: 0.01 };
    if (off.length === 1) return { how: 'got one digit wrong', p: 0.0025 };
  }
  if (x && y && (Math.abs(y / x - 10) < 1e-9 || Math.abs(y / x - 0.1) < 1e-9)) return { how: 'lost a place', p: 0.008 };
  if (Number.isInteger(x) && Number.isInteger(y) && Math.abs(x - y) === 1) return { how: 'was one out', p: 0.012 };
  return null;
}

const GUESS = 0.0004;
export function likelihood(meant, wrote) {
  if (same(meant, wrote)) return 0.88;
  const s = slip(meant, wrote);
  return s ? s.p : GUESS;
}

// One answer in, ranked ideas out.
export function diagnose(p, answer, opts = {}) {
  const all = minds(p, opts), right = all[0];
  const weighed = all.map(m => {
    const l = likelihood(m.answer, answer), s = same(m.answer, answer) ? null : slip(m.answer, answer);
    return { ...m, slip: s, exact: same(m.answer, answer), w: (opts.prior ? opts.prior(m.mind) : priorOf(m.mind)) * l };
  });
  const unknown = 0.05 * GUESS * 6;
  const total = weighed.reduce((t, m) => t + m.w, unknown);
  for (const m of weighed) m.p = m.w / total;
  weighed.sort((a, b) => b.p - a.p);
  // Different minds, same idea: add them up under the first idea they share.
  const ideas = new Map();
  for (const m of weighed) {
    const id = m.mind.ids[0] || (m.exact ? 'right' : 'slip');
    for (const x of m.mind.ids.length ? m.mind.ids : [id]) {
      const cur = ideas.get(x) || { id: x, rule: rules[x], p: 0, best: m };
      cur.p += m.p; ideas.set(x, cur);
    }
  }
  const ranked = [...ideas.values()].filter(i => i.p > 0.005).sort((a, b) => b.p - a.p);
  return { problem: p, wrote: answer, right: right.answer, isRight: same(right.answer, answer), best: weighed[0], ideas: ranked, minds: weighed, unknown: unknown / total };
}

// Several answers from one person: multiply the evidence. Rules that never came up on a question say nothing about it.
export function readMind(evidence) {
  const belief = new Map(); // id -> log odds against "does not hold it"
  const seenIds = new Set();
  const per = evidence.map(({ problem, answer }) => ({ all: minds(problem), answer }));
  per.forEach(({ all }) => all.forEach(m => m.mind.ids.length === 1 && !m.mind.only && seenIds.add(m.mind.ids[0])));
  const without = per.map(({ all, answer }) => {
    // chance of this answer from someone with none of the ideas in question
    return id => all.reduce((t, m) => m.mind.ids.includes(id) ? t : t + priorOf(m.mind) * likelihood(m.answer, answer), GUESS * 0.05);
  });
  for (const id of seenIds) {
    let lo = Math.log(prior(id) / (1 - prior(id)));
    per.forEach(({ all, answer }, i) => {
      const mine = all.find(m => m.mind.ids.length === 1 && m.mind.ids[0] === id && !m.mind.only);
      if (!mine) return;
      const base = all.reduce((t, m) => m.mind.ids.includes(id) ? t : t + priorOf(m.mind), 0.05);
      const yes = 0.8 * likelihood(mine.answer, answer) + 0.2 * likelihood(all[0].answer, answer);
      lo += Math.log(yes / (without[i](id) / base));
    });
    belief.set(id, 1 / (1 + Math.exp(-lo)));
  }
  return [...belief].map(([id, p]) => ({ id, rule: rules[id], p })).sort((a, b) => b.p - a.p);
}
