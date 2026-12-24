// Plays the real thing and photographs it for the pages around the map. Nothing in them is mocked.
// Needs Playwright and a local server: npm run serve, then: node tools/pictures.mjs [http://localhost:8080/]
import { createRequire } from 'node:module';
import { writeFileSync } from 'node:fs';
const require = createRequire(import.meta.url), { chromium } = require('playwright');
const base = process.argv[2] || 'http://localhost:8080/', out = new URL('../start/', import.meta.url).pathname;
const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const lab = await (await b.newContext()).newPage();
const webp = async (png, w, q, name) => { const r = await lab.evaluate(async ([src, w, q]) => { const i = new Image(); i.src = `data:image/png;base64,${src}`; await i.decode(); const c = document.createElement('canvas'); c.width = w; c.height = Math.round(i.height * w / i.width); const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(i, 0, 0, c.width, c.height); return [c.toDataURL('image/webp', q).split(',')[1], c.width, c.height]; }, [png.toString('base64'), w, q]); writeFileSync(out + name, Buffer.from(r[0], 'base64')); console.log(name, r[1], r[2], Math.round(r[0].length * 0.75 / 1024) + ' KB'); };
const HIDE = '#amogh-signature,amogh-signature,.keys,[data-amogh]{visibility:hidden!important}';
async function visit(phone, hash, act, shots) {
  const c = await b.newContext(phone ? { viewport: { width: 390, height: 740 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true } : { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1.25 }), p = await c.newPage(); await p.route('**/signature.js', r => r.abort());
  p.on('pageerror', e => console.log('ERROR', hash, e.message)); await p.goto(`${base}play.html${hash}`); await p.waitForFunction(() => document.documentElement.dataset.ready, null, { timeout: 60000 }); await p.addStyleTag({ content: HIDE }); await p.waitForTimeout(900);
  const snap = async (name, clip) => { if (hash !== '#lines' && hash !== '#pile') await p.evaluate(() => scrollTo({ top: 0, behavior: 'instant' })); await p.waitForTimeout(150); const png = await p.screenshot({ clip: clip || (phone ? { x: 0, y: 0, width: 390, height: 740 } : { x: 0, y: 0, width: 1440, height: 860 }) }); await webp(png, phone ? 640 : 1440, 0.8, `${name}${phone ? '-p' : ''}.webp`); }; await act(p, snap, phone); await c.close();
}
const chip = (p, t) => p.locator(`#page .chip[aria-label="Answer ${t}"]`).click(), go = p => p.locator('#page .acts .go:not(.quiet)').click();
const jobs = [
  ['', async (p, snap) => { await snap('see-1'); await chip(p, '2/5'); await p.waitForTimeout(6000); await snap('see-2'); await go(p); await p.waitForTimeout(2200); await chip(p, '4/6'); await p.waitForTimeout(5200); await snap('see-3'); }],
  ['#wall', async (p, snap, phone) => { await p.waitForTimeout(1500); await p.addStyleTag({ content: '.zoom{visibility:hidden}' }); await snap('on-map', phone ? null : { x: 0, y: 0, width: 1440, height: 900 }); }],
  ['#science', async (p, snap, phone) => { await p.waitForTimeout(3500); await p.locator('#page .chip.words').first().click(); await p.waitForTimeout(8200); await snap('on-science', phone ? null : { x: 0, y: 0, width: 1440, height: 900 }); }],
  ['#lines', async (p, snap, phone) => { await p.waitForTimeout(600); const r = await p.locator('#lines').boundingBox(); await snap('on-lines', phone ? null : { x: 0, y: r.y + 40, width: 1440, height: 900 - Math.max(0, r.y) - 0 }); }],
  ['#pile', async (p, snap, phone) => { await p.locator('#sort').click(); await p.waitForTimeout(2600); await p.evaluate(() => document.querySelector('#pile').scrollIntoView({ behavior: 'instant' })); await p.waitForTimeout(400); await snap('on-pile', phone ? null : { x: 0, y: 0, width: 1440, height: 900 }); }],
  [`#${encodeURIComponent('(x+3)^2 = x^2 + 9')}`, async (p, snap, phone) => { await p.waitForTimeout(6500); await snap('on-sum', phone ? null : { x: 0, y: 0, width: 1440, height: 900 }); }],
];
const only = process.argv[3]; for (const [h, act] of jobs) if (!only || h.startsWith(only)) await Promise.all([visit(false, h, act), visit(true, h, act)]);
await b.close();
