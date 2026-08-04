# OP-Z Field Manual

A practice zine for the Teenage Engineering OP-Z. Forty-one exercises that drill
instrument mechanics and music theory together, with an ear/tone layer on every
page — a twelve-exercise harmony section covering intervals, seventh chords, sus
and add colours, and chord progressions from the twelve-bar blues to secondary
dominants, borrowed chords, and modes; then a sixteen-exercise drum-programming
set that walks the common patterns of house, techno, breakbeat, hip-hop, trap,
reggaeton, afrobeats, polyrhythm, drum & bass, UK garage, dubstep, reggae, disco,
electro, baile funk, and gqom.

Authored as an Astro site. Read it on your phone, then print it as a
saddle-stitched A4 booklet.

### **[Read it online → mtthwcmpbll.github.io/synth-practice](https://mtthwcmpbll.github.io/synth-practice/)**

Published from `main` on every push by
[`.github/workflows/deploy-pages.yml`](.github/workflows/deploy-pages.yml), which
runs the full `npm run zine` pipeline rather than just `astro build` — so a prose
edit that pushes a lesson off the bottom of a page fails CI instead of quietly
shipping a clipped page.

---

## Quick start

```bash
npm install
npx playwright install chromium   # if the postinstall step was skipped
npm run dev                       # http://localhost:4321  — the reader
npm run zine                      # -> out/*.pdf
```

`npm run zine` runs four steps in order:

| step | what it does |
|---|---|
| `npm run check` | validates every device profile, then renders every diagram type and asserts the geometry lands inside its box |
| `npm run build` | Astro static build; validates every lesson against the Zod schema |
| `npm run pdf` | Playwright prints `/print` to `out/opz-zine-pages-a5.pdf`, failing if any page overflows |
| `npm run impose` | pdf-lib reshuffles those pages onto `out/opz-zine-PRINT-a4.pdf` |

### Printing

Print **`out/opz-zine-PRINT-a4.pdf`** on A4, **double-sided, flip on SHORT
edge**, scale **100% / Actual Size**. Four sheets. Fold the stack in half
together and staple twice on the fold.

If the back sides come out upside down, switch the duplex flip to long edge and
test with one sheet before committing the rest.

---

## Two artifacts, one source

- **`/`** — the reader. One scrolling column, phone-sized type, live diagrams.
  This is where you read and revise.
- **`/print`** — 16 A5 pages in **reading order**, one `<section class="page">`
  each. This is what becomes the PDF.

The A5 PDF is worth keeping as its own artifact: it is simultaneously the
imposer's input and the thing you proofread before committing to paper.

---

## Writing a lesson

Lessons are content-collection entries in `src/content/exercises/`. Everything
lives in frontmatter, validated by `src/content.config.ts`:

```yaml
---
num: "07"
order: 7
tag: "THEORY"            # MECHANICS | THEORY | EAR
title: "Minor, and the relative minor"
why: "One or two sentences on why this earns a page."
setup: "What to touch on the OP-Z before starting."
do:
  - "Step one."
  - "Step two."          # 2-5 steps
listen: "The ear/tone layer. This is what makes it more than finger drilling."
levelUp: "What you do on the fourth or fifth pass."
diagrams:
  - type: "keyboard"
    h: 36                # drawing height in millimetres
    octaves: 2
    marks: { "0": "C", "9": "A" }
    brackets:
      - [0, 12, "C major"]
      - [9, 21, "A minor"]
---
```

**Why frontmatter and not markdown prose?** The layout maps 1:1 onto these
fields, and the schema is what makes "exactly one exercise per page"
enforceable. The markdown body below the fold is optional and renders on the
reader only, so it can never break the print layout. If you'd rather write the
`do` list as a real ordered list, move it to the body and render `<Content />`
inside the DO section of `ExerciseBody.astro` — the layout doesn't care.

### Page count

Saddle stitch needs a page count divisible by four. The book is currently
cover + how-to + 41 exercises + back cover = 44. **Add exercises in fours**, or
pad with blank pages. `print.astro` throws at build time and `impose.mjs`
refuses to run otherwise.

---

## Diagrams

Seven primitives in `src/lib/diagrams.mjs`: `keyboard`, `steps`, `notegrid`,
`dials`, `fifths`, `tracks`, `device`. Each takes a spec and returns SVG drawn
in a millimetre coordinate system with the origin at the top-left.

The module is **dependency-free ESM on purpose**. It runs in plain node, which
is what makes `npm run check` possible without spinning up Astro or a browser.
`Diagram.astro` is just the seam.

Everything is strokes and solid fills — no tints, no alpha, no raster — so it
survives a cheap laser printer and a photocopy. **Colour is allowed only where
it reproduces a real colour of the instrument** (a dial's own colour, an LED's
lit colour), it is applied as fill while every shape keeps a black stroke, and
nothing may depend on it. `npm run check` asserts that stripping every colour
changes no geometry and removes no element.

Two behaviours worth knowing:

- **Bracket lanes.** Overlapping `brackets` spans stack vertically instead of
  drawing on top of each other. Two brackets sharing a start point (minor 3rd /
  major 3rd) need extra `h`; budget ~4mm per extra lane.
- **Marks.** Keys are semitone indices from the lowest C, so `0` is C and `12`
  is the C an octave up. A mark on a white key draws a filled dot with reversed
  text; on a black key it draws an open dot. Both read in black and white.

### The `device` diagram

Draws a to-scale instrument face from profile data in `src/data/devices/`, so
an exercise can point at real hardware:

```yaml
- type: "device"
  h: 24
  highlight: ["step.6"]        # or ["dial"] for a whole group
  leds: { step.6: "purple" }
  caption: "hold step 6 and nudge it late"
```

Control ids, LED colours and view names are listed in
[`specs/001-opz-device-diagram/contracts/diagram-spec.md`](specs/001-opz-device-diagram/contracts/diagram-spec.md).
A typo fails the build and tells you what you probably meant.

Three things it does on your behalf:

- **Crops itself.** `view` defaults to `auto`: the drawing zooms to the
  narrowest view containing everything you emphasised. Cropping to a *region*
  is usually not enough — the step row spans almost the whole device, so
  `step-buttons` buys 6% magnification while `step.1-8` buys 113%. Spans snap
  to bars of four for steps and to octaves for keys. It **widens rather than
  dropping** a control that falls outside; a silently cropped-away control
  would still build and still look right.
- **Refuses to draw an LED you couldn't read.** A step is 6.14mm at full-device
  width, so an LED mark there is unreadable. Setting `leds` engages a 9mm floor
  and, if the view can't meet it, fails the build instead of the photocopier.
- **Names controls only when they fit.** Below 7mm a step carries no number,
  which keeps the full-device view clean and cropped views legible.

Every control is a **round button** in a square cell — the instrument has no
piano-shaped keys. The keyboard band is two rows of buttons: ten value keys on
top in the 3-2-3-2 grouping where a piano's black keys would sit, and fourteen
evenly spaced component keys below. Those fourteen share the step buttons'
12.49mm pitch and sit directly under steps 3-16.

The OP-Z geometry is derived from teenage engineering's own published interface
layout and checked against the published device size to 0.17%; see
`src/data/devices/op-z.mjs` and `specs/001-opz-device-diagram/research-geometry.md`.
The `device` keyboard is **F-based**, matching the hardware; the generic
`keyboard` primitive stays C-based, because it draws theory rather than an
instrument.

To eyeball them all at once:

```bash
node scripts/check-diagrams.mjs --write out/diagrams.svg
```

---

## How the print layout works

- `@page { size: 148.5mm 210mm; margin: 0 }` and `.page { height: 210mm;
  overflow: hidden }`.
- **Recto pages** (odd folios) have the fold on the **left**, so the wide inner
  margin goes left and the practice log strip sits on the right. Verso is
  mirrored. Getting this backwards is invisible on screen and obvious the
  moment you fold the paper.
- The two `<span class="flex">` spacers in `ExerciseBody.astro` absorb leftover
  vertical space, pinning LISTEN FOR and LEVEL UP to the foot of the page while
  diagrams float in whatever gap is left.
- **Overflow is a build failure.** CSS clips silently, so `render-pdf.mjs`
  compares `scrollHeight` to `clientHeight` on every page and exits non-zero.
  Without that, a lesson that grows by one sentence quietly loses its last line
  and you find out on paper.

## Why imposition is a separate step

CSS paged media gives you a linear stream of pages. There is no primitive for
"compose sheet 3 from pages 12 and 5." So `/print` emits pages in reading order
and `scripts/impose.mjs` reshuffles the finished PDF:

```
sheet 1   front 16 | 1     back  2 | 15
sheet 2   front 14 | 3     back  4 | 13
sheet 3   front 12 | 5     back  6 | 11
sheet 4   front 10 | 7     back  8 | 9
```

A5 portrait is 420.94 × 595.28pt; two side by side is exactly A4 landscape, so
no scaling is ever involved. The only contract between the two halves is *every
page is the same size* and *the count is a multiple of four*.

---

## Known caveats

- **Fonts.** `src/styles/tokens.css` uses a system stack. Chrome resolves
  Helvetica on macOS and usually Liberation Sans on Linux, and their metrics
  differ — so the overflow check can pass on your laptop and fail in CI. If you
  want reproducible output, drop a `.woff2` into `public/fonts/` and
  `@font-face` it. Do this before you add many more lessons.
- **Playwright needs a real Chromium.** `npx playwright install chromium`. In
  CI, use `--with-deps`.
- **Type sizes are in points** because the layout was ported from a ReportLab
  build specified in points, and keeping the numbers identical made the port
  checkable. Boxes and margins are in millimetres because paper is.

## Layout

```
src/
  content/
    exercises/*.md     one lesson per file — this is what you edit
    matter/*.md        how-to page and back cover
  content.config.ts    Zod schema; a typo here fails the build
  data/devices/        device profiles — the only place an instrument is described
  lib/diagrams.mjs     dependency-free SVG drawing primitives
  components/          Diagram, ExerciseBody, LogStrip, Cover, BackMatter
  pages/
    index.astro        the reader
    print.astro        16 A5 pages, reading order
  styles/              tokens (shared) + print + reader
scripts/
  check-device-profiles.mjs  profile schema assertions, incl. deliberate breakage
  check-diagrams.mjs   geometry assertions, no browser needed
  render-pdf.mjs       Playwright -> A5 PDF, with overflow detection
  impose.mjs           pdf-lib -> A4 saddle-stitch sheets
reference/             PDFs from the original Python build, for comparison
```
