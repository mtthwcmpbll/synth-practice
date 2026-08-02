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

import { getProfile } from '../data/devices/index.mjs';
import { memberBox, memberId } from '../data/devices/schema.mjs';

export const WHITE_SEMIS = [0, 2, 4, 5, 7, 9, 11];
export const BLACK_SEMIS = [1, 3, 6, 8, 10];
export const NOTE_NAMES = [
  'C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B',
];

/**
 * Track names come from the device profile so the instrument is described in
 * exactly one place. (The 15th used to read 'light' here; teenage engineering
 * calls it LIGHTS.)
 */
export const TRACK_NAMES = getProfile('op-z').tracks;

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

// ------------------------------------------------------------------ device

/**
 * A to-scale drawing of an instrument face, from profile data.
 *
 * This function contains no device identifiers. It is handed a profile and
 * draws whatever that profile describes, which is what lets a second
 * instrument be added without touching this file.
 *
 * Three rules hold throughout:
 *  - one scale factor for the whole view, so the drawing stays to scale;
 *  - colour is fill only, and every shape keeps a black stroke, so removing
 *    every colour removes no meaning;
 *  - a derived view never drops an emphasised control. It widens instead.
 */

const EMPH = 0.55;      // emphasis ring stroke, mm
const LED_FLOOR = 9;    // a control carrying an LED mark must reach this, mm
const LABEL_FLOOR = 7;  // below this a control is too small to name, mm

/**
 * What a control says on its own face, when there is room to say it.
 *
 * Without this a cropped view is eight identical empty boxes: technically a
 * zoom, practically useless, and precisely the "anonymous grid" FR-008d exists
 * to forbid. The size gate keeps the full-device view clean, where a step is
 * 6.14mm and a number would only be clutter.
 */
function autoLabel(group, i, drawnWidthMm) {
  if (!group.labelStyle || drawnWidthMm < LABEL_FLOOR) return null;
  const m = group.members[i];
  if (group.labelStyle === 'index') return m;
  if (group.labelStyle === 'note') return m.replace(/\d+$/, '').toUpperCase();
  if (group.labelStyle === 'name') return m;
  return null;
}

/** Every control the profile knows about, flattened. */
function allControls(profile) {
  const out = [];
  for (const g of profile.groups) {
    for (let i = 0; i < g.count; i++) {
      out.push({ group: g, index: i, id: memberId(g, i), box: memberBox(g, i) });
    }
  }
  return out;
}

/**
 * Resolve author-written ids to controls. A bare group id means the whole
 * group. Throws on anything unknown, because a typo that renders an empty
 * diagram is worse than a build failure.
 */
function resolveIds(profile, ids) {
  const all = allControls(profile);
  const byId = new Map(all.map((c) => [c.id, c]));
  const byGroup = new Map();
  for (const c of all) {
    if (!byGroup.has(c.group.id)) byGroup.set(c.group.id, []);
    byGroup.get(c.group.id).push(c);
  }
  const out = [];
  for (const id of ids) {
    if (byId.has(id)) { out.push(byId.get(id)); continue; }
    if (byGroup.has(id)) { out.push(...byGroup.get(id)); continue; }
    const near = [...byId.keys()].filter((k) => k.startsWith(String(id).split('.')[0]));
    throw new Error(
      `unknown control "${id}" on device "${profile.id}"`
      + (near.length ? ` — did you mean one of: ${near.slice(0, 6).join(', ')}?` : ''),
    );
  }
  return out;
}

const union = (boxes) => {
  const x = Math.min(...boxes.map((b) => b.x));
  const y = Math.min(...boxes.map((b) => b.y));
  const x2 = Math.max(...boxes.map((b) => b.x + b.w));
  const y2 = Math.max(...boxes.map((b) => b.y + b.h));
  return { x, y, w: x2 - x, h: y2 - y };
};

const contains = (outer, inner) =>
  inner.x >= outer.x - 0.01 && inner.y >= outer.y - 0.01
  && inner.x + inner.w <= outer.x + outer.w + 0.01
  && inner.y + inner.h <= outer.y + outer.h + 0.01;

/** Candidate views: the whole face, each region, and each snapped group span. */
function candidates(profile, targets) {
  const full = { x: 0, y: 0, w: profile.width, h: profile.height, label: null };
  const out = [full];

  for (const r of profile.regions) {
    out.push({ ...r.box, label: r.label });
  }

  // A span is what actually magnifies: cropping to the step-buttons region
  // buys 6%, while step.1-8 buys 113%, because the row spans the whole device.
  const byGroup = new Map();
  for (const t of targets) {
    if (!byGroup.has(t.group.id)) byGroup.set(t.group.id, []);
    byGroup.get(t.group.id).push(t.index);
  }
  for (const [gid, idx] of byGroup) {
    const g = profile.groups.find((x) => x.id === gid);
    if (!g?.snap || g.count <= g.snap) continue;
    const snap = g.snap;
    const from = Math.floor(Math.min(...idx) / snap) * snap;
    const to = Math.min(g.count, Math.ceil((Math.max(...idx) + 1) / snap) * snap) - 1;
    if (to - from + 1 >= g.count) continue;   // no narrower than the group
    const boxes = [];
    for (let i = from; i <= to; i++) boxes.push(memberBox(g, i));
    out.push({ ...union(boxes), label: `${g.label} ${from + 1}–${to + 1}` });
  }
  return out;
}

/**
 * Pick a view. An explicit choice always wins; otherwise take the narrowest
 * candidate that contains every emphasised control. Widening is always safe,
 * dropping never is — a cropped-away control still builds and still looks
 * right, which is the worst kind of wrong.
 */
function resolveView(profile, view, targets, minControl) {
  const full = { x: 0, y: 0, w: profile.width, h: profile.height, label: null };

  if (view && view !== 'auto') {
    if (view === 'full') return full;
    const region = profile.regions.find((r) => r.id === view);
    if (region) return { ...region.box, label: region.label };
    const m = /^([a-z-]+)\.(\d+)-(\d+)$/.exec(view);
    if (m) {
      const g = profile.groups.find((x) => x.id === m[1]);
      if (!g) throw new Error(`unknown group "${m[1]}" in view "${view}"`);
      const from = Number(m[2]) - 1;
      const to = Number(m[3]) - 1;
      if (from < 0 || to >= g.count || from > to) {
        throw new Error(`view "${view}" is out of range for group "${g.id}" (1-${g.count})`);
      }
      const boxes = [];
      for (let i = from; i <= to; i++) boxes.push(memberBox(g, i));
      return { ...union(boxes), label: `${g.label} ${from + 1}–${to + 1}` };
    }
    throw new Error(
      `unknown view "${view}" — use "auto", "full", a region `
      + `(${profile.regions.map((r) => r.id).join(', ')}), or a span like "step.1-8"`,
    );
  }

  if (!targets.length) return full;

  const need = union(targets.map((t) => t.box));
  // Narrowest containing candidate = maximum magnification available without
  // dropping anything. Containment is filtered first, so widening is automatic
  // and a control can never be cropped away to win a tighter view.
  const usable = candidates(profile, targets)
    .filter((c) => contains(c, need))
    .sort((a, b) => a.w - b.w);
  return usable[0] ?? full;
}

/** The six LED marks. Area partitions, not texture — they survive a photocopy. */
function ledMark(cx, cy, r, mark, colour) {
  const c = colour ?? '#fff';
  const ring = `<circle cx="${cx.toFixed(2)}" cy="${cy.toFixed(2)}" `
    + `r="${r.toFixed(2)}" fill="none" stroke="#000" stroke-width="${LW}"/>`;
  const clip = `M ${(cx - r).toFixed(2)} ${cy.toFixed(2)} `
    + `a ${r.toFixed(2)} ${r.toFixed(2)} 0 1 0 ${(2 * r).toFixed(2)} 0 `
    + `a ${r.toFixed(2)} ${r.toFixed(2)} 0 1 0 ${(-2 * r).toFixed(2)} 0 z`;
  const half = (d) => `<path d="${d}" fill="${c}" stroke="none"/>`;
  const R2 = r.toFixed(2);
  let inner = '';
  switch (mark) {
    case 'open': inner = ''; break;
    case 'solid': inner = half(clip); break;
    case 'top-half':
      inner = half(`M ${(cx - r).toFixed(2)} ${cy.toFixed(2)} `
        + `a ${R2} ${R2} 0 0 1 ${(2 * r).toFixed(2)} 0 z`); break;
    case 'bottom-half':
      inner = half(`M ${(cx - r).toFixed(2)} ${cy.toFixed(2)} `
        + `a ${R2} ${R2} 0 0 0 ${(2 * r).toFixed(2)} 0 z`); break;
    case 'left-half':
      inner = half(`M ${cx.toFixed(2)} ${(cy - r).toFixed(2)} `
        + `a ${R2} ${R2} 0 0 0 0 ${(2 * r).toFixed(2)} z`); break;
    case 'quarters':
      inner = half(`M ${cx.toFixed(2)} ${cy.toFixed(2)} L ${cx.toFixed(2)} `
        + `${(cy - r).toFixed(2)} A ${R2} ${R2} 0 0 1 ${(cx + r).toFixed(2)} ${cy.toFixed(2)} z`)
        + half(`M ${cx.toFixed(2)} ${cy.toFixed(2)} L ${cx.toFixed(2)} `
        + `${(cy + r).toFixed(2)} A ${R2} ${R2} 0 0 1 ${(cx - r).toFixed(2)} ${cy.toFixed(2)} z`);
      break;
    default: inner = '';
  }
  // outline last so colour never covers it
  return inner + ring;
}

/**
 * Everything about a device drawing except the drawing: which profile, which
 * view, at what scale. Split out so the checks can assert on the numbers
 * directly instead of parsing them back out of SVG.
 */
export function deviceLayout({
  w, h, device: deviceId = 'op-z', profile: given = null, view = 'auto',
  highlight = [], leds = {}, labels = {}, caption: cap = null,
}) {
  const profile = given ?? getProfile(deviceId);

  const targets = resolveIds(profile, [
    ...highlight, ...Object.keys(leds), ...Object.keys(labels),
  ]);
  const emphasised = new Set(resolveIds(profile, highlight).map((t) => t.id));

  for (const [id, name] of Object.entries(leds)) {
    const c = targets.find((t) => t.id === id);
    if (c && !c.group.hasLed) {
      throw new Error(`control "${id}" has no LED, so it cannot show "${name}"`);
    }
    if (!profile.leds.some((l) => l.name === name)) {
      throw new Error(`unknown LED colour "${name}" — `
        + `known: ${profile.leds.map((l) => l.name).join(', ')}`);
    }
  }

  const box = resolveView(profile, view, targets, null);
  const cropped = box.w < profile.width - 0.01 || box.h < profile.height - 0.01;
  const usedLeds = profile.leds.filter((l) => Object.values(leds).includes(l.name));

  const capH = cap ? 4.2 : 0;
  const legendH = usedLeds.length ? 3.6 * usedLeds.length + 1.2 : 0;
  const localeH = cropped ? 3.4 : 0;
  const bodyH = h - capH - legendH - localeH;
  const scale = Math.min(w / box.w, bodyH / box.h);

  for (const id of Object.keys(leds)) {
    const c = targets.find((t) => t.id === id);
    const onPage = Math.min(c.box.w, c.box.h * 2) * scale;
    if (onPage < LED_FLOOR) {
      throw new Error(
        `"${id}" renders at ${onPage.toFixed(1)}mm but an LED mark needs `
        + `${LED_FLOOR}mm — narrow the view (e.g. view: "step.1-8") or raise h`,
      );
    }
  }

  return {
    profile, box, cropped, scale, targets, emphasised, usedLeds,
    bodyH, localeH, legendH, capH,
    /** width one member of `groupId` occupies on the page, mm */
    memberOnPage(groupId) {
      const g = profile.groups.find((x) => x.id === groupId);
      return memberBox(g, 0).w * scale;
    },
  };
}

export function device(spec) {
  const {
    w, h, highlight = [], leds = {}, labels = {}, caption: cap = null,
  } = spec;
  const L = deviceLayout(spec);
  const {
    profile, box, cropped, scale, targets, emphasised, usedLeds, bodyH, localeH,
  } = L;
  const out = [];

  const ox = (w - box.w * scale) / 2;
  const oy = localeH;
  const X = (mm) => ox + (mm - box.x) * scale;
  const Y = (mm) => oy + (mm - box.y) * scale;

  // --- locator strip: where this crop sits on the whole instrument ---------
  // FR-008d. A mark, not a caption, so a cropped view stays locatable.
  if (cropped) {
    // A bar standing for the whole device width, with this crop's span filled.
    // Crops are overwhelmingly horizontal — steps, keys and dials all run along
    // the instrument — so an x-extent bar carries the information a scaled
    // miniature would, at a fifth of the height.
    const lw = w * 0.45;
    const lh = 1.6;
    const ly = 0.5;
    out.push(rect(0, ly, lw, lh, 'none', LW));
    out.push(rect(
      (box.x / profile.width) * lw, ly,
      Math.max((box.w / profile.width) * lw, 0.6), lh, '#000', LW,
    ));
    if (box.label) {
      out.push(text(lw + 2.2, ly + lh, box.label,
        { size: 5.6, anchor: 'start', weight: 'bold' }));
    }
  }

  // --- device outline ------------------------------------------------------
  if (!cropped) {
    out.push(rect(X(0), Y(0), profile.width * scale, profile.height * scale, 'none', HEAVY));
  }

  // --- controls ------------------------------------------------------------
  for (const g of profile.groups) {
    for (let i = 0; i < g.count; i++) {
      const b = memberBox(g, i);
      // Real overlap, not mere contact. A control whose edge sits exactly on
      // the crop boundary is outside it — drawing it would spill a full
      // control's width past the edge of the box, which is how the first two
      // span views blew their bounds.
      const OV = 0.05;
      if (b.x + b.w <= box.x + OV || b.x >= box.x + box.w - OV) continue;
      if (b.y + b.h <= box.y + OV || b.y >= box.y + box.h - OV) continue;

      const id = memberId(g, i);
      const pad = g.shape === 'dial' ? 0 : 0.28 * scale;
      const bx = X(b.x) + pad;
      const by = Y(b.y) + pad;
      const bw = b.w * scale - pad * 2;
      const bh = b.h * scale - pad * 2;
      const fill = g.colours?.[i] ? profile.palette[g.colours[i]].srgb : 'none';

      // Every control on this instrument is a ROUND button seated in a square
      // cell — there are no piano-shaped keys, even where the value keys sit
      // in a piano's black-key grouping. Drawing rectangles here was wrong.
      const named = autoLabel(g, i, bw);
      const drop = g.shape === 'dial' && named ? 4.4 : 0;
      const cy = by + (bh - drop) / 2;
      const rr = Math.min(bw, bh - drop) / 2 * (g.shape === 'dial' ? 0.86 : 0.72);
      out.push(circle(bx + bw / 2, cy, rr, fill, LW));
      if (g.shape === 'dial') {
        // the dial's moulded cross, which is how it reads on the instrument
        out.push(line(bx + bw / 2 - rr * 0.34, cy, bx + bw / 2 + rr * 0.34, cy));
        out.push(line(bx + bw / 2, cy - rr * 0.34, bx + bw / 2, cy + rr * 0.34));
        out.push(circle(bx + bw / 2, cy, rr * 0.34, 'none', LW));
      } else if (!named && !leds[id] && rr > 1.1) {
        // unlabelled buttons carry the small centre dot of the real thing
        out.push(circle(bx + bw / 2, cy, Math.min(rr * 0.22, 0.6), '#000', LW * 0.6));
      }

      const ledName = leds[id];
      if (ledName) {
        const led = profile.leds.find((l) => l.name === ledName);
        const rr = Math.min(bw, bh) * 0.30;
        out.push(ledMark(bx + bw / 2, by + bh / 2, rr, led.mark,
          profile.palette[led.colour].srgb));
      } else if (labels[id] || autoLabel(g, i, bw)) {
        const s = labels[id] ?? autoLabel(g, i, bw);
        const ty = g.shape === 'dial' ? by + bh - 1.0 : by + bh / 2 + 0.7;
        out.push(text(bx + bw / 2, ty, s, {
          size: Math.max(4, Math.min(6.2, bw * 0.62)),
          weight: 'bold', fill: '#000',
        }));
      }

      if (emphasised.has(id)) {
        const m = 0.5;
        const d2 = g.shape === 'dial' && autoLabel(g, i, bw) ? 4.4 : 0;
        out.push(circle(bx + bw / 2, by + (bh - d2) / 2,
          Math.min(bw, bh - d2) / 2 * (g.shape === 'dial' ? 0.86 : 0.72) + m,
          'none', EMPH));
      }
    }
  }

  // --- legend --------------------------------------------------------------
  usedLeds.forEach((led, i) => {
    const ly = oy + bodyH + 2.4 + i * 3.6;
    out.push(ledMark(1.7, ly, 1.6, led.mark, profile.palette[led.colour].srgb));
    out.push(text(4.6, ly + 1.0, `${led.name} — ${led.means}`,
      { size: 5.6, anchor: 'start' }));
  });

  out.push(caption(w, h, cap));
  return out.join('\n');
}

// ---------------------------------------------------------------- dispatch

export const RENDERERS = { keyboard, steps, notegrid, dials, fifths, tracks, device };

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
