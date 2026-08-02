---

description: "Task list for OP-Z Device Face Diagram"
---

# Tasks: OP-Z Device Face Diagram

**Input**: Design documents from `/specs/001-opz-device-diagram/`

**Prerequisites**: [plan.md](./plan.md), [spec.md](./spec.md), [research.md](./research.md),
[data-model.md](./data-model.md), [contracts/diagram-spec.md](./contracts/diagram-spec.md),
[quickstart.md](./quickstart.md)

**Tests**: Per Constitution Principle VI, test tasks are REQUIRED here — this feature is
content-generation logic plus device profile schema validation, which is exactly the required
category. Tests follow this repo's idiom: assertions inside the bare-node check scripts, not a
separate framework.

**Organization**: Grouped by user story so each ships independently.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: US1, US2, US3
- File paths are exact

## Path Conventions

Single project, repository root. Drawing layer is dependency-free ESM in `src/lib/`; profiles in
`src/data/devices/`; checks in `scripts/`.

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Places for the new code to live.

- [X] T001 Create `src/data/devices/index.mjs` exporting a `getProfile(id)` registry that throws a message naming the unknown id and listing valid ids
- [X] T002 [P] Add device colour custom properties to `src/styles/tokens.css` under a `--dev-*` prefix, with a comment recording that values are approximate per research D9

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: The profile and its validation. Every user story reads from this.

**⚠️ CRITICAL**: No user story work can begin until this phase is complete.

- [X] T003 Create `src/data/devices/schema.mjs` — dependency-free `validateProfile(profile)` implementing every rule in the DeviceProfile table of `specs/001-opz-device-diagram/data-model.md`, returning a list of problems rather than throwing
- [X] T004 Create `src/data/devices/op-z.mjs` — the OP-Z profile: envelope 212.5 × 57.5 mm, the nine regions and group boxes from `specs/001-opz-device-diagram/research-geometry.md`, F-based white keys `key.f1`–`key.e2` with black keys interleaved, six LED colours with their marks per research D6, palette, and a `sources` entry per fact group
- [X] T005 Create `scripts/check-device-profiles.mjs` that validates every registered profile and exits non-zero with the offending field on failure
- [X] T006 Wire `check-device-profiles.mjs` into the `check` script in `package.json` so it runs ahead of `check-diagrams.mjs` in `npm run zine`
- [X] T007 Add negative-case assertions to `scripts/check-device-profiles.mjs`: control outside the envelope, duplicate control id, two LED colours sharing a mark, `count × pitch` disagreeing with the group box, and a fact with no source — each must be detected
- [X] T008 [P] Add control resolution helpers to `src/lib/diagrams.mjs` — resolve a control or group id to its box from a profile, and compute a member's box from group box, pitch and index
- [X] T009 [P] Fix `TRACK_NAMES` in `src/lib/diagrams.mjs`: `'light'` → `'lights'`, re-derived from the OP-Z profile so the profile is the single source of device naming and the existing `tracks` renderer keeps working unchanged

**Checkpoint**: `node scripts/check-device-profiles.mjs` passes, and fails when the profile is deliberately broken.

---

## Phase 3: User Story 1 - Point at a control by name (Priority: P1) 🎯 MVP

**Goal**: An author names a control; the exercise shows the device with that control picked out.

**Independent Test**: Write one exercise naming a single control, build, and confirm the control is unambiguously identifiable in web, both PDFs, and a grayscale print — without reading the caption.

### Tests for User Story 1 (REQUIRED for generation logic, profile validation, and bug fixes) ⚠️

> **NOTE: Authoring order is not mandated (Constitution VI is pragmatic, not test-first), but a
> regression test for a bug fix MUST be shown failing before the fix lands.**

- [X] T010 [P] [US1] Add a `device` full-view sample to `SAMPLES` in `scripts/check-diagrams.mjs` so the existing in-box geometry and NaN assertions cover it
- [X] T011 [P] [US1] Add an assertion to `scripts/check-diagrams.mjs` that the full-view drawing's scale is 0.492 and its height 28.28 mm at the 104.5 mm column, proving SC-005 to within 1%

### Implementation for User Story 1

- [X] T012 [US1] Implement the `device` renderer in `src/lib/diagrams.mjs`: take `{profile, view, w, h}`, compute one scale factor for the whole view, and draw the face outline, all group boxes and all members as strokes — no device identifiers anywhere in this function
- [X] T013 [US1] Implement emphasis in the `device` renderer: resolve each `highlight` entry to controls and draw them with a figure/ground difference that survives colour removal, in `src/lib/diagrams.mjs`
- [X] T014 [US1] Implement colour fill in `src/lib/diagrams.mjs` per research D8 — colour applies to `fill` only, every shape keeps an unconditional black stroke, no coloured strokes or text
- [X] T015 [US1] Register `device` in `RENDERERS` in `src/lib/diagrams.mjs`
- [X] T016 [US1] Add `'device'` to the `type` enum in `src/content.config.ts` and add its props: `device`, `view`, `highlight`, `leds`, `labels`
- [X] T017 [US1] Add cross-field validation to `src/content.config.ts` so an unknown control id, unknown group id, unknown profile id or out-of-range index fails the build naming the value and the file (FR-005)
- [X] T018 [US1] Adopt the diagram in one existing exercise in `src/content/exercises/` that already references a specific control, replacing prose-only guidance
- [X] T019 [US1] Run `npm run zine` and confirm no page overflows and the page count stays divisible by four

**Checkpoint**: User Story 1 fully functional and independently testable.

---

## Phase 4: User Story 2 - Show what an LED is doing, without colour (Priority: P2)

**Goal**: LED state readable on screen, on a colour print, and on a photocopy.

**Independent Test**: One exercise showing two different LED states on two controls; print in grayscale and confirm a reader tells them apart and matches each to the legend.

### Tests for User Story 2 (REQUIRED for generation logic, profile validation, and bug fixes) ⚠️

- [X] T020 [P] [US2] Add a `device` sample with two distinct LED states to `SAMPLES` in `scripts/check-diagrams.mjs`
- [X] T021 [P] [US2] Add a colour-strip invariance assertion to `scripts/check-diagrams.mjs`: replacing every non-black fill with `none` must leave element count and geometry unchanged, proving SC-004a and research D8
- [X] T022 [P] [US2] Add an assertion that the six LED marks are pairwise distinct in the emitted geometry, so two colours can never collapse to the same drawing, in `scripts/check-diagrams.mjs`

### Implementation for User Story 2

- [X] T023 [US2] Implement the six LED marks in `src/lib/diagrams.mjs` per research D6 — open, solid, top-half, bottom-half, left-half, opposite-quadrants — each retaining a black outline
- [X] T024 [US2] Apply the real device colour as fill on the filled portion of each mark, reading from the profile palette, in `src/lib/diagrams.mjs`
- [X] T025 [US2] Implement the legend: every LED code appearing in a drawing gets an entry, drawn inside the declared `h` (FR-006), in `src/lib/diagrams.mjs`
- [X] T026 [US2] Implement the 9 mm legibility floor from research D7 — when an LED is present, fail with a message naming the control and its achieved size if the floor is unmet, in `src/lib/diagrams.mjs`
- [X] T027 [US2] Extend `src/content.config.ts` validation so an LED colour outside the profile vocabulary, or an LED on a control whose group has `hasLed: false`, fails the build
- [X] T028 [US2] Adopt LED states in an exercise that discusses sequencer or track-select feedback in `src/content/exercises/`

**Checkpoint**: User Stories 1 and 2 both work independently.

---

## Phase 5: User Story 3 - Zoom in when the whole device is too small (Priority: P3)

**Goal**: Step- and key-level exercises legible in print, with no layout decision by the author.

**Independent Test**: An exercise emphasising three individual steps; confirm per-step detail is legible where the same detail on a full-device view is not.

### Tests for User Story 3 (REQUIRED for generation logic, profile validation, and bug fixes) ⚠️

- [X] T029 [P] [US3] Add `device` samples for a region view, a span view, and an auto-derived view to `SAMPLES` in `scripts/check-diagrams.mjs`
- [X] T030 [P] [US3] Add the containment assertion to `scripts/check-diagrams.mjs`: for emphasis spanning two regions, every emphasised control must appear in the output. This is the feature's most plausible silent bug — a dropped control still builds and still looks right
- [X] T031 [P] [US3] Add an assertion that a `step.1-8` span renders a step at 13.06 mm against 6.14 mm at full view, proving the zoom actually magnifies (research D4), in `scripts/check-diagrams.mjs`

### Implementation for User Story 3

- [X] T032 [US3] Implement region views in `src/lib/diagrams.mjs` — crop to a named region's box and rescale to the available width
- [X] T033 [US3] Implement span views in `src/lib/diagrams.mjs` — `<group>.<from>-<to>`, snapped outward to the group's `snap` boundary (4 for steps, 7 for white keys)
- [X] T034 [US3] Implement the derivation algorithm from research D5 in `src/lib/diagrams.mjs`, choosing the narrowest candidate view containing every emphasised control
- [X] T035 [US3] Implement the widen-never-drop rule (FR-008c) so a view that cannot contain everything widens rather than cropping a control away, in `src/lib/diagrams.mjs`
- [X] T036 [US3] Wire the LED legibility floor into derivation so an LED state tightens the crop until the host control reaches 9 mm, in `src/lib/diagrams.mjs`
- [X] T037 [US3] Implement context retention per FR-008d so a cropped view stays locatable on the device rather than reading as an anonymous grid, in `src/lib/diagrams.mjs`
- [X] T038 [US3] Extend `src/content.config.ts` validation so an unknown region id or malformed span fails the build
- [X] T039 [US3] Adopt an auto-derived view in a sequencer exercise in `src/content/exercises/`

**Checkpoint**: All three user stories independently functional.

---

## Phase 6: Polish & Cross-Cutting Concerns

- [X] T040 [P] Update the Diagrams section of `README.md` — seven primitives not six, the device profile concept, and the colour rule now that strokes-and-black-fills-only is no longer the whole story
- [X] T041 [P] Document the control id vocabulary in `README.md` by referencing `specs/001-opz-device-diagram/contracts/diagram-spec.md` rather than duplicating it
- [X] T042 Run `node scripts/check-diagrams.mjs --write out/diagrams.svg` and eyeball all seven types together

### Constitution Verification (required for any change to rendered output)

- [X] T043 Verify web output at 360 px viewport width — no horizontal scroll, no clipping
- [X] T044 Verify PDF output in `paper` geometry — margins, type size, no split diagrams
- [X] T045 Verify PDF output in `handheld` geometry — laid out for the size, not a scaled crop
- [X] T046 Verify grayscale print legibility — no meaning carried by colour alone
- [X] T047 Verify build determinism — same commit produces byte-identical artifacts
      **Result**: `dist/` is byte-identical across repeated builds on one machine. The
      cross-machine guarantee Principle V asks for remains unmet for the reason recorded as
      Complexity Tracking C2 — the system font stack resolves to different metrics on macOS and
      Linux. Not addressed here; it needs its own changeset.

> **T044/T045 note**: this project emits A5 pages and imposed A4, not the `paper`/`handheld`
> geometries the constitution names. Recorded as Complexity Tracking **C1** in [plan.md](./plan.md);
> read these two as "the A5 page stream" and "the imposed A4 sheets" until the constitution is
> amended. **T047 is expected to fail** — see Complexity Tracking **C2**, the system font stack
> makes metrics machine-dependent. Record the result; do not fix it inside this feature.

- [ ] T048 Photocopy one printed page and confirm the LED marks and emphasis survive the contrast crush — the worst-case reproduction target, and the one no automated check covers
      **Not done — requires physical paper and a photocopier.** The nearest proxy was run: the
      reader was rendered under `grayscale(1) contrast(1.15)`, which caught a real regression
      (four colour dials collapsing into four indistinguishable greys) that is now fixed by
      labelling each dial with its name. The photocopy itself is still yours to run.

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: no dependencies
- **Foundational (Phase 2)**: depends on Setup — **BLOCKS all user stories**
- **User Stories (Phase 3–5)**: all depend on Foundational
  - US1 is independent
  - US2 depends on US1's renderer and colour rule
  - US3 depends on US1's renderer; independent of US2 except T036
- **Polish (Phase 6)**: depends on all desired stories

### User Story Dependencies

- **US1 (P1)**: after Foundational. No dependencies on other stories. Ships alone as the MVP.
- **US2 (P2)**: builds on US1's `device` renderer and the D8 colour rule. Independently testable once US1 lands.
- **US3 (P3)**: builds on US1's renderer. T036 is the only tie to US2 — if US2 is skipped, T036 is a no-op.

### Within Each User Story

- Profile and schema before renderer
- Renderer before schema wiring in `content.config.ts`
- Schema wiring before adopting the diagram in an exercise
- Exercise adoption before the print verification pass

### Parallel Opportunities

- T002 alongside T001
- T008 and T009 alongside each other once T004 lands
- All `[P]` test tasks within a story: T010–T011, T020–T022, T029–T031
- T040 and T041 alongside each other
- US2 and US3 can proceed in parallel once US1 completes, apart from T036

---

## Parallel Example: User Story 3

```bash
# The three US3 test tasks touch the same file but independent SAMPLES entries and
# assertions — write them together, then run once:
Task: "T029 region/span/auto samples in scripts/check-diagrams.mjs"
Task: "T030 containment assertion — emphasis spanning two regions"
Task: "T031 magnification assertion — 13.06mm vs 6.14mm"

node scripts/check-diagrams.mjs
```

---

## Implementation Strategy

### MVP First (User Story 1 only)

1. Phase 1: Setup
2. Phase 2: Foundational — **blocks everything**
3. Phase 3: User Story 1
4. **STOP and VALIDATE**: print it, hold the paper next to the device
5. This is already useful: every exercise mentioning a dial, the shift key or transport can now point at it

### Incremental Delivery

1. Setup + Foundational → profile validated
2. US1 → point at controls → **MVP, printable**
3. US2 → LED states → sequencer and track-select exercises get much stronger
4. US3 → zoom → step- and key-level exercises become legible in print

### Sequencing note

US3 is P3 by ordering, but it is what makes per-step work readable. If the next exercises you write
are sequencer-heavy, do US3 before US2 — the two are independent apart from T036.

---

## Notes

- `[P]` = different files or independent regions of one file, no dependencies
- The drawing layer must stay dependency-free; anything needing Astro or a browser belongs in a component or a script, not in `src/lib/diagrams.mjs`
- Page overflow is a build failure — when adding a diagram to an exercise, `h` is a budget, not a suggestion
- Commit after each task or logical group
