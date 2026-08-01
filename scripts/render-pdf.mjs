/**
 * dist/print/ -> out/opz-zine-pages-a5.pdf
 *
 * Serves the built site over a throwaway localhost server (file:// breaks
 * Astro's absolute asset paths), loads /print in headless Chromium, checks
 * that no page has overflowed its box, then prints to PDF at the CSS page
 * size.
 *
 * The overflow check is the thing worth keeping. The original ReportLab
 * engine measured every block and could tell you "page 8 ran 3mm long"; CSS
 * silently clips instead. Without this, a lesson that grows by one sentence
 * loses its LEVEL UP line and you find out on paper.
 */
import { createServer } from 'node:http';
import { readFile, mkdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { extname, join, normalize } from 'node:path';
import { chromium } from 'playwright';

const DIST = new URL('../dist/', import.meta.url).pathname;
const OUT = new URL('../out/', import.meta.url).pathname;
const TARGET = join(OUT, 'opz-zine-pages-a5.pdf');

const MIME = {
  '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript',
  '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.png': 'image/png',
  '.json': 'application/json',
};

function serve(root) {
  const server = createServer(async (req, res) => {
    try {
      let p = normalize(decodeURIComponent(req.url.split('?')[0]));
      if (p.endsWith('/')) p += 'index.html';
      let file = join(root, p);
      if (!existsSync(file) && existsSync(join(root, p, 'index.html'))) {
        file = join(root, p, 'index.html');
      }
      const body = await readFile(file);
      res.writeHead(200, { 'content-type': MIME[extname(file)] ?? 'application/octet-stream' });
      res.end(body);
    } catch {
      res.writeHead(404).end('not found');
    }
  });
  return new Promise((resolve) => {
    server.listen(0, '127.0.0.1', () => resolve({ server, port: server.address().port }));
  });
}

if (!existsSync(DIST)) {
  console.error('dist/ not found — run `npm run build` first.');
  process.exit(1);
}
await mkdir(OUT, { recursive: true });

const { server, port } = await serve(DIST);
const browser = await chromium.launch();
const page = await browser.newPage();

await page.goto(`http://127.0.0.1:${port}/print/`, { waitUntil: 'networkidle' });
await page.emulateMedia({ media: 'print' });
await page.evaluateHandle('document.fonts.ready');

// --- overflow check ---------------------------------------------------------
const report = await page.evaluate(() => {
  const pages = [...document.querySelectorAll('.page')];
  return pages.map((el) => {
    const body = el.querySelector('.page__body') ?? el;
    // A flex spacer collapses to 0 before content overflows, so any excess
    // here means the content genuinely does not fit the page box.
    const over = body.scrollHeight - body.clientHeight;
    return {
      folio: Number(el.dataset.folio),
      over: Math.round(over * 100) / 100,
      label: el.querySelector('h1, h2')?.textContent?.trim().slice(0, 44) ?? '',
    };
  });
});

const bad = report.filter((r) => r.over > 1); // 1px of tolerance for rounding
for (const r of report) {
  const flag = r.over > 1 ? 'OVERFLOW' : 'ok      ';
  console.log(`  ${flag} p${String(r.folio).padStart(2)}  ${r.label}`
    + (r.over > 1 ? `  (+${r.over}px)` : ''));
}

if (bad.length) {
  console.error(`\n${bad.length} page(s) overflow. Trim the copy or shrink a `
    + `diagram's h value, then rebuild.`);
  await browser.close();
  server.close();
  process.exit(1);
}

const count = report.length;
if (count % 4 !== 0) {
  console.error(`\n${count} pages — saddle stitch needs a multiple of 4.`);
  await browser.close();
  server.close();
  process.exit(1);
}

// --- print ------------------------------------------------------------------
await page.pdf({
  path: TARGET,
  preferCSSPageSize: true,   // honours @page { size: 148.5mm 210mm }
  printBackground: true,
  margin: { top: 0, right: 0, bottom: 0, left: 0 },
});

await browser.close();
server.close();
console.log(`\nwrote ${TARGET}  (${count} A5 pages, reading order)`);
