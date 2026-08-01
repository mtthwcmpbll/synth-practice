/**
 * Black & white line-art diagrams, emitted as SVG.
 *
 * Every function takes a spec and returns inner SVG markup drawn in a
 * millimetre coordinate system with the origin at the TOP-LEFT of the box.
 * Strokes and solid black fills only -- no greys, no alpha, no images -- so
 * everything survives a cheap laser printer and a photocopy.
 *
 * This module is plain ESM with no dependencies so it can be unit-tested in
 * node, imported by the .astro components, and reused by any future tooling.
 */

export const WHITE_SEMIS = [0, 2, 4, 5, 7, 9, 11];
export const BLACK_SEMIS = [1, 3, 6, 8, 10];
export const NOTE_NAMES = [
  'C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B',
];

export const TRACK_NAMES = [
  'kick', 'snare', 'perc', 'sample', 'bass', 'lead', 'arp', 'chord',
  'fx1', 'fx2', 'tape', 'master', 'perform', 'module', 'light', 'motion',
];

const LW = 0.22;        // default stroke, mm (~0.62pt)
const HEAVY = 0.32;
const PT = 1 / 2.8346;  // points -> mm

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;')
  .replace(/>/g, '&gt;');

const fs = (pt) => (pt * PT).toFixed(3);

function text(x, y, s, { size = 6, weight = 'normal', anchor = 'middle',
  style = 'normal', fill = '#000' } = {}) {
  return `<text x="${x.toFixed(2)}" y="${y.toFixed(2)}" font-size="${fs(size)}" `
    + `font-family="Helvetica, Arial, sans-serif" font-weight="${weight}" `
    + `font-style="${style}" text-anchor="${anchor}" fill="${fill}">`
    + `${esc(s)}</text>`;
}

const rect = (x, y, w, h, fill = 'none', sw = LW) =>
  `<rect x="${x.toFixed(2)}" y="${y.toFixed(2)}" width="${w.toFixed(2)}" `
  + `height="${h.toFixed(2)}" fill="${fill}" stroke="#000" `
  + `stroke-width="${sw}"/>`;

const line = (x1, y1, x2, y2, sw = LW) =>
  `<line x1="${x1.toFixed(2)}" y1="${y1.toFixed(2)}" x2="${x2.toFixed(2)}" `
  + `y2="${y2.toFixed(2)}" stroke="#000" stroke-width="${sw}"/>`;

const circle = (cx, cy, r, fill = 'none', sw = LW) =>
  `<circle cx="${cx.toFixed(2)}" cy="${cy.toFixed(2)}" r="${r.toFixed(2)}" `
  + `fill="${fill}" stroke="#000" stroke-width="${sw}"/>`;

function caption(w, h, s) {
  return s ? text(0, h - 0.6, s, { size: 6, anchor: 'start', style: 'italic' })
    : '';
}

/**
 * Assign brackets to lanes so spans that overlap horizontally stack
 * vertically instead of drawing on top of each other.
 */
function assignLanes(brackets) {
  const lanes = [];
  const laneOf = [];
  for (const [lo, hi] of brackets) {
    let placed = false;
    for (let i = 0; i < lanes.length; i++) {
      if (lanes[i].every(([a, b]) => hi < a || lo > b)) {
        lanes[i].push([lo, hi]);
        laneOf.push(i);
        placed = true;
        break;
      }
    }
    if (!placed) {
      lanes.push([[lo, hi]]);
      laneOf.push(lanes.length - 1);
    }
  }
  return { lanes: lanes.length, laneOf };
}

// ---------------------------------------------------------------- keyboard

export function keyboard({ w, h, octaves = 2, marks = {}, brackets = [],
  nameWhites = false }) {
  const out = [];
  const { lanes, laneOf } = assignLanes(brackets);
  const bracketH = brackets.length ? 6.5 + 3.9 * (lanes - 1) : 0;
  const labelH = nameWhites ? 4.5 : 0;

  const kbTop = bracketH;
  const kbH = h - bracketH - labelH;
  const kbBottom = kbTop + kbH;

  const nWhite = 7 * octaves;
  const ww = w / nWhite;
  const bw = ww * 0.62;
  const bh = kbH * 0.60;

  const whiteIndex = (semi) => {
    const o = Math.floor(semi / 12);
    return o * 7 + WHITE_SEMIS.indexOf(semi % 12);
  };
  const xCenter = (semi) => {
    const o = Math.floor(semi / 12);
    const s = semi % 12;
    if (WHITE_SEMIS.includes(s)) return (whiteIndex(semi) + 0.5) * ww;
    return (o * 7 + WHITE_SEMIS.indexOf(s - 1) + 1) * ww;
  };

  for (let i = 0; i < nWhite; i++) out.push(rect(i * ww, kbTop, ww, kbH));
  for (let o = 0; o < octaves; o++) {
    for (const s of BLACK_SEMIS) {
      out.push(rect(xCenter(o * 12 + s) - bw / 2, kbTop, bw, bh, '#000'));
    }
  }

  const r = Math.min(ww * 0.34, 3.1);
  for (const key of Object.keys(marks).map(Number).sort((a, b) => a - b)) {
    if (key >= 12 * octaves) continue;
    const label = marks[key];
    const s = key % 12;
    const cx = xCenter(key);
    const isWhite = WHITE_SEMIS.includes(s);
    const cy = isWhite ? kbBottom - r - 1.6 : kbTop + bh - r - 1.4;
    out.push(circle(cx, cy, r, isWhite ? '#000' : '#fff'));
    if (label) {
      out.push(text(cx, cy + r * 0.45, label, {
        size: (r * 1.25) / PT, weight: 'bold',
        fill: isWhite ? '#fff' : '#000',
      }));
    }
  }

  brackets.forEach(([lo, hi, label], i) => {
    const y = bracketH - 2.0 - laneOf[i] * 3.9;
    const x0 = xCenter(lo);
    const x1 = xCenter(hi);
    out.push(line(x0, y, x1, y));
    out.push(line(x0, y, x0, y + 1.8));
    out.push(line(x1, y, x1, y + 1.8));
    out.push(text((x0 + x1) / 2, y - 1.0, label, {
      size: 6.4, weight: 'bold',
    }));
  });

  if (nameWhites) {
    for (let i = 0; i < nWhite; i++) {
      out.push(text((i + 0.5) * ww, h - 0.8,
        NOTE_NAMES[WHITE_SEMIS[i % 7]], { size: 5.6 }));
    }
  }
  return out.join('\n');
}

// ------------------------------------------------------------------- steps

export function steps({ w, h, filled = [], labels = {}, caption: cap = null,
  rows = 1 }) {
  const out = [];
  const capH = cap ? 4.2 : 0;
  const numH = 2.6;
  const perRow = 16 / rows;
  const gap = 1.2;
  const bw = (w - gap * (perRow - 1)) / perRow;
  const bh = Math.min((h - capH - numH - gap * (rows - 1)) / rows, bw);

  for (let i = 0; i < 16; i++) {
    const row = Math.floor(i / perRow);
    const col = i % perRow;
    const bx = col * (bw + gap);
    const by = numH + row * (bh + gap);
    const on = filled.includes(i);
    out.push(rect(bx, by, bw, bh, on ? '#000' : 'none'));
    if (i % 4 === 0) {
      out.push(text(bx + bw / 2, by - 0.7, String(i / 4 + 1),
        { size: 5.2, weight: 'bold' }));
    }
    if (labels[i]) {
      out.push(text(bx + bw / 2, by + bh / 2 + 0.7, labels[i],
        { size: 5.8, weight: 'bold', fill: on ? '#fff' : '#000' }));
    }
  }
  out.push(caption(w, h, cap));
  return out.join('\n');
}

// ---------------------------------------------------------------- notegrid

export function notegrid({ w, h, rows, cells = {}, caption: cap = null }) {
  const out = [];
  const capH = cap ? 4.2 : 0;
  const labW = 9;
  const gw = w - labW;
  const gh = h - capH;
  const n = rows.length;
  const rh = gh / n;
  const cw = gw / 16;

  rows.forEach((name, r) => {
    const ry = r * rh;
    out.push(text(labW - 1.6, ry + rh / 2 + 0.7, name,
      { size: 6.2, weight: 'bold', anchor: 'end' }));
    for (let s = 0; s < 16; s++) {
      const on = (cells[r] || []).includes(s);
      out.push(rect(labW + s * cw, ry, cw, rh, on ? '#000' : 'none',
        on ? LW : 0.13));
    }
  });
  for (let s = 0; s <= 16; s += 4) {
    out.push(line(labW + s * cw, 0, labW + s * cw, gh, HEAVY));
  }
  out.push(caption(w, h, cap));
  return out.join('\n');
}

// ------------------------------------------------------------------- dials

export function dials({ w, h, labels = ['green', 'blue', 'yellow', 'red'],
  pointers = [0.25, 0.5, 0.75, 0.4], caption: cap = null }) {
  const out = [];
  const capH = cap ? 4.2 : 0;
  const body = h - capH;
  const r = Math.min(w / 11, body * 0.30);
  const cy = body * 0.38;

  for (let i = 0; i < 4; i++) {
    const cx = w * (i + 0.5) / 4;
    out.push(circle(cx, cy, r));
    // the dial's colour is encoded as a count of hatch lines, so it still
    // reads on a black-and-white photocopy
    for (let k = 0; k <= i; k++) {
      const y = cy + r * 0.5 - k * r * 0.32;
      out.push(line(cx - r * 0.55, y, cx + r * 0.55, y));
    }
    const ang = (90 + 300 * (0.5 - pointers[i])) * Math.PI / 180;
    out.push(line(cx, cy, cx + r * 0.95 * Math.cos(ang),
      cy - r * 0.95 * Math.sin(ang), 0.4));
    out.push(text(cx, cy + r + 4.0, labels[i], { size: 6.2, weight: 'bold' }));
  }
  out.push(caption(w, h, cap));
  return out.join('\n');
}

// ------------------------------------------------------------------ fifths

export function fifths({ w, h, highlight = [], caption: cap = null }) {
  const out = [];
  const capH = cap ? 4.2 : 0;
  const body = h - capH;
  const cx = w / 2;
  const cy = body / 2;
  const R = Math.min(w, body) / 2 - 5.5;
  const major = ['C', 'G', 'D', 'A', 'E', 'B', 'F#', 'C#', 'G#', 'D#', 'A#', 'F'];
  const minor = ['a', 'e', 'b', 'f#', 'c#', 'g#', 'd#', 'a#', 'f', 'c', 'g', 'd'];

  out.push(circle(cx, cy, R));
  out.push(circle(cx, cy, R * 0.66));
  major.forEach((name, i) => {
    const ang = (90 - i * 30) * Math.PI / 180;
    const px = cx + R * Math.cos(ang);
    const py = cy - R * Math.sin(ang);
    const on = highlight.includes(name);
    out.push(circle(px, py, 3.5, on ? '#000' : '#fff'));
    out.push(text(px, py + 0.8, name,
      { size: 6.4, weight: 'bold', fill: on ? '#fff' : '#000' }));
    const ip = R * 0.50;
    out.push(text(cx + ip * Math.cos(ang), cy - ip * Math.sin(ang) + 0.7,
      minor[i], { size: 5.6 }));
  });
  out.push(caption(w, h, cap));
  return out.join('\n');
}

// ------------------------------------------------------------------ tracks

export function tracks({ w, h, highlight = [], caption: cap = null }) {
  const out = [];
  const capH = cap ? 4.2 : 0;
  const gh = h - capH;
  const gap = 1.0;
  const bw = (w - gap * 7) / 8;
  const bh = (gh - gap) / 2;

  TRACK_NAMES.forEach((name, i) => {
    const row = Math.floor(i / 8);
    const col = i % 8;
    const bx = col * (bw + gap);
    const by = row * (bh + gap);
    const on = highlight.includes(i) || highlight.includes(name);
    out.push(rect(bx, by, bw, bh, on ? '#000' : 'none'));
    const fill = on ? '#fff' : '#000';
    out.push(text(bx + bw / 2, by + bh / 2 - 0.2, name,
      { size: 4.9, weight: 'bold', fill }));
    out.push(text(bx + bw / 2, by + bh / 2 + 1.8, String(i + 1),
      { size: 4.2, fill }));
  });
  out.push(caption(w, h, cap));
  return out.join('\n');
}

// ---------------------------------------------------------------- dispatch

export const RENDERERS = { keyboard, steps, notegrid, dials, fifths, tracks };

/**
 * Render a diagram spec to a complete, self-sizing <svg> element.
 * `spec.h` is the drawing height in millimetres; width is fluid.
 */
export function renderDiagram(spec, widthMm = 104.5) {
  const fn = RENDERERS[spec.type];
  if (!fn) throw new Error(`unknown diagram type: ${spec.type}`);
  const w = widthMm;
  const h = spec.h;
  const inner = fn({ ...spec, w, h });
  return `<svg class="diagram" viewBox="0 0 ${w} ${h}" `
    + `width="100%" height="${h}mm" preserveAspectRatio="xMidYMid meet" `
    + `role="img" aria-label="${esc(spec.type)} diagram" `
    + `shape-rendering="geometricPrecision">\n${inner}\n</svg>`;
}
