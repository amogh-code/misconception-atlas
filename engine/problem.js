// Turns what someone types into a question and an answer, and works questions through.
import { Q, int, dec, frac, toQ, qEq, show, isNum, likeQ } from './num.js';
import { tidy, parseSym, sameSym, varsOf } from './sym.js';
import { Trace } from './trace.js';
import { parseCalc, runCalc, render } from './calc.js';
import { simplify, solveEquation, differentiate, raw } from './algebra.js';
import { kinds } from './kinds.js';

export function work(p, mind) {
  const T = new Trace(mind);
  let answer;
  switch (p.kind) {
    case 'calc': answer = runCalc(p.tree || (p.tree = parseCalc(p.src)), T); break;
    case 'simplify': answer = simplify(p.src, T); break;
    case 'solve': answer = solveEquation(p.left, p.right, p.v, T); break;
    case 'derive': answer = differentiate(p.src, T); break;
    default: answer = kinds[p.kind](p, T);
  }
  return { answer, steps: T.steps, column: T.column, used: T.used, seen: T.seen, times: T.times };
}

// Is this the same answer?
export function same(a, b) {
  if (!a || !b) return false;
  if (a.k === 'text' || b.k === 'text') return a.k === b.k && a.s === b.s;
  if (a.pi || b.pi) return a.pi === b.pi;
  if (a.k === 'sym' || b.k === 'sym') { try { return sameSym(a.k === 'sym' ? a.s : show(a), b.k === 'sym' ? b.s : show(b)); } catch { return false; } }
  if (a.k === 'set' || b.k === 'set') {
    const A = a.k === 'set' ? a.items : [a], B = b.k === 'set' ? b.items : [b];
    return A.length === B.length && A.every(x => B.some(y => same(x, y))) && B.every(x => A.some(y => same(x, y)));
  }
  if (b.k === 'rem' || a.k === 'rem') { const [r, v] = b.k === 'rem' ? [b, a] : [a, b]; return !!v.rem && v.rem.q === r.q && v.rem.r === r.r; }
  return qEq(toQ(a), toQ(b));
}

export function readAnswer(text, p) {
  let s = tidy(text).toLowerCase().replace(/^\w\s*=\s*/, '').replace(/[₹£$€]/g, '').trim();
  if (!s) throw new Error('No answer yet.');
  if (p.kind === 'circle' || /π|pi/.test(s)) { const m = /^(-?\d+(?:\.\d+)?)\s*\*?\s*(π|pi)?$/.exec(s); if (m) return { k: 'sym', s: `${m[1]}π`, pi: +m[1] }; }
  if (p.kind === 'streak') return { k: 'text', s: /tail/.test(s) ? 'tails' : /head/.test(s) ? 'heads' : 'same' };
  if (/undefined|impossible|error|can'?t/.test(s)) return { k: 'text', s: 'undefined' };
  const pm = /^(?:\+-|±|\+\/-)\s*(\d+)$/.exec(s); if (pm) return { k: 'set', items: [int(+pm[1]), int(-pm[1])] };
  if (p.kind === 'solve' && /\bor\b|,|\band\b/.test(s)) return { k: 'set', items: s.split(/\s*(?:or|and|,)\s*/).filter(Boolean).map(x => readAnswer(x, p)) };
  const r = /^(\d+)\s*(?:r|rem|remainder)\s*(\d+)$/.exec(s); if (r) return { k: 'rem', q: +r[1], r: +r[2] };
  if (p.kind === 'simplify' || p.kind === 'derive') { parseSym(s); return { k: 'sym', s }; }
  if (p.kind !== 'toPercent' && p.kind !== 'calc') s = s.replace(/%$/, '');
  const n = parseCalc(s); if (n.t !== 'val') throw new Error('That answer is a sum, not a number.');
  if (p.kind === 'toPercent' && n.v.k !== 'pct') return { k: 'pct', v: n.v };
  return n.v;
}

const NUM = '(-?\\d+(?:\\.\\d+)?(?:\\/\\d+)?)';
const val = s => parseCalc(s).v;
const list = s => s.split(/[\s,;]+/).filter(Boolean).map(Number);

// Reads just a question. Returns null when nothing fits.
function readQuestion(q) {
  const s = q.replace(/\s*(=|is)\s*\??\s*$/, '').trim(); let m;
  if ((m = /^(?:d\/dx|differentiate|derivative of|slope of)\s*:?\s*(.+)$/.exec(s))) { const src = m[1].replace(/^\[(.*)\]$/, '$1'); return { kind: 'derive', src: raw(parseSym(src)) }; }
  if ((m = new RegExp(`^${NUM}\\s*%\\s*of\\s*${NUM}$`).exec(s))) return { kind: 'percentOf', p: val(m[1]), n: val(m[2]) };
  if ((m = new RegExp(`^${NUM}\\s*%\\s*(off|more than|on)\\s*${NUM}$`).exec(s))) return { kind: 'percentChange', n: val(m[3]), by: [(m[2] === 'off' ? -1 : 1) * Number(m[1])] };
  if ((m = new RegExp(`^${NUM}((?:\\s*[+-]\\s*\\d+(?:\\.\\d+)?\\s*%)+)$`).exec(s))) return { kind: 'percentChange', n: val(m[1]), by: [...m[2].matchAll(/([+-])\s*(\d+(?:\.\d+)?)\s*%/g)].map(x => (x[1] + x[2]) * 1) };
  if ((m = /^(\d+)\s*:\s*(\d+)\s*(?:=|as)\s*(\d+)\s*:\s*\?*$/.exec(q.trim()))) return { kind: 'ratio', a: +m[1], b: +m[2], c: +m[3] };
  if ((m = /^(?:share |split )?(\d+)\s*in(?: the ratio)?\s*(\d+)\s*:\s*(\d+)$/.exec(s))) return { kind: 'shareRatio', n: +m[1], a: +m[2], b: +m[3] };
  if ((m = /^(mean|average|median|mode|range)\s*(?:of)?\s*:?\s*([-\d.,;\s]+)$/.exec(s))) return { kind: m[1] === 'average' ? 'mean' : m[1], xs: list(m[2]) };
  if ((m = /^(area|perimeter)\s*(?:of)?\s*(?:a )?(?:rectangle)?\s*(\d+)\s*(?:by|x|\*|,)\s*(\d+)$/.exec(s))) return { kind: m[1], w: +m[2], h: +m[3] };
  if ((m = /^(?:area of )?(?:a )?triangle\s*(\d+)\s*(?:by|x|\*|,)\s*(\d+)$/.exec(s))) return { kind: 'triangle', b: +m[1], h: +m[2] };
  if ((m = /^hypotenuse\s*(?:of)?\s*(\d+)\s*(?:,|and|by)?\s*(\d+)$/.exec(s))) return { kind: 'hypotenuse', a: +m[1], b: +m[2] };
  if ((m = /^(?:area of )?(?:a )?circle,?\s*(radius|diameter|r|d)\s*=?\s*(\d+)$/.exec(s))) return { kind: 'circle', r: +m[2], given: m[1][0] };
  if ((m = /^(.+?)\s*(?:as|to|in)\s*(?:a |an )?(decimal|fraction|percent|percentage|%)$/.exec(s))) return { kind: { d: 'toDecimal', f: 'toFraction', p: 'toPercent', '%': 'toPercent' }[m[2][0]], v: val(m[1]) };
  if ((m = /^round\s*(\d+\.\d+)(?:\s*to\s*(?:the nearest )?(whole(?: number)?|(\d+)\s*(?:decimal places?|places?|dp|d\.p\.)))?$/.exec(s))) return { kind: 'round', v: dec(m[1]), to: m[3] ? +m[3] : 0 };
  return null;
}

// Reads "question = answer" in any of the ways people write it.
export function read(text) {
  const t = tidy(text).toLowerCase().replace(/\s*(?:→|=>|->)\s*/g, ' ; ').replace(/\?+$/, '').trim();
  if (!t) throw new Error('Type a sum and a wrong answer.');
  const done = (p, a) => ({ problem: p, answer: a === undefined || a === '' ? null : typeof a === 'string' ? readAnswer(a, p) : a });
  let m;
  if ((m = /^(.+?)\s*([<>])\s*(.+)$/.exec(t))) { const a = val(m[1].trim()), b = val(m[3].trim()); return done({ kind: 'compare', items: [a, b] }, m[2] === '>' ? a : b); }
  if ((m = /^(\d+)\s*:\s*(\d+)\s*=\s*(\d+)\s*:\s*(\d*)$/.exec(t))) return done({ kind: 'ratio', a: +m[1], b: +m[2], c: +m[3] }, m[4]);
  if ((m = /^(\d+)\s*\+\s*(\d+)\s*=\s*(\d+|_+|\[\]|\?|□)\s*\+\s*(\d+)(?:\s*;\s*(\d+))?$/.exec(t))) return done({ kind: 'blank', a: +m[1], b: +m[2], c: +m[4] }, /\d/.test(m[3]) ? m[3] : m[5]);
  // "3x = 12, x = 9"
  if ((m = /^(.+?)=(.+?)\s*[;,]\s*(?:so\s*)?([a-z])\s*=\s*(.+)$/.exec(t)) || (m = /^(.*?[a-z].*?)=(.+?)\s*;\s*()(.+)$/.exec(t))) {
    const L = parseSym(m[1]), R = parseSym(m[2]), v = m[3] || [...varsOf(L), ...varsOf(R)][0];
    return done({ kind: 'solve', left: raw(L), right: raw(R), v }, m[4]);
  }
  const cut = t.lastIndexOf('='), left = cut < 0 ? t : t.slice(0, cut).trim(), right = cut < 0 ? '' : t.slice(cut + 1).trim();
  const known = readQuestion(left); if (known) return done(known, right);
  // conversions written plainly: 3/8 = 3.8, 0.3 = 1/3, 0.3 = 3%
  if (cut > 0 && /^\d+\/\d+$/.test(left) && /^\d*\.\d+$/.test(right)) return done({ kind: 'toDecimal', v: val(left) }, right);
  if (cut > 0 && /^\d*\.\d+$/.test(left) && /^\d+\/\d+$/.test(right)) return done({ kind: 'toFraction', v: val(left) }, right);
  if (cut > 0 && /^[\d./]+$/.test(left) && /%$/.test(right)) return done({ kind: 'toPercent', v: val(left) }, right);
  if (cut > 0 && /%$/.test(left) && /^[\d.]+$/.test(right)) return done({ kind: 'toDecimal', v: val(left) }, right);
  const letters = /(?<![a-z])[a-z](?![a-z])/.test(left.replace(/sqrt|sin|cos|tan|ln|log/g, ' '));
  if (letters) {
    const L = parseSym(left);
    if (!right) return { problem: { kind: 'simplify', src: raw(L) }, answer: null };
    const R = parseSym(right), p = { kind: 'simplify', src: raw(L) };
    if (matchesSomeMind(p, { k: 'sym', s: right })) return done(p, right);
    return { problem: { kind: 'solve', left: raw(L), right: raw(R), v: [...varsOf(L), ...varsOf(R)][0] }, answer: null };
  }
  const tree = parseCalc(left);
  const src = tree.t === 'val' && tree.v.k === 'frac' ? { t: 'seq', xs: [{ t: 'val', v: int(tree.v.n) }, { t: 'val', v: int(tree.v.d) }], ops: ['÷'] } : tree;
  if (src.t === 'val') throw new Error('Give me a sum, not just a number.');
  return done({ kind: 'calc', src: render(src), tree: src }, right);
}
function matchesSomeMind(p, a) {
  try {
    const base = work(p); if (same(base.answer, a)) return true;
    return [...base.seen].some(id => { try { return same(work(p, { ids: [id] }).answer, a); } catch { return false; } });
  } catch { return false; }
}

// The question as a line of maths (see js/typeset.js for how it is drawn).
export function ask(p) {
  switch (p.kind) {
    case 'calc': case 'simplify': return p.src;
    case 'solve': return `${p.left} = ${p.right}`;
    case 'derive': return `d/dx (${p.src})`;
    case 'compare': return `${p.items.map(show).join(' or ')}: which is bigger`;
    case 'percentOf': return `${show(p.p)}% of ${show(p.n)}`;
    case 'percentChange': return p.by.length === 1 ? `${Math.abs(p.by[0])}% ${p.by[0] < 0 ? 'off' : 'more than'} ${show(p.n)}` : `${show(p.n)} ${p.by.map(b => `${b < 0 ? '-' : '+'} ${Math.abs(b)}%`).join(' ')}`;
    case 'percentBefore': return `${p.p < 0 ? 'After' : 'With'} ${Math.abs(p.p)}% ${p.p < 0 ? 'off' : 'added'} it is ${show(p.n)}. Before`;
    case 'ratio': return `${p.a} : ${p.b} = ${p.c} : []`;
    case 'shareRatio': return `Share ${p.n} in ${p.a} : ${p.b}. The smaller share`;
    case 'workers': return `${p.w} people take ${p.d} days. ${p.w2} people take`;
    case 'blank': return `${p.a} + ${p.b} = [] + ${p.c}`;
    case 'mean': case 'median': case 'mode': case 'range': return `${p.kind} of ${p.xs.join(', ')}`;
    case 'area': case 'perimeter': return `${p.kind} of ${p.w} by ${p.h}`;
    case 'triangle': return `area of triangle ${p.b} by ${p.h}`;
    case 'hypotenuse': return `hypotenuse of ${p.a}, ${p.b}`;
    case 'circle': return `area of circle, ${p.given === 'd' ? 'diameter' : 'radius'} ${p.r}`;
    case 'scaleUp': return `Every side ${p.k} times longer. ${p.dim === 3 ? 'Volume' : 'Area'} grows by`;
    case 'squareUnits': return `${p.n} ${p.from}^2 in ${p.to}^2`;
    case 'toDecimal': return `${show(p.v)} as a decimal`;
    case 'toFraction': return `${show(p.v)} as a fraction`;
    case 'toPercent': return `${show(p.v)} as a percent`;
    case 'round': return `round ${show(p.v)} to ${p.to ? `${p.to} place${p.to > 1 ? 's' : ''}` : 'a whole number'}`;
    case 'slope': return `slope from (${p.x1}, ${p.y1}) to (${p.x2}, ${p.y2})`;
    case 'diceSum': return `chance two dice add to ${p.s}`;
    case 'bothHappen': return `chances ${show(p.a)} and ${show(p.b)}. Both happen`;
    case 'streak': return `${p.n} heads in a row. Next flip is more likely`;
  }
}
export { isNum, likeQ, Q, frac };
