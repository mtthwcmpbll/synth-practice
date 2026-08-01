/**
 * Saddle-stitch imposition: 16 linear A5 pages -> 8 A4 landscape sheets.
 *
 * This is a pure post-process. It never looks at the content — it only
 * reshuffles finished, fixed-size pages onto larger sheets. CSS has no
 * primitive for "compose sheet 3 from pages 12 and 5", which is why this
 * survived the port from the Python build unchanged in spirit.
 *
 * Stack the sheets, fold the stack in half, staple. The outermost sheet wraps
 * everything, so its front carries the back cover and the front cover:
 *
 *   sheet 1   front 16 | 1     back  2 | 15
 *   sheet 2   front 14 | 3     back  4 | 13
 *   sheet 3   front 12 | 5     back  6 | 11
 *   sheet 4   front 10 | 7     back  8 | 9
 *
 * Front and back of a sheet must be adjacent in the output so duplex puts
 * them on opposite faces of one physical sheet.
 */
import { readFile, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { PDFDocument } from 'pdf-lib';

const OUT = new URL('../out/', import.meta.url).pathname;
const SRC = `${OUT}opz-zine-pages-a5.pdf`;
const DST = `${OUT}opz-zine-PRINT-a4.pdf`;

// A5 portrait is 420.94 x 595.28pt; two side by side is exactly A4 landscape,
// so no scaling is ever needed.
const A4W = 841.89;
const A4H = 595.28;

if (!existsSync(SRC)) {
  console.error(`${SRC} not found — run \`npm run pdf\` first.`);
  process.exit(1);
}

const src = await PDFDocument.load(await readFile(SRC));
const n = src.getPageCount();
if (n % 4 !== 0) {
  console.error(`${n} pages — pad to a multiple of 4 before imposing.`);
  process.exit(1);
}

const { width: pw, height: ph } = src.getPage(0).getSize();
const sizesDiffer = src.getPages().some((p) => {
  const s = p.getSize();
  return Math.abs(s.width - pw) > 0.5 || Math.abs(s.height - ph) > 0.5;
});
if (sizesDiffer) {
  console.error('pages are not all the same size — imposition needs a uniform trim.');
  process.exit(1);
}

const out = await PDFDocument.create();
const embedded = await out.embedPages(src.getPages());

const order = [];
for (let left = n, right = 1; right < left; right += 2, left -= 2) {
  order.push([left, right]);          // sheet front
  order.push([right + 1, left - 1]);  // sheet back
}

for (const [l, r] of order) {
  const sheet = out.addPage([A4W, A4H]);
  sheet.drawPage(embedded[l - 1], { x: 0, y: 0 });
  sheet.drawPage(embedded[r - 1], { x: A4W / 2, y: 0 });
}

out.setTitle('OP-Z Field Manual — imposed for saddle stitch');
out.setSubject('Print A4 double-sided, flip on SHORT edge, scale 100%. Fold and staple.');
await writeFile(DST, await out.save());

console.log(`wrote ${DST}`);
console.log(`  ${n} pages -> ${order.length} A4 sheets (${order.length / 2} physical sheets)`);
console.log('  print double-sided, flip on SHORT edge, scale 100% / Actual Size');
