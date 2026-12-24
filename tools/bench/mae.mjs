// Outside check. The engine gets only the question and the final wrong answer from a published set of
// algebra misconceptions (Otero, Druga and Lan, "A Benchmark for Math Misconceptions", MIT licence,
// https://huggingface.co/datasets/nanote/algebra_misconceptions) and has to name the idea behind it.
// Kept: every item that can be typed as one line with one final answer. Pictures and word questions are left out.
// The third column is our matching of the authors' label to this engine's names, done by hand.
import { read } from '../../engine/problem.js';
import { diagnose } from '../../engine/diagnose.js';
import { show } from '../../engine/num.js';

const signs = ['minus-gets-lost', 'minus-sticks-to-the-answer', 'plus-minus-means-plus', 'two-minuses-make-a-plus', 'minus-minus-shrinks'];
export const items = `
MaE03.4 | 9^3-5^4=7 | power-is-times
MaE04.1 | (z-4)^2=z^2-16 | square-each-part
MaE04.2 | (z-4)^2=(z+2)(z-2) | square-each-part
MaE05.1 | 0.04 > 0.5 | more-digits-is-bigger,longer-decimal-is-bigger
MaE05.2 | 0.9 < 0.01 | more-digits-is-bigger,longer-decimal-is-bigger
MaE05.3 | 0.001 > 0.02 | more-digits-is-bigger,longer-decimal-is-bigger
MaE05.4 | 0.2 < 0.03 | more-digits-is-bigger,longer-decimal-is-bigger
MaE08.1 | 4/5+2/3=6/8 | tops-and-bottoms
MaE08.2 | 1/4+2/3=3/7 | tops-and-bottoms
MaE08.3 | 5/12+3/8=8/20 | tops-and-bottoms
MaE08.4 | 8-3/5=5/3 | tops-and-bottoms
MaE09.1 | 1/2+1/4=2/4 | bottoms-matched-tops-forgotten
MaE09.2 | 2/5+1/2=3/10 | bottoms-matched-tops-forgotten
MaE09.3 | 3/5+1/3=4/15 | bottoms-matched-tops-forgotten
MaE09.4 | 3/4+1/2=4/4 | bottoms-matched-tops-forgotten
MaE10.1 | x+1/3=7 -> 2 | -
MaE10.2 | 8 1/3-2/3=4 1/2 | -
MaE10.3 | 6-1 1/4=5 1/4 | zero-minus-n-is-n
MaE10.4 | 1-1/3=1 1/3 | zero-minus-n-is-n
MaE11.1 | 6 2/3-3 1/6=3 1/3 | tops-and-bottoms
MaE11.2 | 4 5/8-1 3/4=3 2/4 | tops-and-bottoms
MaE11.3 | 5 3/8-2 2/3=3 1/5 | tops-and-bottoms
MaE11.4 | 7 2/5-4 7/10=3 5/5 | tops-and-bottoms
MaE12.1 | 4/5*3/4=166 | -
MaE12.2 | 2/3*4/6=132 | -
MaE12.3 | 1/2*3/8=68 | -
MaE12.4 | 2/3*4/6=132 | -
MaE13.1 | 2/3*3=6/9 | whole-times-top-and-bottom
MaE13.2 | 1/4*6=6/24 | whole-times-top-and-bottom
MaE13.3 | 4/5*2=8/10 | whole-times-top-and-bottom
MaE13.4 | 3/8*4=12/32 | whole-times-top-and-bottom
MaE14.3 | (6/10)÷(2/4)=3/2 | -
MaE14.4 | (7/5)÷(3/2)=2/2 | -
MaE15.1 | (2/3)÷(3/8)=9/16 | flipped-the-first
MaE15.2 | (2/5)÷(1/3)=5/6 | flipped-the-first
MaE15.3 | (3/4)÷(1/5)=4/15 | flipped-the-first
MaE15.4 | (5/8)÷(2/3)=16/15 | flipped-the-first
MaE16.1 | 0.8+0.4=.12 | point-is-a-wall
MaE16.2 | 6.7+8.5=14.12 | point-is-a-wall
MaE16.3 | 0.6+0.9=0.15 | point-is-a-wall
MaE16.4 | 0.5+0.8=.13 | point-is-a-wall
MaE17.1 | 60-1.35=59.35 | zero-minus-n-is-n
MaE17.2 | 24.8-2.26=22.66 | zero-minus-n-is-n
MaE17.3 | 4-0.35=4.35 | zero-minus-n-is-n
MaE17.4 | 87-0.31=87.31 | zero-minus-n-is-n
MaE18.1 | -8+6=2 | signs
MaE18.2 | 5+-9=4 | signs
MaE18.3 | 7+-2=-5 | signs
MaE18.4 | 4+-3=7 | signs
MaE19.1 | -6+-8=2 | signs
MaE19.2 | -8+-3=5 | signs
MaE19.3 | -4+-3=7 | signs
MaE19.4 | -2+-5=7 | signs
MaE20.1 | 6.7*3=2.01 | keeps-the-places-in-times
MaE20.2 | 21.8*.4=87.2 | keeps-the-places-in-times
MaE20.3 | 4.35*2.3=100.05 | keeps-the-places-in-times
MaE20.4 | 4.5*0.1=45 | keeps-the-places-in-times
MaE21.1 | 253-179=126 | smaller-from-larger
MaE21.2 | 100-40=140 | zero-minus-n-is-n
MaE21.3 | 241-96=255 | smaller-from-larger
MaE25.4 | (3+4)/2=5 | brackets-ignored
MaE32.4 | -8-3=11 | two-minuses-make-a-plus
MaE33.1 | 13n+196=391 -> -15 | -
MaE33.3 | 16n-215=265 -> 3.125 | crosses-without-changing-sign
MaE34.1 | 5+6*10=110 | left-to-right-always
MaE34.2 | 17-3*5=70 | left-to-right-always
MaE55.1 | 2x+x=24 -> 2 | -
`.trim().split('\n').map(l => { const [id, text, gold] = l.split('|').map(s => s.trim()); return { id, text, gold: gold === 'signs' ? signs : gold.split(',') }; });

export function score() {
  const rows = items.map(it => {
    let top = 'unread', p = 0;
    try { const { problem, answer } = read(it.text), d = diagnose(problem, answer); top = d.best.exact && d.best.mind.ids.length ? d.ideas[0].id : 'none'; p = d.ideas[0]?.p || 0; if (d.isRight) top = 'RIGHT ' + show(d.right); } catch (e) { top = 'unread: ' + e.message; }
    return { ...it, top, p, hit: it.gold.includes(top) };
  });
  return { rows, hits: rows.filter(r => r.hit).length, named: rows.filter(r => !/^(none|unread|RIGHT)/.test(r.top)).length, of: rows.length };
}
if (globalThis.process?.argv?.[1] === new URL(import.meta.url).pathname) {
  const s = score();
  for (const r of s.rows) console.log(r.hit ? 'yes' : ' no', r.id.padEnd(9), r.text.padEnd(28), r.top, r.hit ? '' : `(want ${r.gold.join(' or ')})`);
  console.log(`\nNamed the same idea on ${s.hits} of ${s.of}. Named some idea on ${s.named}.`);
}
