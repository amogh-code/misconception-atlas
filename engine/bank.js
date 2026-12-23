// Questions to ask. The first list is what the mind reader picks from; every wrong turn shows up in at least two.
import { read, same } from './problem.js';
import { int, dec, frac } from './num.js';
import { minds } from './diagnose.js';

const typed = `
52-38 | 81-47 | 403-128 | 4003-1287 | 700-254 | 60-23 | 805-37 | 90-40 | 746-30 | 652-138 | 874-326
57+68 | 38+45 | 267+158 | 123+45 | 1250+36
23*14 | 36*7 | 47*6 | 105*4 | 208*3 | 63*12
4÷8 | 3÷12 | 7÷2 | 17÷5 | 305÷5 | 816÷4 | 12÷0 | 5÷0
3+4*2 | 10-2*3 | 2+6*5 | 8-3+2 | 10-4+3 | 12÷3*2 | 24÷4*2 | 5*(2+3) | 3*(4+6) | 2*3^2 | 5*2^2
-3-5 | -7-2 | -3+5 | -8+3 | 3-8 | 2-9 | 4-(-3) | 6-(-2) | -3-(-5) | 5+(-2) | -4*(-3) | -6*2 | -3^2 | (-5)^2 | -5*3
1/2+1/3 | 3/4+1/2 | 2/5+1/3 | 5/6-1/4 | 7/8-1/3 | 2/7*3/7 | 2/5*3/4 | 2/3*4 | 3/8*2 | 6÷1/2 | 3/4÷2/5 | 1/2÷1/4 | 6/7÷2/7 | 2 1/2*3 1/3 | 5 1/4-2 3/4 | 6-1 1/4 | 1-1/3
0.3*0.2 | 0.4*0.2 | 0.25+0.5 | 1.3+0.45 | 0.7+0.15 | 3.5*10 | 0.25*10 | 4.6*10 | 0.6*0.1 | 24.8-2.26 | 60-1.35 | 9-0.42
2^3 | 5^2 | 3^4 | 7^0 | 5^0 | 2^-1 | 3^-2 | 9^(1/2) | 16^(1/2) | sqrt(16) | sqrt(36) | sqrt(9+16) | sqrt(64+36)
20% of 80 | 25% of 60 | 5% of 200 | 20% off 50 | 30% off 200 | 100+10%-10% | 200+50%-50%
1/8 as a decimal | 3/8 as a decimal | 3/4 as a decimal | 1/5 as a decimal | 5% as a decimal | 7% as a decimal | 0.3 as a fraction | 0.7 as a fraction | 0.3 as a percent | 0.125 as a percent | 3/5 as a percent | 7/20 as a percent
round 2.748 to 1 place | round 3.4467 to 2 places | round 6.45 to the nearest whole | round 4.8 to the nearest whole | round 0.379 to 2 places
2:3=6:? | 4:5=12:? | 3:7=9:? | 30 in 2:3 | 45 in 4:5
mean of 4, 0, 8 | mean of 0, 6, 9 | mean of 3, 5, 10 | median of 3, 9, 1, 7, 5 | median of 8, 2, 6 | mode of 4, 4, 4, 7, 9 | mode of 2, 5, 5, 8 | range of 3, 9, 15 | range of 12, 5, 8
area of 3 by 5 | area of 7 by 4 | perimeter of 6 by 4 | perimeter of 8 by 3 | triangle 6 by 8 | triangle 10 by 3 | hypotenuse 3, 4 | hypotenuse 6, 8 | circle radius 3 | circle diameter 10
8+4=?+5 | 7+6=?+9 | 5+9=?+3
3x+2 | 5+2a | x+x | n+n+n | x*x | a*a | 3x-x | 5y-y | n+n | 2(x+3) | 4(a-5) | 5-(x-2) | 7-(a+3) | (x+3)^2 | (a-4)^2 | (x+2)(x+5) | (a+3)(a+4) | x^2*x^3 | a^4*a^2 | (x^2)^3 | (a^3)^4 | (2x)^3 | (3a)^2 | x^8/x^2 | a^6/a^3 | (x+6)/6 | (2x+5)/5
x+5=12 | x-4=9 | 3x=12 | 5x=30 | 4x=2 | 6x=3 | 2x+6=10 | 3x+9=21 | -2x=8 | -3x=15 | x/4=8 | x/3=6 | x^2=9 | x^2=16 | x^2=5x | x^2=7x | (x-2)(x+3)=0 | (x-5)(x+1)=0
d/dx x^3 | d/dx e^x | d/dx 2^x | d/dx x^2+5 | d/dx 4x^3+7 | d/dx x^2*sin(x) | d/dx x^3*e^x | d/dx sin(x)/x | d/dx x^2/cos(x) | d/dx sin(3x) | d/dx (2x+1)^3 | d/dx x^-2 | d/dx x^-3
`.split(/[|\n]/).map(s => s.trim()).filter(Boolean);

const D = s => dec(s), F = (a, b) => frac(a, b);
const given = [
  ...[['0.45', '0.6'], ['0.375', '0.4'], ['0.8', '0.75'], ['0.3', '0.285'], ['0.6', '0.65'], ['0.04', '0.5'], ['0.3', '0.07']].map(x => ({ kind: 'compare', items: x.map(D) })),
  ...[[-8, -3], [-12, -5]].map(x => ({ kind: 'compare', items: x.map(int) })),
  ...[[[1, 3], [1, 8]], [[1, 2], [1, 5]], [[3, 4], [5, 9]], [[2, 3], [7, 12]], [[5, 6], [7, 8]], [[2, 3], [7, 9]], [[1, 2], [3, 5]]].map(x => ({ kind: 'compare', items: x.map(y => F(...y)) })),
  { kind: 'percentBefore', p: -20, n: int(80) }, { kind: 'percentBefore', p: 25, n: int(100) },
  { kind: 'workers', w: 3, d: 6, w2: 9 }, { kind: 'workers', w: 4, d: 10, w2: 8 },
  { kind: 'scaleUp', k: 2, dim: 2 }, { kind: 'scaleUp', k: 3, dim: 2 }, { kind: 'scaleUp', k: 2, dim: 3 }, { kind: 'scaleUp', k: 10, dim: 2 },
  { kind: 'squareUnits', n: 1, k: 100, from: 'm', to: 'cm' }, { kind: 'squareUnits', n: 3, k: 10, from: 'cm', to: 'mm' },
  { kind: 'slope', x1: 1, y1: 2, x2: 3, y2: 8 }, { kind: 'slope', x1: 0, y1: 1, x2: 4, y2: 3 },
  { kind: 'diceSum', s: 7 }, { kind: 'diceSum', s: 2 }, { kind: 'bothHappen', a: F(1, 2), b: F(1, 4) }, { kind: 'bothHappen', a: F(1, 6), b: F(1, 6) },
  { kind: 'streak', n: 5 }, { kind: 'streak', n: 9 },
];

export const bank = [...typed.map(t => { const r = read(t); return r.problem; }), ...given];

// Which questions can show up a given wrong turn on its own.
let index;
export function questionsFor(id) {
  if (!index) { index = {}; bank.forEach((p, i) => { p.mindsHere ??= minds(p, { pairs: false }); for (const m of p.mindsHere) if (m.mind.ids.length === 1 && !m.mind.only && !same(m.answer, p.mindsHere[0].answer)) (index[m.mind.ids[0]] ??= []).push(i); }); }
  return (index[id] || []).map(i => bank[i]);
}
