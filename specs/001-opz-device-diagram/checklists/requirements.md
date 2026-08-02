# Specification Quality Checklist: OP-Z Device Face Diagram

**Purpose**: Validate specification completeness and quality before proceeding to planning
**Created**: 2026-08-02
**Feature**: [spec.md](../spec.md)

## Content Quality

- [x] No implementation details (languages, frameworks, APIs)
- [x] Focused on user value and business needs
- [x] Written for non-technical stakeholders
- [x] All mandatory sections completed

## Requirement Completeness

- [x] No [NEEDS CLARIFICATION] markers remain
- [x] Requirements are testable and unambiguous
- [x] Success criteria are measurable
- [x] Success criteria are technology-agnostic (no implementation details)
- [x] All acceptance scenarios are defined
- [x] Edge cases are identified
- [x] Scope is clearly bounded
- [x] Dependencies and assumptions identified

## Feature Readiness

- [x] All functional requirements have clear acceptance criteria
- [x] User scenarios cover primary flows
- [x] Feature meets measurable outcomes defined in Success Criteria
- [x] No implementation details leak into specification

## Notes

**All items pass. Spec is ready for planning.**

One clarification was raised and resolved during validation, on diagram annotation type size. It
was a genuine conflict with a ratified principle rather than a gap in the feature description, so
it was escalated rather than resolved by assumption: the constitution's Output Constraints set a
blanket 10 pt minimum in `paper` geometry, which the existing drawing system's 4–6.5 pt annotation
labels did not meet, and which this feature could not meet at any usable page size.

Resolved by amending the constitution to **v1.0.1** (PATCH), separating the body-text floor from a
new 4 pt diagram-annotation floor, and adding the rule that an annotation must never be the sole
carrier of meaning. That last clause feeds directly into FR-006: the LED encoding has to be a mark,
not a caption.

Verification during planning should confirm the Constitution Check in `plan.md` evaluates against
v1.0.1, not v1.0.0.

**Later amendment (same day).** The spec was revised to permit colour in web and PDF output where
it reproduces a real colour of the instrument (FR-007a, FR-007b, SC-004a, SC-004b). This required
no constitution change — the ban on colour was a codebase convention in the drawing module,
stricter than the constitution's Output Constraints, which only required grayscale legibility and
forbade colour as the sole carrier of meaning. Both of those constraints still hold: the
non-chromatic code remains primary, colour is strictly additive, and stripping colour must remove
no information. Re-validated; all items still pass.
