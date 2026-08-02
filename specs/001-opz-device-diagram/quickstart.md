# Quickstart: Validating the Device Diagram

**Date**: 2026-08-02

How to prove this feature works end to end. Every scenario maps to an acceptance criterion in
[spec.md](./spec.md).

## Prerequisites

```bash
npm install
npx playwright install chromium   # if postinstall was skipped
```

Node 22+. No other setup — the drawing layer and both checks run in bare node.

---

## 1. Profile validity (Principle III gate)

```bash
node scripts/check-device-profiles.mjs
```

**Expect**: every profile passes; the OP-Z reports 9 regions and its control count.

**Then break it deliberately** — move a control outside the device envelope, duplicate an id, or
give two LED colours the same mark. Each must fail with a message naming the offending field.
A profile check that cannot fail is not a check.

---

## 2. Geometry stays in its box

```bash
node scripts/check-diagrams.mjs
node scripts/check-diagrams.mjs --write out/diagrams.svg
```

**Expect**: a `device` row alongside the existing six, reporting x/y bounds inside the declared box,
and no `NaN`. Open `out/diagrams.svg` to eyeball all types at once.

Validates FR-015.

---

## 3. To-scale accuracy (SC-005)

With the full-face view at the 104.5 mm column, confirm the rendered aspect matches the physical
device within 1%:

| Quantity | Expected |
|---|---|
| scale at 104.5 mm column | 0.492 |
| drawing height | 28.28 mm |
| step button on page | 6.14 mm |
| white key on page | 6.14 mm |

---

## 4. View derivation (User Story 3)

| Scenario | `highlight` | Expected view |
|---|---|---|
| local emphasis | `["dial.green"]` | crops to the dial cluster |
| explicit override | `["dial.green"]` + `view: "full"` | whole face — explicit wins |
| spanning regions | `["track-select", "step.12"]` | widens; **both** still visible |
| nothing emphasised | `[]` | whole face |
| LED present | `["step.6"]` + `leds` | tightens until step ≥ 9 mm |

**The one that matters**: row three. Confirm `track-select` is actually drawn. Its silent
disappearance is this feature's most plausible bug — the page still builds and still looks right.

Validates FR-008a–d, SC-004c.

---

## 5. Colour-strip invariance (SC-004a)

```bash
node scripts/check-diagrams.mjs
```

**Expect**: an assertion that replacing every non-black fill with `none` leaves the drawing
structurally identical — same element count, same geometry. If removing colour removes an element,
colour was carrying meaning and D8 has been violated.

Then confirm by eye: a colour render and a colourless render side by side must say the same thing.

---

## 6. Print reality (OM-PDF, OM-PRINT)

```bash
npm run zine
```

**Expect**: `check` passes, build succeeds, no page overflow, page count divisible by 4, and both
`out/opz-zine-pages-a5.pdf` and `out/opz-zine-PRINT-a4.pdf` written.

Then, on paper — the part no automated check covers:

1. Print `out/opz-zine-PRINT-a4.pdf` **in grayscale** on A4, double-sided, flip short edge, 100%.
2. Confirm every LED mark is distinguishable from every other in the same drawing.
3. Confirm emphasis reads as clear figure/ground with the colour gone.
4. Photocopy one page and check it survives the contrast crush.
5. Fold and staple; confirm no diagram is split or clipped at the fold.

Validates OM-PRINT, SC-004.

---

## 7. Mobile (OM-WEB)

```bash
npm run dev
```

At a **360 px** viewport: no horizontal scroll, device drawing scales to column width, emphasis and
LED marks readable without zooming.

---

## 8. Authoring failure modes (FR-005)

Each of these must fail the build with a message naming the value and the file:

```yaml
highlight: ["dial.purple"]   # no such dial
highlight: ["step.17"]       # out of range
leds: { shift: "green" }     # control has no LED
view: "the-knobs"            # unknown view
device: "op-1"               # unknown profile
```

**Expect**: five failures, five useful messages. A silent pass here means a typo can reach print.

---

## Done when

- [ ] Both checks pass, and each fails when deliberately broken
- [ ] Full-face scale is 0.492 and height 28.28 mm
- [ ] All five derivation scenarios behave, especially the spanning case
- [ ] Colour-strip invariance holds by assertion and by eye
- [ ] `npm run zine` completes; grayscale print and photocopy legible
- [ ] 360 px viewport clean
- [ ] All five authoring errors fail loudly
