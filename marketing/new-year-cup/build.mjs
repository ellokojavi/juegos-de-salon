// The New Year's cup images (U-40): card.html photographed at double into output/, post (1080×1350) and story
// (1080×1920), in Spanish and English.   node marketing/new-year-cup/build.mjs
import { execFileSync } from 'node:child_process';
import { createServer } from 'node:http';
import { mkdtempSync, readFileSync, existsSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname, extname, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
import { launch } from '../../tools/e2e/cdp.mjs';
const HERE = dirname(fileURLToPath(import.meta.url)), ROOT = join(HERE, '../..');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.png': 'image/png', '.woff2': 'font/woff2', '.svg': 'image/svg+xml' };
const server = createServer((req, res) => {
  const p = normalize(join(ROOT, decodeURIComponent(new URL(req.url, 'http://x').pathname)));
  if (!p.startsWith(ROOT) || !existsSync(p) || !statSync(p).isFile()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'content-type': TYPES[extname(p)] || 'application/octet-stream' }); res.end(readFileSync(p));
});
await new Promise(ok => server.listen(0, '127.0.0.1', ok));
const tmp = mkdtempSync(join(tmpdir(), 'new-year-cup-'));
for (const [format, height] of [['post', 675], ['story', 960]]) {
  const b = await launch({ dir: `${tmp}/${format}`, out: tmp, width: 540, height, ownSite: true });
  for (const lang of ['es', 'en']) {
    await b.go(`http://127.0.0.1:${server.address().port}/marketing/new-year-cup/card.html?format=${format}&lang=${lang}`, 500);
    if (!(await b.until('window.ready', 8000))) throw new Error('card.html did not draw');
    if (await b.evaluate('innerWidth !== 540 || document.body.scrollHeight > innerHeight || document.body.scrollWidth > innerWidth')) throw new Error(`${format} ${lang}: something does not fit`);
    await b.shot(`${format}-${lang}`);
    const jpg = join(HERE, 'output', `new-year-cup-${format}-${lang}.jpg`);
    execFileSync('sips', ['-s', 'format', 'jpeg', '-s', 'formatOptions', '88', '-z', String(height * 2), '1080', `${tmp}/${format}-${lang}.png`, '--out', jpg], { stdio: 'ignore' });
    console.log(`✓ ${jpg}`);
  }
  b.close();
}
server.close();
process.exit(0);
