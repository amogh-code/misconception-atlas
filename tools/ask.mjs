// node tools/ask.mjs "1/2 + 1/3 = 2/5"
import { read, ask } from '../engine/problem.js';
import { diagnose } from '../engine/diagnose.js';
import { reality } from '../engine/check.js';
import { predict } from '../engine/play.js';
import { show } from '../engine/num.js';
const text = process.argv.slice(2).join(' ');
if (!text) { console.log('Try: node tools/ask.mjs "1/2 + 1/3 = 2/5"'); process.exit(1); }
const { problem, answer } = read(text);
if (!answer) { console.log(`${ask(problem)}. Add the wrong answer after an equals sign.`); process.exit(1); }
const d = diagnose(problem, answer);
if (d.isRight) { console.log('That is right.'); process.exit(0); }
if (!d.best.exact) { console.log(d.best.slip ? `Probably a slip: the student ${d.best.slip.how}.` : 'Nothing on the map leads there.'); process.exit(0); }
for (const i of d.ideas.slice(0, 3)) console.log(`${(i.p * 100).toFixed(0).padStart(3)}%  ${i.rule ? `${i.rule.name}: "${i.rule.says}"` : i.id}`);
console.log('\nThe working:'); for (const s of d.best.steps) console.log(`  ${s.wrong ? '✗' : ' '} ${s.s}`);
console.log(`    ${show(answer)}`);
const c = reality(problem, answer); if (c) console.log(`\n${c.say}`);
const n = predict(d.ideas[0].id, [problem]); if (n) console.log(`\nAsk next: ${ask(n.p)}\nI expect: ${show(n.says)}`);
