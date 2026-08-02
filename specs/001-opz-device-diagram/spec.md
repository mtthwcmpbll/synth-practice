# Feature Specification: OP-Z Device Face Diagram

**Feature Branch**: `001-opz-device-diagram`

**Created**: 2026-08-02

**Status**: Draft

**Input**: User description: "An accurate, to-scale diagram of the OP-Z device face, usable as a
reference illustration across practice exercises. Exercises need to point at specific hardware:
'hold track and turn the green dial', 'press step 5', 'the LED goes purple'."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Point at a control by name (Priority: P1)

An exercise author writing a lesson needs to tell the reader which physical control to touch. They
name the control in the exercise's diagram declaration, and the published exercise shows a drawing
of the OP-Z with that control visually picked out from the rest of the device.

**Why this priority**: This is the whole reason the feature exists. Without it, every exercise that
mentions hardware relies on the reader already knowing where that hardware is — which is exactly
the knowledge a beginner-facing practice zine cannot assume. Delivering only this story produces a
usable MVP.

**Independent Test**: Write one exercise that names a single control, build the zine, and confirm
the control is unambiguously identifiable in the web page, both PDF geometries, and a grayscale
print — without reading the caption.

**Acceptance Scenarios**:

1. **Given** an exercise that names one control, **When** the zine is built, **Then** the device
   drawing appears with exactly that control emphasised and all other controls drawn plainly.
2. **Given** an exercise that names several controls at once, **When** the zine is built, **Then**
   every named control is emphasised in the same drawing.
3. **Given** an exercise that names a control that does not exist, **When** the zine is built,
   **Then** the build fails with a message identifying the unknown name and the exercise file.
4. **Given** an exercise that names an indexed control such as a single step or a single key,
   **When** the zine is built, **Then** only that one instance is emphasised, not the whole group.

---

### User Story 2 - Show what an LED is doing, without colour (Priority: P2)

An exercise author needs to describe LED feedback — a step lit white for the selected track, a step
lit purple for micro-timing, sequencer events pulsing green. On screen and on a colour print, the
drawing should show the real colour, because matching what the reader sees on the instrument is the
fastest way to be understood. On a photocopy it must still work with the colour gone.

**Why this priority**: LED feedback is how the OP-Z communicates state, so exercises about
sequencing and track selection are much weaker without it. It depends on User Story 1's control
addressing, so it follows rather than leads.

**Independent Test**: Write one exercise that shows two different LED colour states on two
different controls, print it in grayscale, and confirm a reader can tell the two states apart and
match each to its legend entry.

**Acceptance Scenarios**:

1. **Given** a control marked with an LED colour state, **When** the drawing is rendered, **Then**
   the state is conveyed by a non-chromatic visual code, and the real device colour may be applied
   on top of it.
2. **Given** a drawing containing one or more LED states, **When** it is rendered, **Then** a
   legend identifies each code used in that drawing.
3. **Given** a drawing printed in grayscale at the print column width, **When** a reader compares
   any two distinct LED codes, **Then** the two are distinguishable without magnification.
4. **Given** any drawing, **When** every colour is stripped from it, **Then** no information is
   lost — the drawing conveys exactly what it conveyed before.

---

### User Story 3 - Zoom in when the whole device is too small (Priority: P3)

An exercise about the sequencer needs per-step detail. At full device width inside the print
column, individual step buttons are roughly 6 mm across, which is too small to carry a label. When
the exercise only touches one part of the device, the drawing zooms to that part instead of showing
the whole instrument at a size nobody can read.

**Why this priority**: It is a legibility mechanism rather than a new capability. Stories 1 and 2
are usable without it for whole-device orientation and for the larger controls, but any exercise
addressing individual steps or individual keys is unreadable in print without it.

**Independent Test**: Write an exercise that emphasises three individual steps, print it, and
confirm the per-step detail is legible where the same detail on a full-device view is not.

**Acceptance Scenarios**:

1. **Given** an author selects a named region instead of the whole face, **When** the drawing is
   rendered, **Then** only that region is drawn, scaled up to the available width.
2. **Given** an exercise whose emphasised controls all fall within one region, **When** the drawing
   is rendered without the author naming a view, **Then** the drawing crops to that region on its
   own.
3. **Given** an author explicitly requests the whole face, **When** the emphasis is local, **Then**
   the whole face is drawn anyway — the automatic behaviour never overrides an explicit choice.
4. **Given** emphasised controls in two different regions, **When** the drawing is rendered,
   **Then** all of them appear; none is cropped away.
5. **Given** a partial view, **When** it is rendered, **Then** it remains recognisable as part of
   the device rather than an unlabelled abstract grid.
6. **Given** any view, whole or partial, **When** it is rendered at the print column width,
   **Then** no drawn feature is smaller than the legibility floor defined in the Assumptions.

---

### Edge Cases

- An author names a control group (all sixteen steps) where an indexed instance was meant, or the
  reverse. Both must be expressible and must produce visibly different drawings.
- An author requests an index outside a group's range, such as step 17 or key 15.
- An author emphasises so many controls that nothing stands out. The drawing must still render;
  legibility of over-emphasis is the author's editorial problem, not a build failure.
- An LED state is declared on a control that has no LED.
- A partial view is requested for a region that does not exist.
- Emphasised controls sit in two regions at opposite ends of the device, so the smallest containing
  view is effectively the whole face and no zoom benefit is available.
- An exercise emphasises nothing at all, leaving no basis on which to derive a view.
- A derived view would crop so tightly that the result is no longer recognisable as the device.
- The same drawing declares both an emphasis and an LED state on one control.
- A second device profile is added later whose face has a different control set entirely.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The system MUST render a drawing of the OP-Z face whose proportions match the physical
  device, using the validated geometry recorded in this feature's research input.
- **FR-002**: Every addressable control MUST have a stable, documented name that exercise authors
  use to reference it, and that name MUST remain valid across rebuilds.
- **FR-003**: Authors MUST be able to emphasise one or more controls within a single drawing.
- **FR-004**: Authors MUST be able to address a single instance within a repeated group (one step,
  one key, one dial, one index button) as well as the group as a whole.
- **FR-005**: Referencing an unknown control name, an out-of-range index, or an unknown view MUST
  fail the build with a message naming the offending value and the file that declared it.
- **FR-006**: The system MUST convey LED and control colour states through a non-chromatic visual
  code — a mark, not a caption — and MUST include a legend for every code appearing in a drawing.
  This code is the primary channel and MUST be sufficient on its own.
- **FR-007**: The system MUST support at minimum the LED colours documented for the device: white,
  green, red, yellow, blue, and purple.
- **FR-007a**: The system MAY additionally render a control or LED in its real colour, as a second
  channel layered on the code required by FR-006. Removing the colour MUST NOT remove any meaning.
- **FR-007b**: Colour, where used, MUST reproduce an actual colour of the physical device — a
  dial's own colour, an LED's lit colour. Decorative colour, categorical colour, and colour used
  to signal emphasis are prohibited, so that colour in a drawing always means "this is the colour
  you will see on the instrument".
- **FR-008**: The system MUST support both a whole-face view and partial views of named regions.
  The set of named regions comes from the device profile, not from the drawing logic.
- **FR-008a**: When every emphasised control falls inside a single named region, the system MUST be
  able to derive the view automatically and crop to that region, without the author naming it.
- **FR-008b**: An author MUST be able to override the derived view — forcing the whole face when
  the emphasis is local, or forcing a region when it is not.
- **FR-008c**: When emphasised controls span more than one region, the system MUST fall back to the
  smallest view containing all of them, and MUST NOT silently drop an emphasised control that lies
  outside the chosen view.
- **FR-008d**: A partial view MUST carry enough context to locate itself on the whole device — a
  cropped region must not read as a free-floating grid of anonymous boxes.
- **FR-009**: All device-specific facts — dimensions, control names, positions, group sizes, LED
  vocabulary — MUST live in declarative profile data separate from the drawing logic.
- **FR-010**: Adding a second device profile MUST NOT require changing the drawing logic, and the
  drawing logic MUST contain no device-specific identifiers.
- **FR-011**: The device keyboard MUST be drawn and labelled F-based across two octaves with
  fourteen white keys, matching the hardware.
- **FR-012**: The device keyboard MUST be visually and nominally distinct from the existing
  general-purpose theory keyboard drawing, so an author cannot mistake one for the other.
- **FR-013**: Drawings MUST be produced from the same declaration for web, PDF, and print, with no
  medium-specific authoring.
- **FR-014**: The drawing MUST use only strokes and solid fills — no tints, no transparency, no
  raster images. Fills are black except where FR-007a and FR-007b permit a device colour, and the
  drawing MUST remain fully legible when every colour is removed.
- **FR-015**: An automated check MUST verify that every drawn feature falls inside the drawing's
  declared bounds and that no coordinate is invalid.

### Output Media Requirements *(mandatory for any feature that renders content)*

- **OM-WEB**: At a 360 px viewport the whole-face drawing scales to full column width and remains
  recognisable; emphasised controls and LED codes stay distinguishable without zooming. Device
  colours render here. The drawing never forces horizontal scrolling.
- **OM-PDF**: The drawing renders in both the `paper` geometry and the `handheld` geometry, laid out
  for each rather than scaled from one to the other. Device colours render in both. It never splits
  across a page boundary.
- **OM-PRINT**: On a colour printer, device colours reproduce. On a mono printer or a photocopier —
  the assumed worst case — emphasis still reads as a clear figure/ground difference and each LED
  code is still distinguishable from every other code in the same drawing. Nothing depends on hue,
  tint, or line weight alone.

### Key Entities

- **Device Profile**: One physical instrument. Holds its display name, physical dimensions, the
  controls on its face, its LED vocabulary, and its named regions. The OP-Z is the first; the
  structure must accommodate others.
- **Control**: One addressable element of a device face. Has a stable name, a human-readable label,
  a position and size, a group membership, a count when it repeats, and whether it carries an LED.
- **Region**: A named, drawable subset of a device face used for partial views.
- **Emphasis**: An author's request to pick out a control, optionally a specific instance within it.
- **LED State**: An author's request to show a named colour state on a control that has an LED,
  rendered as a non-chromatic code plus a legend entry.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: An author can produce a device drawing with a named control emphasised by writing a
  single declaration, with no drawing or coordinate work.
- **SC-002**: Every control named in the device's published documentation is addressable; a reviewer
  checking the documented control list against the addressable list finds no gaps.
- **SC-003**: A reader shown a printed exercise identifies the intended control on their physical
  device on the first attempt, without consulting the manufacturer's documentation.
- **SC-004**: Given a grayscale print, a reader correctly matches every LED code in a drawing to its
  legend entry.
- **SC-004a**: Stripping all colour from any drawing removes no information — a reviewer comparing
  the colour and colourless renderings finds the same meaning available in both.
- **SC-004b**: Every colour appearing in a drawing corresponds to a colour actually present on the
  physical instrument; a reviewer finds no decorative or categorical colour.
- **SC-004c**: An exercise that addresses individual steps or individual keys is legible in print
  without the author having made any explicit layout decision.
- **SC-005**: Drawing proportions are within 1% of the physical device's published dimensions.
- **SC-006**: A mistyped control name never reaches a published page — it stops the build instead.
- **SC-007**: Adding a hypothetical second device requires only new profile data, verified by a
  reviewer confirming no shared drawing logic changed.

## Assumptions

- The validated geometry supplied as research input is authoritative: control regions in millimetres
  on a 212.5 × 57.5 mm face, derived from the manufacturer's own published interface layout and
  cross-checked against published device dimensions to within 0.17%.
- Step buttons and white keys share a 12.49 mm pitch, so the two rows can be drawn column-aligned.
  This is treated as a real design property of the device, not a coincidence to preserve by hand.
- Partial views are needed because the device is 212.5 mm wide and the print column is 104.5 mm,
  putting a full-face drawing at roughly half scale.
- The existing general-purpose theory keyboard drawing is C-based and remains unchanged. Only the
  device drawing is F-based. These serve different purposes and both are correct in their own
  context.
- The existing track name list has one label differing from the manufacturer's documentation
  (`light` where the manufacturer says `lights`). Correcting it is in scope for this feature since
  the device profile becomes the source of truth for device naming.
- LED colour semantics are drawn from community documentation where the manufacturer's official
  guide does not consolidate them; the profile records the source alongside the data.
- Colour is permitted in web and PDF output when it reproduces a real colour of the instrument.
  This is a relaxation of a codebase convention, not of the constitution: the existing drawing
  module's header rule of "strokes and solid black fills only" is stricter than the constitution's
  Output Constraints, which only ever required grayscale legibility and forbade colour as the sole
  carrier of meaning. Implementation must relax that module-level rule while preserving both
  constitutional constraints. No amendment is required.
- The worst-case reproduction target remains a mono laser printer or a photocopier, so the
  non-chromatic encoding stays primary and colour is strictly additive. A drawing is designed in
  black and white first, then coloured.
- The existing `dials` renderer already encodes the four dial colours as hatch counts. It becomes
  eligible for real colour under the same rule, but changing it is follow-on work and outside this
  feature's scope.
- Diagram annotation text is a distinct category from body text and is governed by its own
  legibility floor of 4 pt at final printed size, per constitution v1.0.1. The existing drawing
  system's 4–6.5 pt labels are therefore compliant. An annotation label may never be the sole
  carrier of meaning: position, shape, or fill must also encode it, so a label that reproduces
  poorly degrades the drawing rather than destroying it. This directly shapes the LED encoding in
  FR-006 — the code must be a mark, not a caption.

## Dependencies

- An existing static site with build-time PDF generation, an established black-and-white drawing
  system, validated diagram declarations in exercise frontmatter, and an automated geometry check.
- The manufacturer's published interface layout and device dimensions, already captured as research
  input to this feature.
