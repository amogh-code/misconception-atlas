// The real engine, slowed down: four heads, one sum.
import { $, el } from './kit.js';
import { typeset } from './typeset.js';
import { read } from '../engine/problem.js';
import { minds } from '../engine/diagnose.js';
import { show } from '../engine/num.js';
import { rules } from '../engine/rules.js';
import { sources } from '../data/fixes.mjs';

const all = minds(read('1/2 + 1/3').problem, { pairs: false }).filter(m => !m.mind.only), cards = all.map(m => { const id = m.mind.ids[0]; return el('div', { class: 'mind', html: `<b>${typeset(`1/2 + 1/3 = ${show(m.answer)}`)}</b><span>${id ? rules[id].says : 'Makes the bottoms match first. This one is right.'}</span>` }); });
$('#minds').append(...cards);
for (const a of [...new Set(all.map(m => show(m.answer)))].sort()) $('#answers').append(el('button', { class: 'chip', 'data-touch': '', 'aria-pressed': 'false', 'aria-label': `Who answers ${a}?`, html: typeset(a), onclick: e => { const again = e.currentTarget.getAttribute('aria-pressed') === 'true'; for (const b of $('#answers').children) b.setAttribute('aria-pressed', 'false'); e.currentTarget.setAttribute('aria-pressed', String(!again)); cards.forEach((c, i) => { const hit = show(all[i].answer) === a; c.classList.toggle('hit', !again && hit); c.classList.toggle('off', !again && !hit); }); } }));
$('#sources').append(...sources.map(([t, u]) => el('li', {}, el('a', { href: u, target: '_blank', rel: 'noopener' }, t))));
