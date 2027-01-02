import * as esbuild from 'esbuild';
import fs from 'node:fs';
const OUT = 'Neon Drive.html';
const inline = { name: 'inline', setup(b) { b.onEnd(r => {
  if (r.errors.length) return;
  const js = r.outputFiles[0].text.replace(/<\/script/g, '<\\/script');
  const css = fs.readFileSync('src/style.css', 'utf8');
  const html = fs.readFileSync('src/index.html', 'utf8').replace('/*CSS*/', () => css).replace('/*JS*/', () => js);
  fs.writeFileSync(OUT, html); fs.writeFileSync('index.html', html); // index.html is what GitHub Pages serves
  console.log(`${OUT} ${(html.length / 1024).toFixed(0)} KB`);
}); } };
const assets = { name: 'assets', setup(b) { b.onResolve({ filter: /^assets:pack$/ }, () => ({ path: 'pack', namespace: 'assets' })); b.onLoad({ filter: /.*/, namespace: 'assets' }, () => { const img = {}; for (const f of fs.readdirSync('assets')) if (f.endsWith('.webp')) img[f.slice(0, -5)] = 'data:image/webp;base64,' + fs.readFileSync('assets/' + f, 'base64'); const sfx = {}; for (const f of fs.readdirSync('assets/sfx')) sfx[f.slice(0, -4)] = fs.readFileSync('assets/sfx/' + f, 'base64'); return { contents: JSON.stringify({ img, sfx, models: JSON.parse(fs.readFileSync('assets/models.json', 'utf8')), bin: fs.readFileSync('assets/models.bin', 'base64') }), loader: 'json' }; }); } };
const opt = { entryPoints: ['src/main.js'], bundle: true, minify: !process.argv.includes('--watch'), write: false, format: 'iife', target: 'es2022', loader: { '.woff': 'dataurl' }, plugins: [assets, inline], legalComments: 'none' };
if (process.argv.includes('--watch')) await (await esbuild.context(opt)).watch(); else await esbuild.build(opt);
