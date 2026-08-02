# Implementation Plan: OP-Z Device Face Diagram

**Branch**: `001-opz-device-diagram` | **Date**: 2026-08-02 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/001-opz-device-diagram/spec.md`

## Summary

Add a `device` diagram primitive that draws a to-scale instrument face from declarative profile
data, with named controls an exercise author can emphasise, LED states shown as non-chromatic
marks plus optional real colour, and automatic cropping to the region under discussion.

The renderer is device-agnostic: it knows how to draw a face from a profile and contains no OP-Z
identifiers. The OP-Z becomes the first profile, built on geometry already validated to 0.17%
against the manufacturer's published dimensions (see [research-geometry.md](./research-geometry.md)).

## Technical Context

**Language/Version**: JavaScript (ESM), Node 22.23.1. Astro components are `.astro` with
TypeScript frontmatter; the drawing layer is deliberately plain `.mjs`.

**Primary Dependencies**: `astro ^5.6.0`. Dev only: `playwright ^1.52` (PDF), `pdf-lib ^1.17`
(imposition). **The drawing layer takes no dependencies at all** — this is load-bearing, because
`scripts/check-diagrams.mjs` imports it in bare node with no Astro and no browser.

**Storage**: N/A — content collections on disk, static output.

**Testing**: `node scripts/check-diagrams.mjs` for geometry assertions; Zod schema validation in
`src/content.config.ts` at build time; page-overflow detection in `scripts/render-pdf.mjs`.

**Target Platform**: Static site (`/` reader) plus two generated PDFs — `out/opz-zine-pages-a5.pdf`
(148.5 × 210 mm, reading order) and `out/opz-zine-PRINT-a4.pdf` (A4 landscape, saddle-stitch
imposed).

**Project Type**: Static site generator with a build-time PDF pipeline.

**Performance Goals**: Not a factor. The whole book is 16 pages; build time is dominated by the
Chromium launch.

**Constraints**:
- Print column is **104.5 mm**. A 212.5 mm device at full width renders at **0.4917 scale**, putting
  a step button at **6.14 mm** — the arithmetic driving User Story 3.
- Diagram height `h` is declared in millimetres and drives page fit. **Page overflow is a build
  failure**, so a full-face diagram's height budget is not free.
- At most **2 diagrams per exercise** (Zod `.max(2)`).
- Drawing layer must stay dependency-free and node-importable.
- `print-color-adjust: exact` is already set in `src/styles/tokens.css`, so colour reaches paper.

**Scale/Scope**: One device profile; ~40 addressable controls across 9 regions; 6 LED colours;
2 view modes plus automatic derivation.

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

*Every principle MUST be evaluated explicitly. An unexamined principle is a failed gate.*

Evaluated against **constitution v1.0.1**.

| # | Principle | Status | Notes |
|---|-----------|--------|-------|
| I | Tri-Medium Parity | PASS | Spec carries OM-WEB/OM-PDF/OM-PRINT. One declaration drives all three; nothing hidden behind interaction. |
| II | Mobile-First and Print-Exact Layout | **FAIL** | Constitution names `paper` (US Letter, 0.5 in margins) and `handheld`. Project actually emits A5 + imposed A4 with `@page { margin: 0 }`. See Complexity Tracking C1. |
| III | Device-Agnostic Core, Device Profiles as Data | PASS | Diagram type is `device`, not `opz`. Geometry, ids, labels, LED vocabulary all live in profile data. Renderer contains no device identifiers. |
| IV | Musical Correctness Is a Defect Class | PASS | Geometry validated three ways to 0.17%; keyboard F-based to match hardware; profile records a source per fact and flags lower-confidence LED data. |
| V | Deterministic Build-Time Generation | **FAIL** | Pre-existing: system font stack means metrics differ across machines. Documented in README "Known caveats". Not caused by this feature. See Complexity Tracking C2. |
| VI | Pragmatic Testing | PASS | Generation logic and profile validation are exactly the "required" category. Presentational tuning is exempt. |

Any FAIL must be recorded in Complexity Tracking below with the rejected simpler alternative.

**Post-Phase-1 re-check**: II and V unchanged — both are pre-existing conditions of the repository
that this feature inherits rather than introduces, and neither blocks the design. III strengthened
during design: selecting the profile by id at the spec level (`device: "op-z"`) rather than by
renderer name is what keeps the OP-Z string out of the drawing layer entirely. No new violations.

## Project Structure

### Documentation (this feature)

```text
specs/001-opz-device-diagram/
├── plan.md                # This file
├── spec.md                # Feature specification
├── research-geometry.md   # Validated device geometry (pre-existing research input)
├── research.md            # Phase 0 output — design decisions
├── data-model.md          # Phase 1 output — profile and spec entities
├── quickstart.md          # Phase 1 output — validation guide
├── contracts/
│   └── diagram-spec.md    # Phase 1 output — authoring contract
└── checklists/
    └── requirements.md    # Spec quality checklist
```

### Source Code (repository root)

```text
src/
├── data/
│   └── devices/
│       ├── index.mjs        # NEW  profile registry, id -> profile
│       ├── op-z.mjs         # NEW  the OP-Z profile (the only file naming the OP-Z)
│       └── schema.mjs       # NEW  dependency-free profile validation
├── lib/
│   └── diagrams.mjs         # EDIT add `device` renderer; fix 'light' -> 'lights'
├── components/
│   └── Diagram.astro        # unchanged — already a generic seam
├── content.config.ts        # EDIT add 'device' to the type enum + its props
├── styles/
│   └── tokens.css           # EDIT add device colour custom properties
└── content/exercises/*.md   # EDIT adopt the new diagram in at least one exercise

scripts/
├── check-diagrams.mjs       # EDIT add device samples; assert colour-strip invariance
└── check-device-profiles.mjs # NEW  validate every profile against the schema
```

**Structure Decision**: Profiles live under `src/data/devices/` as dependency-free `.mjs`, not
`.ts` and not `.json`. This is forced by `scripts/check-diagrams.mjs`, which imports the drawing
layer directly in bare node — a `.ts` profile would need a compile step and would break the
"no browser, no Astro" property that makes `npm run check` fast and reliable.

## Complexity Tracking

> **Fill ONLY if Constitution Check has violations that must be justified**

| Violation | Why Needed | Simpler Alternative Rejected Because |
|-----------|------------|-------------------------------------|
| **C1** — Principle II names `paper` (US Letter, 0.5 in margins) + `handheld`; project emits A5 (148.5 × 210 mm) + imposed A4 landscape at `margin: 0` | The A5/A4 pairing is not a deviation from intent but the correct realisation of it: A5 is the handheld/proofing artifact and imposed A4 is the paper artifact. The saddle-stitch maths depends on it exactly — two A5 portrait pages side by side are precisely A4 landscape, so imposition never scales. US Letter has no such property. | Re-specifying the book to US Letter would break the exact-fit imposition and force scaling on every sheet, to satisfy a constitution placeholder that was explicitly marked `TODO(PAPER_GEOMETRY)` at ratification. The constitution should be amended to match the build; raised to the user, not silently absorbed. |
| **C2** — Principle V requires byte-identical output per commit; the system font stack makes metrics machine-dependent | Pre-existing and already documented in README "Known caveats". Fixing it means vendoring a `.woff2` and `@font-face`-ing it — a repository-wide change affecting every page's layout and every committed reference PDF. | Bundling a font inside this feature would silently reflow all 13 existing exercises and invalidate the overflow baselines, mixing an unrelated global change into a diagram feature. Correct fix, wrong changeset. Recommend a separate feature before the lesson count grows, exactly as the README advises. |
