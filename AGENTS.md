# Agent Instructions

This is the single, canonical set of instructions for every coding agent working
in this repository. The agent-specific instruction files (`CLAUDE.md`,
`GEMINI.md`, `.github/copilot-instructions.md`) are symlinks back to this file,
and Codex and Antigravity read `AGENTS.md` directly. Edit **this** file; all
agents stay in sync automatically.

## Spec-Driven Development

This project uses [Spec Kit](https://github.com/github/spec-kit) for
spec-driven development. Work flows through structured slash commands rather than
ad-hoc prompting. The typical order is:

1. `/speckit.constitution` — Establish the project's guiding principles.
2. `/speckit.specify` — Create a baseline specification for a feature.
3. `/speckit.clarify` *(optional)* — Ask structured questions to de-risk ambiguity before planning.
4. `/speckit.plan` — Produce an implementation plan.
5. `/speckit.tasks` — Break the plan into actionable tasks.
6. `/speckit.analyze` *(optional)* — Cross-artifact consistency check before implementing.
7. `/speckit.implement` — Execute the tasks.

Enhancement commands (`/speckit.checklist`, `/speckit.converge`, and others) are
available to raise quality and confidence.

## Project Conventions

- The project constitution lives in `.specify/memory/constitution.md` and is
  ratified at v1.0.0. It is the source of truth for principles and constraints,
  and it supersedes the guidance in this file wherever the two conflict. Amend it
  with `/speckit.constitution`, never by editing around it.
- Spec Kit templates, scripts, and workflows live under `.specify/`. Prefer the
  provided commands and scripts over reinventing them.
- Keep this file as the home for cross-agent guidance. Add project-specific
  rules, coding standards, and gotchas here as the project grows.
