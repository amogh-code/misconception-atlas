// Opens every page at six sizes and checks what a visitor would trip over: anything off the side, a picture
// that never arrived, a control that something else covers, a button too small for a thumb, an error.
// Needs Playwright and a local server: npm run serve, then: node test/pages.mjs [address]
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright'), base = process.argv[2] || 'http://localhost:8080/', only = process.argv[3];
const sizes = [[1440, 900], [1280, 680], [820, 1180, 1], [390, 844, 1], [360, 640, 1], [320, 568, 1]], pages = ['index', 'product', 'about', 'made', 'play'].filter(p => !only || p === only);
const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }); let bad = 0, n = 0;
const look = touch => {
  const out = { covered: [], small: [], wide: [], blank: [] }; let count = 0; document.documentElement.style.scrollBehavior = 'auto';
  return (async () => {
    for (const e of document.querySelectorAll('a,button,input,summary,textarea')) {
      if (!e.checkVisibility({ visibilityProperty: true }) || e.disabled || e.closest('dialog:not([open])')) continue; e.scrollIntoView({ block: 'center', inline: 'center', behavior: 'instant' }); await new Promise(requestAnimationFrame); await new Promise(requestAnimationFrame); const r = e.getClientRects()[0]; if (!r?.width) continue; count++;
      const h = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2), name = `${e.id || e.className || e.tagName}:${(e.textContent || '').trim().slice(0, 24)}`; if (!h || !(e === h || e.contains(h) || h.contains(e) && h.tagName === 'LABEL')) out.covered.push(`${name} by ${h ? `${h.tagName}.${h.className?.baseVal ?? h.className}` : 'nothing'}`);
      if (touch && Math.max(e.getBoundingClientRect().height, e.firstElementChild?.getBoundingClientRect().height || 0) < 43.5 && !e.closest('small,#sources,.src2')) out.small.push(`${name} ${Math.round(r.height)}`);
    }
    for (const i of document.images) if (i.checkVisibility() && i.getAttribute('src') && !i.naturalWidth) out.blank.push(i.getAttribute('src'));
    if (document.documentElement.scrollWidth > screen.width) out.wide.push(document.documentElement.scrollWidth); return { count, out };
  })();
};
await Promise.all(sizes.map(async ([width, height, touch]) => { const c = await b.newContext({ viewport: { width, height }, screen: { width, height }, isMobile: !!touch, hasTouch: !!touch, reducedMotion: 'reduce' }); for (const page of pages) { const p = await c.newPage(), errors = []; p.on('pageerror', e => errors.push(e.message)); p.on('console', m => m.type() === 'error' && errors.push(m.text())); await p.goto(`${base}${page}.html`); if (page === 'play') await p.waitForFunction(() => document.documentElement.dataset.ready, null, { timeout: 60000 }); await p.waitForTimeout(900); if (page === 'made') { await p.locator('#run').click(); await p.waitForTimeout(700); }
  const { count, out } = await p.evaluate(look, !!touch); n += count; const said = [...Object.entries(out).filter(([, v]) => v.length).map(([k, v]) => `${k}: ${v.slice(0, 8).join(' | ')}`), ...errors.map(e => `error: ${e}`)]; bad += said.length; console.log(`${said.length ? 'NO ' : 'ok '} ${page.padEnd(8)} ${width}x${height}  ${count} controls${said.length ? `\n    ${said.join('\n    ')}` : ''}`); await p.close(); } await c.close(); }));
await b.close(); console.log(`\n${n} controls tried, ${bad} problems.`); process.exitCode = bad ? 1 : 0;
