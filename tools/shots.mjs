// node tools/shots.mjs <outDir> [spots e.g. 0,1,2] [WxH] [spp] [js to eval before each]
import { chromium } from 'playwright-core'; import fs from 'node:fs'; import path from 'node:path'; import { pathToFileURL } from 'node:url';
const [out, spots = '0', size = '1280x720', spp = '10', pre = ''] = process.argv.slice(2); fs.mkdirSync(out, { recursive: true }); const [w, h] = size.split('x').map(Number);
const b = await chromium.launch({ channel: 'chrome', headless: true, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader=false'] });
const p = await b.newPage({ viewport: { width: +w, height: +h } }); let n = 0; p.on('console', m => { if (['error', 'warning'].includes(m.type()) && n++ < 12) console.log(m.type(), m.text().slice(0, 1800)); }); p.on('pageerror', e => console.log('PAGEERR', e.stack.slice(0, 900)));
const t0 = Date.now(); await p.goto(pathToFileURL(path.resolve('Neon Drive.html')).href + '?mute&fixed'); await p.waitForFunction('window.__ready', null, { timeout: 50000 }).catch(() => console.log('not ready')); console.log('ready', Date.now() - t0, await p.evaluate(() => { const g = __nd.r.getContext(), e = g.getExtension('WEBGL_debug_renderer_info'); return g.getParameter(e.UNMASKED_RENDERER_WEBGL); }));
await p.evaluate(() => { __nd.S.hold = true; });
const names = process.env.NAMED ? await p.evaluate(() => __nd.api.SPOTS.map((q, i) => `${i + 1} ${q.name}`)) : [];
for (const s of spots.split(',')) { const t = Date.now(); const u = await p.evaluate(async ([s, w, h, spp, pre]) => { __nd.goto(+s, true); if (pre) await eval(pre); const c = await __nd.shot({ spot: true, size: ['', w, h], spp }); return c.toDataURL('image/jpeg', .95); }, [s, w, h, +spp, pre]); fs.writeFileSync(path.join(out, `${names[s] || 's' + s}.jpg`), Buffer.from(u.split(',')[1], 'base64')); console.log('spot', s, Date.now() - t, 'ms'); }
await b.close();
