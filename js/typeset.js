// Sets a line of maths: stacked fractions, powers, roots, proper minus and times signs.
import { esc } from './kit.js';
const FN = /^(sin|cos|tan|ln|log)/, GLUE = { '*': '×', '-': '−', '÷': '÷', '+': '+', '=': '=', ':': ':', '→': '→' };
const frac = (a, b) => `<span class="fr"><i>${a}</i><i>${b}</i></span>`;

export function typeset(s) {
  s = String(s); let i = 0;
  const group = close => { // returns html up to the matching bracket
    const out = [];
    const push = (html, bare, kind = 'atom') => out.push({ html, bare: bare ?? html, kind });
    while (i < s.length) {
      const c = s[i], rest = s.slice(i); let m;
      if (c === close) { i++; break; }
      if (rest.startsWith('d/dx')) { i += 4; push(frac('d', 'dx')); continue; }
      if (c === '√') { i++; let inner; if (s[i] === '(') { i++; inner = group(')'); } else { const n = /^[\w.]+/.exec(s.slice(i))?.[0] || ''; i += n.length; inner = esc(n); } push(`<span class="rt"><svg viewBox="0 0 10 20" preserveAspectRatio="none"><path d="M0 12l2.500-1.500L6 19 9.500 1"/></svg><b>${inner}</b></span>`); continue; }
      if (c === '(') { i++; const g = group(')'); push(`(${g})`, g); continue; }
      if (c === '[' && s[i + 1] === ']') { i += 2; push('<span class="bx"></span>'); continue; }
      if (c === '^') { i++; let e; if (s[i] === '(') { i++; e = group(')'); } else { m = /^-?[\w.]+?(?=[a-z]|\b|$)/i.exec(s.slice(i)); const n = /^-?\d+/.exec(s.slice(i))?.[0] || s[i] || ''; i += n.length; e = esc(n.replace('-', '−')); } const p = out.pop() || { html: '', bare: '' }; out.push({ html: `${p.html}<sup>${e}</sup>`, bare: `${p.html}<sup>${e}</sup>`, kind: 'atom' }); continue; }
      if (c === '/') {
        i++; let top = out.pop() || { bare: '' }; const pre = [];
        while (out.length && out[out.length - 1].kind === 'gap' && out.length > 1 && out[out.length - 2].kind === 'fn') { pre.unshift(out.pop()); pre.unshift(out.pop()); }
        const upper = pre.map(p => p.html).join('') + top.bare; let low;
        if (s[i] === '(') { i++; low = group(')'); } else { const n = /^(\d+(?:\.\d+)?|[a-zπ])(?:\^\d+)?/i.exec(s.slice(i))?.[0] || ''; i += n.length; low = esc(n).replace(/\^(\d+)/, '<sup>$1</sup>'); }
        push(frac(upper, low)); continue;
      }
      if ((m = FN.exec(rest))) { i += m[0].length; push(m[0], m[0], 'fn'); continue; }
      if ((m = /^\d+(\.\d+)?|^\.\d+/.exec(rest))) { i += m[0].length; push(m[0]); continue; }
      if (c === '-' && (!out.length || /[(=]\s*$/.test(out.map(o => o.html).join('')) || out[out.length - 1].kind === 'op')) { i++; push('−', '−', 'op'); continue; }
      if (GLUE[c]) { i++; push(GLUE[c], GLUE[c], 'op'); continue; }
      if (c === ' ') { i++; push(' ', ' ', 'gap'); continue; }
      if ((m = /^[a-z]{2,}/i.exec(rest))) { i += m[0].length; push(esc(m[0]), null, 'word'); continue; }
      i++; push(esc(c));
    }
    return out.map(o => o.html).join('');
  };
  return group(null);
}
// the same, but for speech and labels
export const plain = s => String(s).replace(/\*/g, '×').replace(/-/g, '−').replace(/\^\(?(−?\d+)\)?/g, (m, d) => [...d].map(c => (c === '−' ? '⁻' : '⁰¹²³⁴⁵⁶⁷⁸⁹'[c])).join('')).replace(/\[\]/g, '□');
