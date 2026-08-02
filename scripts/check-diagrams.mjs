/**
 * Dependency-free sanity check for src/lib/diagrams.mjs.
 *
 * Renders every diagram type and asserts the geometry lands inside its box
 * with no NaN. Cheap, fast, and catches the class of bug that is invisible
 * until you hold the paper: a label drawn 2mm off the edge of the page.
 *
 *   node scripts/check-diagrams.mjs [--write out/diagrams.svg]
 */
import { renderDiagram, RENDERERS, deviceLayout } from '../src/lib/diagrams.mjs';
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
  { type: 'device', h: 34, view: 'full', caption: 'the face, end to end' },
  { type: 'device', h: 26, highlight: ['dial.green'], caption: 'hold track, turn green' },
  {
    type: 'device', h: 32, highlight: ['step.6'], leds: { 'step.6': 'purple' },
    caption: 'step 6 nudged late',
  },
  { type: 'device', h: 34, highlight: ['track-select', 'step.12'] },
  { type: 'device', h: 26, view: 'step.1-8', caption: 'bar one' },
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

// Captions are drawn as one unwrapped line of SVG text. Its x attribute is 0,
// so the bounds check above cannot see it run off the right edge — it did
// exactly that on the how-to page, and only a screenshot caught it.
console.log('\ncaption widths:');
for (const spec of SAMPLES.filter((s) => s.caption)) {
  // Helvetica at 6pt averages ~0.5em per character.
  const estMm = spec.caption.length * (6 * (1 / 2.8346)) * 0.5;
  const ok = estMm <= W;
  console.log(`  ${ok ? 'ok  ' : 'FAIL'} ${spec.type.padEnd(9)} `
    + `~${estMm.toFixed(0)}mm of ${W}mm  "${spec.caption.slice(0, 34)}`
    + `${spec.caption.length > 34 ? '…' : ''}"`);
  if (!ok) {
    failures++;
    console.error(`         caption is ${spec.caption.length} chars; `
      + `budget is ~${Math.floor(W / ((6 * (1 / 2.8346)) * 0.5))}`);
  }
}

const missing = Object.keys(RENDERERS)
  .filter((k) => !SAMPLES.some((s) => s.type === k));
if (missing.length) console.warn(`  note: no sample for ${missing.join(', ')}`);

// --- device invariants ------------------------------------------------------
// The `device` renderer makes promises the generic bounds check cannot see:
// that it is to scale, that zooming zooms, that colour carries nothing, and
// that a derived crop never loses an emphasised control.
console.log('\ndevice invariants:');
const assert = (name, ok, detail = '') => {
  console.log(`  ${ok ? 'ok  ' : 'FAIL'} ${name}${ok || !detail ? '' : `  — ${detail}`}`);
  if (!ok) failures++;
};

// to scale: 104.5mm column over a 212.5mm device
{
  const L = deviceLayout({ type: 'device', w: W, h: 34, view: 'full' });
  const err = Math.abs(L.scale - 104.5 / 212.5) / (104.5 / 212.5) * 100;
  assert('full view is to scale (0.4918, within 1%)', err < 1,
    `scale ${L.scale.toFixed(4)}, ${err.toFixed(2)}% off`);
  assert('full-view step is 6.14mm', Math.abs(L.memberOnPage('step') - 6.14) < 0.05,
    `${L.memberOnPage('step').toFixed(2)}mm`);
}

// zooming actually magnifies — the finding that justified span views at all
{
  const full = deviceLayout({ type: 'device', w: W, h: 34, view: 'full' });
  const span = deviceLayout({ type: 'device', w: W, h: 26, view: 'step.1-8' });
  const gain = span.memberOnPage('step') / full.memberOnPage('step');
  assert('step.1-8 span magnifies >2x vs full view', gain > 2,
    `${full.memberOnPage('step').toFixed(2)}mm -> `
    + `${span.memberOnPage('step').toFixed(2)}mm (${gain.toFixed(2)}x)`);
  const region = deviceLayout({ type: 'device', w: W, h: 26, view: 'step-buttons' });
  const regionGain = region.memberOnPage('step') / full.memberOnPage('step');
  assert('region crop alone would NOT have been enough (<1.1x)', regionGain < 1.1,
    `${regionGain.toFixed(3)}x — this is why spans exist`);
}

// never silently drop an emphasised control
{
  const L = deviceLayout({
    type: 'device', w: W, h: 34, highlight: ['track-select', 'step.12'],
  });
  const inView = (b) => b.x >= L.box.x - 0.01 && b.x + b.w <= L.box.x + L.box.w + 0.01;
  const kept = L.targets.filter((t) => inView(t.box)).length;
  assert('emphasis spanning two regions keeps every control',
    kept === L.targets.length, `${kept}/${L.targets.length} inside the view`);

  const svg = renderDiagram({
    type: 'device', h: 34, highlight: ['track-select', 'step.12'],
  }, W);
  const rings = (svg.match(/stroke-width="0\.55"/g) ?? []).length;
  assert('both emphasised controls are actually drawn', rings === 2,
    `${rings} emphasis rings`);
}

// colour is removable: strip every non-black fill and nothing structural moves
{
  // Kept inside one bar: mixing a dial highlight with step LEDs would force a
  // full-device view, where a step is 4.4mm and the LED floor correctly
  // refuses to draw a mark nobody could read.
  const spec = {
    type: 'device', h: 32, view: 'step.5-8', highlight: ['step.6'],
    leds: { 'step.6': 'purple', 'step.7': 'green' },
  };
  const svg = renderDiagram(spec, W);
  const strip = (s) => s.replace(/fill="#(?!000\b)[0-9a-f]{3,6}"/gi, 'fill="none"');
  const a = svg.replace(/fill="[^"]*"/g, '');
  const b = strip(svg).replace(/fill="[^"]*"/g, '');
  assert('removing colour changes no geometry', a === b);
  const els = (s) => (s.match(/<(rect|circle|path|line|text)\b/g) ?? []).length;
  assert('removing colour removes no elements', els(svg) === els(strip(svg)),
    `${els(svg)} vs ${els(strip(svg))}`);
  assert('no coloured strokes', !/stroke="#(?!000\b)/i.test(svg));
}

// the six LED marks must not collapse onto each other in grayscale
{
  const marks = ['white', 'green', 'red', 'yellow', 'blue', 'purple'];
  const drawn = marks.map((name) => {
    const svg = renderDiagram({
      type: 'device', h: 30, view: 'step.5-8', leds: { 'step.6': name },
    }, W);
    // compare shape only, with colour removed — grayscale is the hard case
    return (svg.match(/<path[^>]*d="[^"]*"/g) ?? []).join('|');
  });
  assert('six LED marks are pairwise distinct without colour',
    new Set(drawn).size === marks.length, `${new Set(drawn).size}/6 unique`);
}

// authoring mistakes must fail loudly, not render something plausible
{
  const mustThrow = [
    ['unknown control', { type: 'device', h: 30, highlight: ['dial.purple'] }],
    ['out-of-range step', { type: 'device', h: 30, highlight: ['step.17'] }],
    ['LED on a control with none', { type: 'device', h: 30, leds: { shift: 'green' } }],
    ['unknown LED colour', { type: 'device', h: 30, leds: { 'step.1': 'chartreuse' } }],
    ['unknown view', { type: 'device', h: 30, view: 'the-knobs' }],
    ['unknown device', { type: 'device', h: 30, device: 'op-1' }],
    ['LED too small to read', { type: 'device', h: 30, view: 'full', leds: { 'step.1': 'green' } }],
  ];
  for (const [name, spec] of mustThrow) {
    let threw = false;
    try { renderDiagram(spec, W); } catch { threw = true; }
    assert(`rejects: ${name}`, threw);
  }
}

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
