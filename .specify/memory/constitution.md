<!--
SYNC IMPACT REPORT
==================
Version change: 1.0.0 → 1.0.1
Bump rationale: PATCH. Separates the minimum type-size constraint into body text and
diagram annotation labels. No obligation is removed and no principle is redefined; this
resolves an ambiguity under which the project's existing, deliberately-designed diagrams
read as violations. Raised by specs/001-opz-device-diagram: a to-scale device diagram puts
a step button at ~6mm, and 10pt type is ~3.5mm tall, so the blanket floor was not merely
strict but geometrically unsatisfiable.
Amended sections: Principle II (Mobile-First and Print-Exact Layout), Output Constraints.

--- 1.0.0 (initial ratification, 2026-08-02) ---
Version change: (template, unversioned) → 1.0.0
Bump rationale: First ratification. All placeholder tokens replaced with concrete,
project-specific governance. MAJOR bump to 1.0.0 is the initial adoption baseline.

Modified principles:
  [PRINCIPLE_1_NAME] → I. Tri-Medium Parity (NON-NEGOTIABLE)
  [PRINCIPLE_2_NAME] → II. Mobile-First and Print-Exact Layout
  [PRINCIPLE_3_NAME] → III. Device-Agnostic Core, Device Profiles as Data
  [PRINCIPLE_4_NAME] → IV. Musical Correctness Is a Defect Class
  [PRINCIPLE_5_NAME] → V. Deterministic Build-Time Generation
  (added)            → VI. Pragmatic Testing

Added sections:
  Output Constraints (was [SECTION_2_NAME])
  Development Workflow and Quality Gates (was [SECTION_3_NAME])

Removed sections: none

Templates requiring updates:
  ✅ .specify/templates/plan-template.md — Constitution Check gates populated
  ✅ .specify/templates/spec-template.md — Output Media Requirements subsection added
  ✅ .specify/templates/tasks-template.md — test-optionality reconciled with Principle VI;
     tri-medium verification added to the polish phase
  ✅ AGENTS.md — stale "once it has been filled in" reference replaced with the ratified
     v1.0.0 pointer and precedence rule (CLAUDE.md / GEMINI.md / copilot-instructions.md are
     symlinks and inherit the change)

Deferred TODOs:
  TODO(PROJECT_NAME): "Synth Practice" was derived from the repository directory name
  (synth-practice). Replace throughout if the project ships under a different name.
  TODO(PAPER_GEOMETRY): US Letter portrait is set as the default paper geometry by
  assumption. Confirm or switch to A4 when the first PDF feature is planned.
-->

# Synth Practice Constitution

Synth Practice is a static website plus build-time generated PDFs for practicing music theory
and learning physical synthesizers. The OP-Z is the first supported device; the architecture
exists to make it not the last.

## Core Principles

### I. Tri-Medium Parity (NON-NEGOTIABLE)

Every piece of practice content MUST be readable and actionable in all three media: as a web
page, as a generated PDF, and as ink on paper. A feature is not done until it has been checked
in all three.

- Content MUST NOT depend on interaction to be understood. Anything hidden behind hover,
  tooltip, accordion, animation, or audio playback is an enhancement layered on top of a
  complete static presentation, never a substitute for one.
- "Actionable" means a musician can act on the page mid-practice without a second device: the
  chord, scale, fingering, or knob position is legible at a glance and needs no cross-reference
  to another page to be used.
- If a concept cannot be expressed on paper, it MUST be redesigned or scoped out. Shipping a
  web-only capability and deferring the print story is a violation, not a follow-up.

**Rationale**: The practice surface is a physical instrument. A phone propped on a desk, a
tablet, and a printed sheet taped above the keys are all first-class contexts, and the one
without a browser is the one that must not degrade.

### II. Mobile-First and Print-Exact Layout

Layouts MUST be designed at the smallest target first and expanded upward, for both web and PDF.

- Web MUST be fully usable at a 360 px viewport width with no horizontal scrolling and no
  clipped content. Interactive targets MUST be at least 44 × 44 px.
- Every PDF MUST be emitted in at least two geometries: `paper` (portrait, US Letter default)
  and `handheld` (small-screen page size for phone reading). Neither is a scaled crop of the
  other; both MUST be laid out for their own dimensions.
- Print output MUST remain legible in grayscale. Meaning MUST NOT be carried by color alone —
  shape, label, or position MUST also encode it.
- Body text MUST be at least 10 pt in paper geometry. Annotation labels inside diagrams are
  governed by a separate floor (see Output Constraints), because a to-scale drawing cannot
  always afford body-text type. Diagrams and exercises MUST NOT split across a page break.

**Rationale**: A layout that only works on a wide screen fails the two contexts this project
exists to serve. Grayscale legibility is not an accessibility nicety here; home printers are
routinely out of color ink.

### III. Device-Agnostic Core, Device Profiles as Data

Device-specific knowledge MUST live in declarative profile data, never in shared rendering,
layout, or theory logic.

- A device profile owns its own facts: track layout, parameter names and ranges, note range,
  scale and chord engine behavior, control surface labels, and physical quirks.
- Adding a second device MUST NOT require editing shared rendering or generation code. If it
  does, the abstraction is wrong and MUST be fixed as part of that work.
- The string "OP-Z" and any OP-Z-specific assumption MUST NOT appear outside the OP-Z profile
  and its own tests.
- Profiles MUST be schema-validated at build time. An invalid profile fails the build.

**Rationale**: The stated goal is OP-Z now, other synthesizers later. The cost of that
flexibility is only affordable if it is enforced from the first device rather than retrofitted
after OP-Z assumptions have leaked everywhere.

### IV. Musical Correctness Is a Defect Class

Incorrect music theory is a P0 bug, ranked with data loss, not with a copy typo.

- Theory content MUST be derived from a single canonical model of notes, intervals, scales, and
  chords. Hand-transcribing note names, intervals, or chord tones per page is prohibited.
- Enharmonic spelling MUST be correct for the key context: A♭ major has a D♭, never a C♯.
- Any content asserting a musical fact MUST be traceable to that generated model or to a cited
  source recorded alongside it.
- A reported theory error MUST get a regression test before the fix is merged.

**Rationale**: This is a learning tool. A wrong scale degree does not merely look bad, it
teaches the wrong thing and gets practiced into muscle memory.

### V. Deterministic Build-Time Generation

The site and every PDF are build artifacts produced from source data. There is no server
runtime.

- The same commit MUST produce byte-identical output. Timestamps, locale, random ordering, and
  network fetches MUST NOT leak into generated artifacts.
- Web and PDF MUST be generated from the same content source. Divergent, medium-specific copies
  of the same content are prohibited.
- The build MUST run offline and complete with no credentials.

**Rationale**: Deterministic output makes a diff meaningful, which is the only practical way to
review a change that spans three rendered media.

### VI. Pragmatic Testing

Tests are written where they earn their keep, and that judgment is bounded, not free.

- Tests are REQUIRED for: theory and content-generation logic, device profile schema validation,
  and every bug fix (as a regression test that fails before the fix).
- Tests are NOT required for: styling, copy, and layout adjustments that change no generated
  content.
- Coverage targets MUST NOT be adopted as a gate. Reviewer judgment on the two lists above is
  the gate.
- CI MUST be green before merge.

**Rationale**: The generation logic is where a silent error propagates into hundreds of pages;
the presentation layer is where a human notices a problem instantly. Testing effort follows
that asymmetry.

## Output Constraints

These constraints are testable and apply to every feature that renders content.

- **Web reference width**: 360 px, no horizontal scroll, no clipped or overlapping content.
- **PDF geometries**: `paper` (US Letter portrait, 0.5 in minimum margins) and `handheld`.
  Adding a geometry is a config change, not a template rewrite.
- **Grayscale**: all output legible when printed in grayscale at 300 dpi.
- **Color encoding**: never the sole carrier of meaning.
- **Minimum body type size**: 10 pt in `paper`, 16 px equivalent for web body text.
- **Minimum diagram annotation type size**: 4 pt at final printed size. Annotation labels are
  exempt from the body-text floor, but an annotation MUST NOT be the sole carrier of meaning —
  position, shape, or fill MUST also encode it, so a label that reproduces poorly degrades the
  diagram rather than destroying it. A diagram whose meaning survives only at full body-text
  size has been designed wrong.
- **Fonts and assets**: embedded or self-hosted. No runtime CDN or webfont fetch, so that both
  offline web use and the offline build hold.
- **Pagination**: no exercise, diagram, or table split across a page boundary in PDF output.

## Development Workflow and Quality Gates

- Work follows the Spec Kit flow defined in `AGENTS.md`: `/speckit.specify` → `/speckit.plan` →
  `/speckit.tasks` → `/speckit.implement`, with `/speckit.clarify` and `/speckit.analyze` used
  when ambiguity or cross-artifact drift is suspected.
- Every spec MUST state its acceptance criteria for all three media (web, PDF, print).
- Every plan MUST pass the Constitution Check gate before Phase 0 research and again after
  Phase 1 design. Violations MUST be recorded in the plan's Complexity Tracking table with the
  simpler alternative that was rejected and why.
- Before merge, a change that alters rendered output MUST be verified at the 360 px web width,
  in both PDF geometries, and in grayscale print or print preview.
- Generated artifacts MUST be reviewable. If a diff is unreadable, the change MUST include the
  means to make it reviewable (rendered comparison, snapshot, or equivalent).

## Governance

This constitution supersedes ad-hoc practice. Where a habit, a convenience, or an agent's
default conflicts with a principle here, this document wins.

- **Amendment procedure**: amendments are made by editing this file in a pull request that
  states the rationale, the version bump, and the migration impact on existing content. The
  Sync Impact Report at the top of this file MUST be updated in the same change.
- **Versioning policy**: semantic versioning of governance itself.
  - MAJOR — a principle is removed or redefined in a backward-incompatible way.
  - MINOR — a principle or section is added, or existing guidance is materially expanded.
  - PATCH — clarification, wording, or typo fixes that do not change obligations.
- **Compliance review**: the Constitution Check in every implementation plan MUST evaluate all
  six principles explicitly. An unexamined principle is a failed gate.
- **Runtime guidance**: `AGENTS.md` (symlinked as `CLAUDE.md`, `GEMINI.md`, and
  `.github/copilot-instructions.md`) holds day-to-day agent guidance. It MUST NOT contradict
  this file; if it does, this file governs and `AGENTS.md` MUST be corrected.

**Version**: 1.0.1 | **Ratified**: 2026-08-02 | **Last Amended**: 2026-08-02
