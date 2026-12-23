// Whole-number arithmetic done the way it is done on paper: column by column.
const digits = n => [...String(n)].reverse().map(Number);
const number = ds => Number([...ds].reverse().join('')) || 0;

export function addWhole(a, b, T) {
  if (a < 10 && b < 10) return a + b;
  if (a < 10 && b < 100 && (b % 10) + a < 10 || b < 10 && a < 100 && (a % 10) + b < 10) return a + b;
  let A = digits(a), B = digits(b); const wrong = [], carries = [];
  if (A.length !== B.length && T.fork({ 'lined-up-left': 1 })) { const n = Math.max(A.length, B.length); while (A.length < n) A.unshift(null); while (B.length < n) B.unshift(null); wrong.push(0); }
  const n = Math.max(A.length, B.length), out = []; let carry = 0;
  for (let i = 0; i < n; i++) {
    const s = (A[i] ?? 0) + (B[i] ?? 0) + carry; carry = 0;
    if (s > 9 && i < n - 1) {
      const f = T.fork({ 'carry-dropped': 1, 'carry-written-down': 1, 'carry-swapped': s % 10 !== Math.floor(s / 10) });
      if (f) wrong.push(i);
      if (f === 'carry-dropped') out.push(String(s % 10));
      else if (f === 'carry-written-down') out.push(String(s));
      else if (f === 'carry-swapped') { out.push(String(Math.floor(s / 10))); carry = s % 10; carries.push([i + 1, carry]); }
      else { out.push(String(s % 10)); carry = Math.floor(s / 10); carries.push([i + 1, carry]); }
    } else out.push(String(s));
  }
  T.column = { op: '+', a: A, b: B, carries, cells: out, wrong };
  return Number([...out].reverse().join(''));
}

export function subWhole(a, b, T) {
  if (a < 20 || (b < 10 && a % 10 >= b && a < 100)) return a - b;
  const top = digits(a), was = [...top], bot = digits(b), out = [], wrong = [], crossed = [], tens = [];
  for (let i = 0; i < top.length; i++) {
    if (i >= bot.length) {
      if (T.fork({ 'stops-when-bottom-runs-out': top[i] > 0 })) { wrong.push(i); break; }
      out.push(top[i]); continue;
    }
    const t = top[i], d = bot[i];
    if (d === 0 && t > 0 && T.fork({ 'minus-zero-is-zero': 1 })) { out.push(0); wrong.push(i); continue; }
    if (t >= d) { out.push(t - d); continue; }
    const f = T.fork({ 'smaller-from-larger': 1, 'zero-minus-n-is-n': was[i] === 0 && t === 0, 'zero-minus-n-is-zero': was[i] === 0 && t === 0 });
    if (f) { out.push(f === 'zero-minus-n-is-zero' ? 0 : d - t); wrong.push(i); continue; }
    const zero = top[i + 1] === 0, far = top.length - 1;
    const g = T.fork({ 'borrow-never-paid': 1, 'borrow-jumps-the-zero': zero, 'borrow-turns-zero-to-nine': zero && i + 2 < top.length, 'borrow-always-from-left': i + 1 < far && !zero });
    if (g) wrong.push(i + 1 < top.length ? i + 1 : i);
    const pay = j => { if (j < top.length) { top[j] -= 1; crossed.push([j, top[j]]); } };
    if (g === 'borrow-jumps-the-zero') { let j = i + 1; while (top[j] === 0) j++; pay(j); }
    else if (g === 'borrow-turns-zero-to-nine') { top[i + 1] = 9; crossed.push([i + 1, 9]); }
    else if (g === 'borrow-always-from-left') pay(far);
    else if (!g) { let j = i + 1; while (top[j] === 0) { top[j] = 9; crossed.push([j, 9]); j++; } pay(j); }
    tens.push(i);
    out.push(t + 10 - d);
  }
  T.column = { op: '-', a: was, b: bot, crossed, tens, cells: out.map(String), wrong };
  return number(out.map(x => Math.max(0, x)));
}

function timesDigit(ds, d, T) {
  let carry = 0; const out = [];
  ds.forEach((x, i) => {
    let p;
    if ((x === 0 || d === 0) && x + d > 0 && T.fork({ 'times-zero-keeps-it': 1 })) p = Math.max(x, d) + carry;
    else if (carry && x > 0) {
      const f = T.fork({ 'carry-added-before-times': 1, 'carry-forgotten-in-times': 1 });
      p = f === 'carry-added-before-times' ? (x + carry) * d : f ? x * d : x * d + carry;
    } else p = x * d + carry;
    if (i < ds.length - 1) { out.push(p % 10); carry = Math.floor(p / 10); } else out.push(...digits(p));
  });
  return number(out);
}

export function mulWhole(a, b, T) {
  if (a <= 12 && b <= 12) { if ((a === 0) !== (b === 0) && T.fork({ 'times-zero-keeps-it': 1 })) return a + b; return a * b; }
  if (a % 10 === 0 && a < 1000 && b < 10 || b % 10 === 0 && b < 1000 && a < 10) return a * b;
  if (a < b && String(a).length <= String(b).length) [a, b] = [b, a];
  const A = digits(a), B = digits(b);
  if (B.length === 1) return timesDigit(A, B[0], T);
  if (A.length === 2 && B.length === 2 && A[0] && B[0] && T.fork({ 'only-matching-digits-times': 1 })) return A[1] * B[1] * 100 + A[0] * B[0];
  const parts = B.map(d => timesDigit(A, d, T));
  if (T.fork({ 'no-placeholder-zero': 1 })) { T.line(parts.join(' + ')); return parts.reduce((s, p) => s + p, 0); }
  T.line(parts.map((p, i) => p * 10 ** i).filter(Boolean).join(' + '));
  return parts.reduce((s, p, i) => s + p * 10 ** i, 0);
}
