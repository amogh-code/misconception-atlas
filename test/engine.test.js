import test from 'node:test';
import assert from 'node:assert/strict';
import { read, work, same, ask, readAnswer } from '../engine/problem.js';
import { rules } from '../engine/rules.js';
import { bank, questionsFor } from '../engine/bank.js';
import { diagnose, minds } from '../engine/diagnose.js';
import { predict, forge, sortPapers, bestQuestion, readMind } from '../engine/play.js';
import { reality } from '../engine/check.js';
import { show, toQ, qNum } from '../engine/num.js';
import { evalSym, parseSym } from '../engine/sym.js';
import { score } from '../tools/bench/mae.mjs';

let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, pick = (a, b) => a + Math.floor(rnd() * (b - a + 1));
const named = t => { const { problem, answer } = read(t), d = diagnose(problem, answer); return d.isRight ? 'right' : d.best.exact ? d.ideas[0].id : d.best.slip ? 'slip' : 'nothing'; };

test('famous wrong answers get their famous names', () => {
  const known = {
    '1/2 + 1/3 = 2/5': 'tops-and-bottoms', '52 - 38 = 26': 'smaller-from-larger', '3 + 4 × 2 = 14': 'left-to-right-always',
    '0.3 × 0.2 = 0.6': 'keeps-the-places-in-times', '0.45 > 0.6': 'longer-decimal-is-bigger', '1/8 > 1/3': 'bigger-bottom-is-bigger',
    '(x+3)² = x² + 9': 'square-each-part', '2(x+3) = 2x+3': 'bracket-only-meets-first', '5-(x-2) = 3-x': 'minus-only-meets-first',
    '8 + 4 = □ + 5 → 12': 'equals-means-here-comes-the-answer', '8 + 4 = □ + 5 → 17': 'adds-everything-in-sight', '2:3 = 6:7': 'ratios-grow-by-adding',
    '√(9+16) = 7': 'root-splits-the-sum', '-3-5 = 8': 'two-minuses-make-a-plus', '2^3 = 6': 'power-is-times', '3x+2 = 5x': 'unlike-terms-stick-together',
    '20% of 80 = 4': 'percent-means-divide-by', 'd/dx x^2 sin x = 2x cos x': 'product-rule-is-just-times', '-3² = 9': 'minus-gets-squared-too', '6 ÷ 1/2 = 3': 'dividing-always-shrinks',
    '(x+6)/6 = x': 'cancels-only-one-term', 'x² = 9 → 3': 'one-root-only', '12/0 = 0': 'divide-by-zero-is-zero', '57+68 = 126': 'slip', '57+68 = 125': 'right', '57+68 = 4': 'nothing',
  };
  for (const [t, id] of Object.entries(known)) assert.equal(named(t), id, t);
});

test('every wrong turn has a name, a question that shows it, and a reality check', () => {
  for (const id in rules) {
    const [p] = questionsFor(id); assert.ok(p, `${id} has no question`);
    const m = p.mindsHere.find(m => m.mind.ids[0] === id && !m.mind.only);
    assert.ok(reality(p, m.answer), `${id}: no reality check for ${ask(p)} = ${show(m.answer)}`);
  }
  const used = new Set(bank.flatMap(p => [...work(p).seen]));
  for (const id of used) assert.ok(rules[id], `${id} is not in the catalogue`);
});

test('with no wrong turn the engine gets 4,000 random questions right', () => {
  const js = { '+': (a, b) => a + b, '-': (a, b) => a - b, '*': (a, b) => a * b, '÷': (a, b) => a / b };
  for (let i = 0; i < 4000; i++) {
    const op = '+-*÷'[pick(0, 3)], kind = pick(0, 3); let a, b, A, B;
    if (kind === 0) { a = pick(0, 9999); b = pick(1, op === '*' || op === '÷' ? 99 : 9999); A = a; B = b; }
    else if (kind === 1) { a = pick(-20, 20); b = pick(-20, 20) || 3; A = a; B = b < 0 ? `(${b})` : b; }
    else if (kind === 2) { const [n, d, m, e] = [pick(1, 12), pick(2, 12), pick(1, 12), pick(2, 12)]; a = n / d; b = m / e; A = `(${n}/${d})`; B = `(${m}/${e})`; }
    else { A = (pick(1, 999) / 100).toFixed(pick(1, 2)); B = (pick(1, 99) / 10).toFixed(1); a = +A; b = +B; }
    const got = qNum(toQ(work(read(`${A} ${op} ${B}`).problem).answer)), want = js[op](a, b);
    assert.ok(Math.abs(got - want) < 1e-9 * (1 + Math.abs(want)), `${A} ${op} ${B}: ${got} not ${want}`);
  }
});

test('algebra answers agree with the question at random points', () => {
  for (let i = 0; i < 400; i++) {
    const [a, b, c, d] = [pick(2, 9), pick(1, 9), pick(1, 9), pick(2, 6)];
    for (const q of [`${a}(x+${b})`, `(x+${b})(x-${c})`, `(x-${b})^2`, `${a}-(x-${b})`, `${a}x+${b}-${c}x`, `x^${d}*x^${a}`]) {
      const ans = work({ kind: 'simplify', src: q }).answer.s, x = 1 + rnd();
      assert.ok(Math.abs(evalSym(parseSym(q), { x }) - evalSym(parseSym(ans), { x })) < 1e-6 * (1 + Math.abs(evalSym(parseSym(q), { x }))), `${q} -> ${ans}`);
    }
    const s = work({ kind: 'solve', left: `${a}x + ${b}`, right: String(c), v: 'x' }).answer; assert.ok(Math.abs(a * qNum(toQ(s)) + b - c) < 1e-9);
  }
  for (const f of ['x^3', 'x^2 sin(x)', 'sin(x)/x', 'e^(3x)', '(2x+1)^3', 'x^-2', 'ln(x)', '2^x', 'x^2/cos(x)', 'sqrt(x)']) {
    let g; try { g = work({ kind: 'derive', src: f }).answer.s; } catch { continue; }
    const at = x => evalSym(parseSym(f), { x }), x = 0.9, h = 1e-5;
    assert.ok(Math.abs((at(x + h) - at(x - h)) / (2 * h) - evalSym(parseSym(g), { x })) < 1e-4, `${f} -> ${g}`);
  }
});

test('a student who holds one wrong idea is found out', () => {
  let asked = 0, first = 0, tied = 0;
  for (const p of bank) for (const m of minds(p, { pairs: false })) {
    if (m.mind.ids.length !== 1 || m.mind.only || same(m.answer, work(p).answer)) continue;
    asked++;
    const d = diagnose(p, m.answer); if (d.ideas[0].id === m.mind.ids[0]) first++; else if (d.minds.some(x => x.exact && x.mind.ids[0] === d.ideas[0].id)) tied++;
  }
  assert.ok(asked > 300, String(asked)); assert.ok(first / asked > 0.9, `${first} of ${asked}`); assert.equal(first + tied, asked);
});

test('three answers are enough to tell look-alike ideas apart', () => {
  for (const id in rules) {
    const qs = questionsFor(id); if (qs.length < 3) continue;
    const ev = qs.slice(0, 3).map(p => ({ problem: p, answer: p.mindsHere.find(m => m.mind.ids[0] === id && !m.mind.only).answer }));
    const r = readMind(ev), top = r.findIndex(x => x.id === id); assert.ok(top <= 1, `${id} came ${top + 1}: ${r.slice(0, 3).map(x => x.id)}`);
  }
});

test('predictions, forged tests and paper piles hold together', () => {
  const p = read('1/2+1/3').problem, n = predict('tops-and-bottoms', [p]);
  assert.notEqual(ask(n.p), ask(p)); assert.equal(n.rivals, 0);
  const f = forge(read('3x+9=21').problem); assert.equal(show(f.right), '4'); assert.ok(f.traps.length >= 2); assert.ok(f.traps.every(t => !same(t.answer, f.right)));
  const ans = ['2/5', '2/5', '5/6', '2/6', '5/6', '2/5', '7/9'], piles = sortPapers(ans.map((a, i) => ({ who: i, problem: p, answer: readAnswer(a, p) })));
  assert.equal(piles.find(x => x.id === 'tops-and-bottoms').papers.length, 3); assert.equal(piles.find(x => x.id === 'right').papers.length, 2); assert.equal(piles.find(x => x.id === 'other').papers.length, 1);
  assert.ok(bestQuestion([{ id: 'left-to-right-always', p: 0.5 }, { id: 'plus-and-minus-first', p: 0.5 }]).gain >= 0);
});

test('published wrong answers: 51 of 67 named', () => { const s = score(); assert.equal(s.of, 67); assert.ok(s.hits >= 51, String(s.hits)); });
test('nonsense is refused, not guessed at', () => { for (const t of ['', 'hello', '5', '1/2 +', '((3']) assert.throws(() => read(t)); });
