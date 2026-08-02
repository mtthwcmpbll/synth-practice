/**
 * Teenage Engineering OP-Z — device profile.
 *
 * This is the ONLY file in src/ that names the OP-Z. Geometry is in
 * millimetres with the origin at the top-left of the device face.
 *
 * PROVENANCE. The region boxes are not traced or eyeballed. Teenage
 * engineering's own interface-overview page positions its hotspots with
 * `calc(<fraction> * var(--client-width))`; multiplying those fractions by 980
 * yields exact integers (max deviation 0.000000), which is the manufacturer's
 * design grid. Scaling that grid against the published device size of
 * 212.5 x 57.5 mm gives 0.303138 mm/px and reproduces the published height to
 * within 0.17%. Full derivation:
 * specs/001-opz-device-diagram/research-geometry.md
 *
 * Two facts worth knowing before editing:
 *
 *  - Every control is a ROUND button in a square cell. There are no
 *    piano-shaped keys on this instrument, even though the value keys sit in a
 *    piano's black-key grouping.
 *  - Step buttons and component keys share a 12.49 mm pitch, so the 14
 *    component keys sit directly under step buttons 3-16. That is a real design
 *    property, visible in a photograph, not a rounding coincidence.
 *  - The keyboard is F-based across two octaves, matching the hardware. The
 *    generic `keyboard` primitive in src/lib/diagrams.mjs is C-based and stays
 *    that way; it draws theory, this draws an instrument.
 */

const WIDTH = 212.5;
const HEIGHT = 57.5;

/**
 * The manufacturer's grid, in its own pixels, transcribed once and converted
 * here rather than by hand. Hand-copied millimetres drift; these do not.
 *
 * The face occupies x 149..850 and y 66..256 on that grid, so 701 x 190 px map
 * onto the published 212.5 x 57.5 mm. Each axis gets its own scale factor,
 * pinned to the published dimension it corresponds to. That is what absorbs
 * the 0.17% the derivation carries: a single width-derived factor puts the
 * bottom edge at 57.60 mm, which overshoots the real device and would let
 * geometry escape the envelope.
 */
const PX = { x0: 149, y0: 66, w: 701, h: 190 };
const KX = WIDTH / PX.w;    // 0.303138 mm/px
const KY = HEIGHT / PX.h;   // 0.302632 mm/px

const r4 = (n) => Number(n.toFixed(4));
/** A box given in grid pixels, returned in millimetres. Fresh object each call. */
const box = (x, y, w, h) => ({
  x: r4((x - PX.x0) * KX), y: r4((y - PX.y0) * KY),
  w: r4(w * KX), h: r4(h * KY),
});

// Grid-pixel boxes, verbatim from research-geometry.md.
const PXBOX = {
  index: [200, 66, 146, 26],
  dials: [520, 66, 330, 83],
  trackSelect: [149, 149, 42, 40],
  steps: [191, 149, 659, 40],
  record: [149, 189, 42, 31],
  transport: [190, 189, 83, 31],
  keyboard: [273, 189, 577, 67],
  transpose: [149, 220, 82, 36],
  shift: [232, 220, 41, 36],
};

/** Groups and regions must never share a box object, or a mutation to one
 *  silently moves the other. Each call builds a new one. */
const R = Object.fromEntries(
  Object.keys(PXBOX).map((k) => [k, () => box(...PXBOX[k])]),
);

/** Deep-freeze: Object.freeze is shallow and would leave every box mutable. */
function deepFreeze(o) {
  for (const v of Object.values(o)) {
    if (v && typeof v === 'object') deepFreeze(v);
  }
  return Object.freeze(o);
}

/** Boxes for the groups. Regions call R.*() again for their own copies. */
const G = Object.fromEntries(Object.keys(PXBOX).map((k) => [k, R[k]()]));
const KB = G.keyboard;

/**
 * The keyboard is NOT piano-shaped. It is two rows of round buttons:
 * "value keys" on top, sitting in the 3-2-3-2 grouping where a piano's black
 * keys would be, and 14 evenly spaced "component keys" below. Teenage
 * engineering's own interface overview labels them [a] and [b].
 *
 * The 14 component keys share the 12.49mm pitch of the step buttons and line
 * up underneath steps 3-16 — visible in a photograph of the instrument, and
 * the reason a step row can be drawn column-aligned with the keys.
 */
const KB_TOP = { x: KB.x, y: KB.y, w: KB.w, h: r4(KB.h / 2) };
const KB_BOT = { x: KB.x, y: r4(KB.y + KB.h / 2), w: KB.w, h: r4(KB.h / 2) };

const WHITE_PITCH = KB.w / 14;   // 12.4936
const BLACK_W = WHITE_PITCH;     // value keys are buttons, not slivers

/**
 * Component keys run F G A B C D E, twice. Value keys sit above the gaps at
 * component indices 0,1,2 (F# G# A#) and 4,5 (C# D#) — nothing at B|C or E|F,
 * which is what produces the 3-2-3-2 grouping you can see on the instrument.
 * Derived rather than transcribed: a hand-typed list of ten offsets is exactly
 * the kind of thing that silently acquires a typo.
 */
const BLACK_AFTER = [0, 1, 2, 4, 5];
const BLACK_NAMES = ['f#', 'g#', 'a#', 'c#', 'd#'];
const WHITE_NAMES = ['f', 'g', 'a', 'b', 'c', 'd', 'e'];

const whiteMembers = [];
const blackMembers = [];
const blackOffsets = [];
for (let oct = 0; oct < 2; oct++) {
  for (const n of WHITE_NAMES) whiteMembers.push(`${n}${oct + 1}`);
  for (let k = 0; k < BLACK_AFTER.length; k++) {
    blackMembers.push(`${BLACK_NAMES[k]}${oct + 1}`);
    // centre sits on the boundary between two whites; store the left edge
    const centre = (oct * 7 + BLACK_AFTER[k] + 1) * WHITE_PITCH;
    blackOffsets.push(r4(centre - BLACK_W / 2));
  }
}

export const opz = deepFreeze({
  id: 'op-z',
  label: 'OP-Z',
  width: WIDTH,
  height: HEIGHT,

  palette: {
    'dial-green': { srgb: '#3fa34d', confidence: 'approximate' },
    'dial-blue': { srgb: '#2f6fb2', confidence: 'approximate' },
    'dial-yellow': { srgb: '#e0b020', confidence: 'approximate' },
    'dial-red': { srgb: '#cf3a2e', confidence: 'approximate' },
    'led-white': { srgb: '#ffffff', confidence: 'approximate' },
    'led-green': { srgb: '#35c04a', confidence: 'approximate' },
    'led-red': { srgb: '#e03b2f', confidence: 'approximate' },
    'led-yellow': { srgb: '#f0c419', confidence: 'approximate' },
    'led-blue': { srgb: '#2f7fd0', confidence: 'approximate' },
    'led-purple': { srgb: '#8b5cf6', confidence: 'approximate' },
  },

  /**
   * Each mark must be unique: two colours sharing one would be
   * indistinguishable the moment the page hits a photocopier. Enforced in
   * schema.mjs rather than trusted.
   */
  leds: [
    { name: 'white', mark: 'open', colour: 'led-white', confidence: 'community', means: 'currently selected track' },
    { name: 'green', mark: 'solid', colour: 'led-green', confidence: 'community', means: 'sequencer event; parameter at maximum' },
    { name: 'red', mark: 'top-half', colour: 'led-red', confidence: 'community', means: 'sequenced note in the pattern' },
    { name: 'yellow', mark: 'bottom-half', colour: 'led-yellow', confidence: 'community', means: 'FX send level; record cursor' },
    { name: 'blue', mark: 'left-half', colour: 'led-blue', confidence: 'community', means: 'arp play mode' },
    { name: 'purple', mark: 'quarters', colour: 'led-purple', confidence: 'community', means: 'micro-timing on a step' },
  ],

  groups: [
    {
      id: 'index', label: 'index buttons', box: G.index, count: 4,
      pitch: G.index.w / 4, shape: 'button', hasLed: false,
      members: ['project', 'mixer', 'tempo', 'screen'],
    },
    {
      id: 'dial', label: 'colour dials', box: G.dials, count: 4,
      pitch: G.dials.w / 4, shape: 'dial', hasLed: false,
      // The dial's NAME is its identity. Without it a grayscale print leaves
      // "turn the green dial" unanswerable — four identical grey circles.
      labelStyle: 'name',
      members: ['green', 'blue', 'yellow', 'red'],
      colours: ['dial-green', 'dial-blue', 'dial-yellow', 'dial-red'],
    },
    {
      id: 'step', label: 'step buttons', box: G.steps, count: 16,
      pitch: G.steps.w / 16, shape: 'button', hasLed: true, snap: 4,
      labelStyle: 'index',
      members: Array.from({ length: 16 }, (_, i) => String(i + 1)),
    },
    {
      id: 'key', label: 'component keys', box: KB_BOT, count: 14,
      pitch: WHITE_PITCH, shape: 'button', hasLed: true, snap: 7,
      labelStyle: 'note',
      members: whiteMembers,
    },
    {
      id: 'key-value', label: 'value keys', box: KB_TOP, count: 10,
      offsets: blackOffsets, memberWidth: r4(BLACK_W),
      memberHeight: KB_TOP.h,
      shape: 'button', hasLed: true,
      members: blackMembers,
    },
    {
      id: 'track-select', label: 'track', box: G.trackSelect, count: 1,
      shape: 'button', hasLed: true, members: [''],
    },
    {
      id: 'record', label: 'rec', box: G.record, count: 1,
      shape: 'button', hasLed: true, members: [''],
    },
    {
      id: 'transport', label: 'transport', box: G.transport, count: 2,
      pitch: G.transport.w / 2, shape: 'button', hasLed: false,
      members: ['play', 'stop'],
    },
    {
      id: 'transpose', label: 'transpose', box: G.transpose, count: 2,
      pitch: G.transpose.w / 2, shape: 'button', hasLed: false,
      members: ['down', 'up'],
    },
    {
      id: 'shift', label: 'shift', box: G.shift, count: 1,
      shape: 'button', hasLed: false, members: [''],
    },
  ],

  regions: [
    { id: 'index-buttons', label: 'index buttons', box: R.index(), contains: ['index'] },
    { id: 'color-dials', label: 'colour dials', box: R.dials(), contains: ['dial'] },
    { id: 'track-select-button', label: 'track button', box: R.trackSelect(), contains: ['track-select'] },
    { id: 'step-buttons', label: 'step buttons', box: R.steps(), contains: ['step'] },
    { id: 'record-button', label: 'record', box: R.record(), contains: ['record'] },
    { id: 'transport-buttons', label: 'transport', box: R.transport(), contains: ['transport'] },
    { id: 'musical-keyboard', label: 'keyboard', box: R.keyboard(), contains: ['key', 'key-value'] },
    { id: 'transpose-buttons', label: 'transpose', box: R.transpose(), contains: ['transpose'] },
    { id: 'shift-button', label: 'shift', box: R.shift(), contains: ['shift'] },
  ],

  /**
   * Track names are here rather than in the drawing layer so the device is the
   * single source of naming. The 15th is LIGHTS, not "light" — the older
   * constant in diagrams.mjs had it singular.
   */
  tracks: [
    'kick', 'snare', 'perc', 'sample', 'bass', 'lead', 'arp', 'chord',
    'fx1', 'fx2', 'tape', 'master', 'perform', 'module', 'lights', 'motion',
  ],

  sources: [
    {
      url: 'https://teenage.engineering/guides/op-z/interface-overview',
      covers: ['region geometry', 'control inventory'],
      retrieved: '2026-08-02',
    },
    {
      url: 'https://teenage.engineering/products/op-z',
      covers: ['device dimensions'],
      retrieved: '2026-08-02',
    },
    {
      url: 'https://teenage.engineering/guides/op-z/tracks',
      covers: ['track names and order'],
      retrieved: '2026-08-02',
    },
    {
      url: 'https://github.com/hyphz/opzdoc/wiki/User-Documentation',
      covers: ['LED colour semantics'],
      retrieved: '2026-08-02',
    },
  ],
});
