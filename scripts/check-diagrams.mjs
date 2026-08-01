/**
 * Dependency-free sanity check for src/lib/diagrams.mjs.
 *
 * Renders every diagram type and asserts the geometry lands inside its box
 * with no NaN. Cheap, fast, and catches the class of bug that is invisible
 * until you hold the paper: a label drawn 2mm off the edge of the page.
 *
 *   node scripts/check-diagrams.mjs [--write out/diagrams.svg]
 */
import { renderDiagram, RENDERERS } from '../src/lib/diagrams.mjs';
import { writeFile, mkdir } from 'node:fs/promises';

const W = 104.5;
const SAMPLES = [
  { type: 'keyboard', h: 38, octaves: 2, nameWhites: true,
    marks: { 0: 'C', 12: 'C' },
    brackets: [[0, 11, 'octave 1'], [12, 23, 'octave 2']] },
  { type: 'keyboard', h: 40, octaves: 1, marks: { 0: 'R', 2: '2', 3: 'b3', 4: '3' },
    brackets: [[0, 3, 'minor 3rd'], [0, 4, 'major 3rd']] },
  { type: 'steps', h: 22, filled: [0, 4, 8, 12], caption: 'kick: 1 5 9 13' },
  { type: 'notegrid', h: 30, rows: ['I  C', 'V  G', 'ii Dm'],
    cells: { 0: [8, 9, 10, 11], 1: [4, 5, 6, 7], 2: [0, 1, 2, 3] } },
  { type: 'dials', h: 26, pointers: [0.3, 0.7, 0.45, 0.85] },
  { type: 'fifths', h: 46, highlight: ['C', 'G', 'D', 'A'] },
  { type: 'tracks', h: 24, highlight: [6, 7] },
];

let failures = 0;
const parts = [];
let y = 0;

for (const spec of SAMPLES) {
  const svg = renderDiagram(spec, W);
  if (/NaN|undefined/.test(svg)) {
    console.error(`  FAIL ${spec.type}: NaN or undefined in output`);
    failures++;
    continue;
  }
  const nums = [...svg.matchAll(/(?:^|\s)(?:x|cx|x1|x2)="(-?[\d.]+)"/g)]
    .map((m) => Number(m[1]));
  const ys = [...svg.matchAll(/(?:^|\s)(?:y|cy|y1|y2)="(-?[\d.]+)"/g)]
    .map((m) => Number(m[1]));
  const bad = Math.min(...nums) < -0.6 || Math.max(...nums) > W + 0.6
    || Math.min(...ys) < -0.6 || Math.max(...ys) > spec.h + 0.6;
  console.log(`  ${bad ? 'FAIL' : 'ok  '} ${spec.type.padEnd(9)}`
    + ` x[${Math.min(...nums).toFixed(1)}, ${Math.max(...nums).toFixed(1)}]`
    + ` y[${Math.min(...ys).toFixed(1)}, ${Math.max(...ys).toFixed(1)}]`
    + `  box ${W}x${spec.h}`);
  if (bad) failures++;
  parts.push(`<g transform="translate(4,${y})">`
    + svg.replace(/^<svg[^>]*>|<\/svg>$/g, '') + '</g>');
  y += spec.h + 8;
}

const missing = Object.keys(RENDERERS)
  .filter((k) => !SAMPLES.some((s) => s.type === k));
if (missing.length) console.warn(`  note: no sample for ${missing.join(', ')}`);

const i = process.argv.indexOf('--write');
if (i > -1) {
  const path = process.argv[i + 1] ?? 'out/diagrams.svg';
  await mkdir(path.replace(/\/[^/]+$/, ''), { recursive: true });
  await writeFile(path,
    `<svg xmlns="http://www.w3.org/2000/svg" width="112.5mm" height="${y}mm" `
    + `viewBox="0 0 112.5 ${y}"><rect width="100%" height="100%" fill="#fff"/>`
    + `${parts.join('')}</svg>`);
  console.log(`  wrote ${path}`);
}

process.exit(failures ? 1 : 0);
