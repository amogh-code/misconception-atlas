// What to ask next, what a wrong answer predicts, and tests that build themselves.
import { ask, same, work } from './problem.js';
import { rules } from './rules.js';
import { show } from './num.js';
import { bank, questionsFor } from './bank.js';
import { minds, priorOf, readMind } from './diagnose.js';

// The next question for someone who seems to hold `id`: one where that idea gives an answer
// that nothing else gives, so the prediction can really fail.
export function predict(id, asked = [], pick = 0) {
  const seen = new Set(asked.map(ask));
  const kinds = new Set(asked.map(p => p.kind));
  const scored = questionsFor(id).filter(p => !seen.has(ask(p))).map(p => {
    const mine = p.mindsHere.find(m => m.mind.ids.length === 1 && m.mind.ids[0] === id && !m.mind.only);
    const rivals = p.mindsHere.filter(m => m !== mine && same(m.answer, mine.answer)).length;
    return { p, says: mine.answer, steps: mine, rivals, near: kinds.has(p.kind) ? 0 : 1 };
  }).sort((a, b) => a.rivals - b.rivals || a.near - b.near);
  return scored[pick % Math.max(1, scored.length)] || null;
}

// Which question splits the live suspects best (expected drop in uncertainty, in bits).
export function bestQuestion(suspects, asked = []) {
  const seen = new Set(asked.map(ask)), H = ps => ps.reduce((h, p) => (p > 0 ? h - p * Math.log2(p) : h), 0);
  const total = suspects.reduce((s, x) => s + x.p, 0), now = H(suspects.map(x => x.p / total));
  let best = null;
  for (const p of bank) {
    if (seen.has(ask(p))) continue;
    p.mindsHere ??= minds(p, { pairs: false });
    const groups = new Map();
    for (const s of suspects) {
      const m = p.mindsHere.find(m => m.mind.ids.length === 1 && m.mind.ids[0] === s.id && !m.mind.only) || p.mindsHere[0], k = show(m.answer);
      groups.set(k, [...(groups.get(k) || []), s.p / total]);
    }
    let after = 0; for (const g of groups.values()) { const t = g.reduce((a, b) => a + b, 0); after += t * H(g.map(x => x / t)); }
    const gain = now - after; if (!best || gain > best.gain + 1e-9) best = { p, gain };
  }
  return best;
}

// A question where every wrong choice is somebody's real idea.
export function forge(p, n = 3) {
  const right = work(p).answer, seen = [right], out = [];
  for (const m of minds(p, { pairs: false }).filter(m => m.mind.ids.length === 1).sort((a, b) => priorOf(b.mind) - priorOf(a.mind))) {
    if (seen.some(a => same(a, m.answer) || show(a) === show(m.answer))) continue;
    seen.push(m.answer); out.push({ answer: m.answer, id: m.mind.ids[0], rule: rules[m.mind.ids[0]] });
    if (out.length === n) break;
  }
  return { problem: p, right, traps: out };
}

// A pile of papers in, piles of ideas out. The class itself teaches the engine how common each idea is here:
// expectation-maximisation over "nobody's wrong turn", each wrong turn, and "something else".
export function sortPapers(papers) {
  const cache = new Map();
  const rows = papers.map(({ problem, answer, who }) => { const k = ask(problem); if (!cache.has(k)) cache.set(k, minds(problem)); return { who, problem, answer, all: cache.get(k) }; });
  const share = {}; const get = id => share[id] ?? 1;
  let sorted;
  for (let round = 0; round < 12; round++) {
    const tally = {};
    sorted = rows.map(row => {
      const w = row.all.map(m => ({ m, w: priorOf(m.mind) * m.mind.ids.reduce((a, id) => a * get(id), 1) * (same(m.answer, row.answer) ? 0.88 : 0.0004) }));
      const total = w.reduce((a, x) => a + x.w, 0.00004); w.sort((a, b) => b.w - a.w);
      for (const x of w) for (const id of x.m.mind.ids) tally[id] = (tally[id] || 0) + x.w / total;
      const top = w[0], ok = same(row.all[0].answer, row.answer);
      return { ...row, right: ok, id: ok ? 'right' : top.w / total > 0.5 && top.m.mind.ids.length ? top.m.mind.ids[0] : 'other', also: top.m.mind.ids.slice(1), p: top.w / total };
    });
    for (const id in tally) share[id] = 0.3 + 6 * tally[id] / rows.length;
  }
  const piles = new Map(); for (const s of sorted) piles.set(s.id, [...(piles.get(s.id) || []), s]);
  return [...piles].map(([id, papers]) => ({ id, rule: rules[id], papers })).sort((a, b) => b.papers.length - a.papers.length);
}
export { readMind };
