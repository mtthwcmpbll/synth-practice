# Phase 0 Research: OP-Z Device Face Diagram

**Date**: 2026-08-02
**Input**: [spec.md](./spec.md), [research-geometry.md](./research-geometry.md)

Device geometry was already validated before planning and is not revisited here. This document
records the design decisions the spec left open.

---

## D1. Diagram type is `device`, not `opz`

**Decision**: The new primitive registers as `device`. The profile is chosen by a `device` property
on the spec (`device: "op-z"`), resolved through a registry.

**Rationale**: Constitution Principle III forbids device identifiers in shared drawing code. Naming
the renderer `opz` would bake the first device into the type system and guarantee a rename on the
second. Selecting by id keeps `src/lib/diagrams.mjs` free of the string "op-z" entirely — the only
file naming the instrument is its own profile.

**Alternatives considered**: A renderer per device (`opz`, `op1`, …) — rejected, duplicates all
drawing logic per instrument and violates FR-010. A single renderer with a `switch` on device id —
rejected, same violation wearing a disguise.

---

## D2. Profiles are dependency-free `.mjs` under `src/data/devices/`

**Decision**: `src/data/devices/op-z.mjs` exporting a frozen plain object, with
`src/data/devices/index.mjs` as the registry and `schema.mjs` as the validator.

**Rationale**: `scripts/check-diagrams.mjs` imports the drawing layer directly in bare node — no
Astro, no browser, no transpile. That property is why `npm run check` is fast and why diagram bugs
get caught without a build. A `.ts` profile would need a compile step and break it. JSON would work
but loses comments, and per-fact source citations are required by Principle IV.

**Alternatives considered**: `.json` with a sidecar sources file — rejected, splits a fact from its
provenance. `.ts` alongside `src/data/book.ts` — rejected, breaks bare-node import.

---

## D3. Control identifiers

**Decision**: Dot-namespaced, group-first, lowercase:

```
dial.green   dial.blue   dial.yellow   dial.red
index.project   index.mixer   index.tempo   index.screen
step.1 … step.16          track.kick … track.motion
key.f1 … key.e2          (F-based, two octaves)
track-select   record   play   stop   shift
transpose.down   transpose.up
```

A bare group name (`step`, `dial`) addresses the whole group; an indexed member addresses one
instance. This satisfies FR-004 without a second syntax.

**Rationale**: Authors type these in frontmatter by hand, so they must be guessable and readable in
a diff. Group-first sorts related controls together and makes the namespace self-documenting.

**Alternatives considered**: Flat names (`greendial`, `step5`) — rejected, no way to express "the
whole group" and collides as devices multiply. Numeric ids — rejected, unreadable in frontmatter
and meaningless in a diff.

---

## D4. Region cropping alone does not solve legibility

**This is the finding that reshaped the view design.**

Running the numbers on the nine profile regions at the 104.5 mm print column:

| Region | Native width | Scale at 104.5 mm | Step/key on page |
|---|---:|---:|---:|
| whole face | 212.50 mm | 0.492 | 6.14 mm |
| `step-buttons` | 199.77 mm | 0.523 | 6.53 mm |
| `musical-keyboard` | 174.91 mm | 0.597 | 7.46 mm |
| `color-dials` | 100.04 mm | 1.045 | — |
| `index-buttons` | 44.26 mm | 2.361 | — |
| `transport-buttons` | 25.16 mm | 4.153 | — |

The two regions that most need magnification — steps and keyboard — gain almost none from region
cropping, because each spans nearly the entire device. Cropping to the step row buys **6%**.

**Decision**: Views must also support **spans within a group**, not only whole named regions. A
span is expressed as a group plus an inclusive index range, snapped to musically meaningful
boundaries: multiples of four for steps (bars), octave boundaries for keys.

| Span view | Width | Scale | Per-item |
|---|---:|---:|---:|
| `step.1-8` | 99.89 mm | 1.046 | **13.06 mm** |
| `key` one octave | 87.46 mm | 1.195 | **14.93 mm** |

That is a **2.1×** improvement for steps and **2.4×** for keys — the difference between a button
that can carry a label and one that cannot.

**Alternatives considered**: Wrapping 16 steps onto two rows of 8, as the existing `steps` renderer
does via `rows` — rejected for the *device* diagram because it destroys the to-scale property that
is the entire point of this feature; the existing `steps` primitive already serves that need and
stays available. Rendering wider than the column and letting print clip — rejected outright,
silent clipping is the exact failure mode `render-pdf.mjs` exists to prevent.

---

## D5. View derivation algorithm

**Decision**:

1. If `view` is set explicitly, use it. An explicit choice always wins (FR-008b).
2. Else if nothing is emphasised and no LED states are set, draw the whole face.
3. Else compute the set of emphasised instances and their combined bounding box.
4. Build candidate views: whole face, each named region containing the box, and each snapped group
   span containing the box.
5. Choose the **narrowest candidate that contains every emphasised control** (FR-008c).
6. If any LED state is present, apply the legibility floor from D7; if the chosen view leaves the
   host control below it, tighten to the next narrower candidate that still contains everything.
7. Never drop an emphasised control to obtain a tighter crop — widen instead.

**Rationale**: Step 7 is the safety property worth building the whole algorithm around. The obvious
failure mode of auto-cropping is silent: emphasise `track-select` and `step.12`, get a tight crop,
and the track button disappears from the drawing. The page still builds and still looks fine — it
is merely wrong. Widening is always correct; dropping never is.

**Alternatives considered**: Always requiring an explicit view — rejected, FR-008a asks for
derivation and it removes a decision the author shouldn't have to make. Cropping to the bounding
box exactly — rejected, produces arbitrary ragged crops that violate FR-008d's requirement that a
partial view stay locatable on the device.

---

## D6. LED encoding: area-partition marks, not texture

**Decision**: Each LED colour maps to a mark distinguished by **which fraction of a disc is
filled**, not by texture density:

| Colour | Mark |
|---|---|
| white | open disc, outline only |
| green | fully solid disc |
| red | top half solid |
| yellow | bottom half solid |
| blue | left half solid |
| purple | opposite quadrants solid |

Every mark keeps a black outline at all times. A legend accompanies any drawing using them.

**Rationale**: The existing `dials` renderer encodes colour as a count of hatch lines, which works
at 25 mm dial size but not at a 6 mm step. Six distinguishable hatch counts need roughly 2.6 mm of
stroke stacking before margins, which does not fit. Area partitions differ by large filled regions
rather than fine texture, so they survive both small rendering and a photocopy's contrast crush.
This also satisfies constitution v1.0.1's requirement that the code be a **mark, not a caption**.

**Alternatives considered**: Hatch-line counts extended to six — rejected on the size arithmetic
above. Letter chips (`G`, `R`, `Y`) — rejected, that is a caption and the constitution forbids the
label being the sole carrier. Distinct outline shapes (circle/square/triangle) — rejected, shape
outlines at 2.5 mm are far less separable than filled-area differences, and the shapes would
collide with the geometry of the controls they sit on.

---

## D7. LED legibility floor drives the crop

**Decision**: A control carrying an LED mark must render at **≥ 9 mm** on the page. When LED states
are present, view derivation tightens the crop until the floor is met, or fails the build with a
message naming the control and the achieved size.

**Rationale**: At the whole-face view a step is 6.14 mm; a mark inside it lands near 2.5 mm, where
even area partitions get marginal. At a `step.1-8` span the step is 13.06 mm and the mark is
comfortable. Rather than leaving authors to discover this on paper, the derivation does the
arithmetic. This is the mechanism that ties User Story 2 to User Story 3 — showing an LED is what
forces the zoom.

**Alternatives considered**: Rendering marks at whatever size results — rejected, reintroduces "you
find out on paper", which this codebase already rejects for page overflow. A fixed minimum mark
size independent of the control — rejected, would overflow the control's own bounds.

---

## D8. Colour is fill-only; strokes stay black

**Decision**: Device colour is applied as **fill** on shapes that keep an unconditional black
stroke. No coloured strokes, no coloured text, no tints, no alpha.

**Rationale**: This single rule mechanically guarantees the grayscale invariant the constitution
requires and SC-004a tests. Yellow at ~0.89 luminance is nearly invisible against white paper, so a
yellow-stroked control would effectively vanish on a mono printer. Keeping the outline black means
every shape survives colour removal by construction rather than by careful review. It also makes
the invariant testable: strip every `fill` that is not `#000`/`none`, and the drawing must be
unchanged in structure.

**Alternatives considered**: Coloured strokes for thin elements — rejected, fails grayscale for
yellow and for white LEDs. Darkening colours toward a safe luminance band — rejected, then the
colours no longer match the instrument, which is the entire justification for FR-007b.

---

## D9. Colour values are approximations, and say so

**Decision**: The profile records nominal sRGB values for the four dials and six LED colours,
each carrying a `confidence` field. Dial and LED colours are marked `approximate`.

**Rationale**: Principle IV requires facts to be traceable. The manufacturer publishes colour names
("green dial") but not colour values, and sampling lit LEDs from product photography is unreliable
— exposure and white balance both move the result. Recording an honest approximation with its
confidence is correct; presenting a sampled hex as authoritative would be a fabricated fact of
exactly the kind Principle IV exists to prevent. Because of D8 no meaning depends on these values,
so an imprecise green costs nothing and can be refined against hardware later.

---

## D10. Profile validation runs as its own check

**Decision**: A new `scripts/check-device-profiles.mjs`, added to the `check` script so it runs
first in `npm run zine`. It validates: required fields present, control ids unique and well-formed,
every control's geometry inside the device envelope, group counts matching declared pitches, region
bounds containing their members, LED colours drawn from the declared vocabulary, and every fact
carrying a source.

**Rationale**: Constitution Principle III requires build-time profile validation with an invalid
profile failing the build. Zod in `content.config.ts` validates *authoring*, not profile data, and
runs only under Astro — too late and in the wrong place. A bare-node check matches the existing
`check-diagrams.mjs` pattern and keeps the fast feedback loop.

---

## D11. `TRACK_NAMES` correction

**Decision**: Fix `'light'` to `'lights'`, and make the profile the source of truth. The exported
`TRACK_NAMES` constant is re-derived from the profile so the existing `tracks` renderer keeps
working unchanged.

**Rationale**: Two sources of truth for device naming is the condition Principle III exists to
prevent. Re-deriving rather than duplicating fixes the name in one place. Migrating the `tracks`
renderer itself to be profile-driven is deferred — it works, and rewriting it is not this feature's
job.

---

## Resolved unknowns

| Unknown | Resolution |
|---|---|
| Renderer naming vs. device-agnosticism | D1 |
| Profile file format and location | D2 |
| Control id scheme | D3 |
| Whether region crops deliver legibility | D4 — they do not; spans added |
| Auto-derivation rules and safety | D5 |
| Non-chromatic LED encoding at small size | D6 |
| What forces a zoom | D7 |
| How colour coexists with grayscale legibility | D8 |
| Provenance of colour values | D9 |
| Where profile validation lives | D10 |

No `NEEDS CLARIFICATION` items remain.
