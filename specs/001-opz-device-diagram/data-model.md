# Phase 1 Data Model: OP-Z Device Face Diagram

**Date**: 2026-08-02
**Depends on**: [research.md](./research.md), [research-geometry.md](./research-geometry.md)

Two layers: **profile data** describing an instrument, and the **authoring spec** an exercise
writes in frontmatter. The renderer consumes both and emits SVG. Nothing in the renderer knows what
an OP-Z is.

---

## DeviceProfile

One physical instrument. Lives in `src/data/devices/<id>.mjs`, frozen at export.

| Field | Type | Rules |
|---|---|---|
| `id` | string | kebab-case, unique in registry, matches filename |
| `label` | string | display name, e.g. `"OP-Z"` |
| `width` | number | device face width, mm |
| `height` | number | device face height, mm |
| `sources` | Source[] | at least one; provenance for the geometry |
| `groups` | ControlGroup[] | every control belongs to exactly one |
| `regions` | Region[] | named crop targets |
| `leds` | LedColour[] | the device's LED vocabulary |
| `palette` | Record\<string, Colour\> | named device colours |

**Validation** (`scripts/check-device-profiles.mjs`):

- every control's box lies inside `0,0 → width,height`
- control ids are unique across the whole profile
- each region's box contains the boxes of all controls it claims
- for a group with `count > 1`, `count × pitch` equals the group box width within 0.05 mm
- every LED colour referenced anywhere exists in `leds`
- every `Colour` used exists in `palette`
- `sources` is non-empty

---

## ControlGroup

A set of one or more physically identical controls laid out on a pitch.

| Field | Type | Rules |
|---|---|---|
| `id` | string | group segment of the control id, e.g. `step`, `dial` |
| `label` | string | human-readable, e.g. `"step buttons"` |
| `box` | Box | mm, origin device top-left |
| `count` | integer | ≥ 1 |
| `pitch` | number | mm between member centres; omitted when `count` is 1 |
| `members` | string[] | id suffixes; length must equal `count` |
| `shape` | enum | `button` (round, the default for everything) \| `dial` |
| `hasLed` | boolean | whether members can carry an LED mark |
| `snap` | integer? | boundary for span views — 4 for steps, 7 for component keys |

`members` carries suffixes, not full ids: `step` has `["1" … "16"]`, `dial` has
`["green","blue","yellow","red"]`. Full id is `` `${group.id}.${suffix}` ``, except for singleton
groups whose id is used bare (`shift`, `record`).

**Note on the keyboard**: this instrument has no piano-shaped keys. The keyboard band is two rows
of round buttons — 10 `key-value` buttons on top in the 3-2-3-2 grouping where a piano's black keys
would sit, and 14 evenly spaced `key` (component) buttons below, F-based across two octaves
(`key.f1` … `key.e2`). They are separate groups because their rows, spacing and counts differ:
component keys use a uniform `pitch`, value keys use explicit `offsets`. Only component keys carry
`snap: 7`.

---

## Control (derived, not stored)

Resolved on demand from a group and a member index. Never written by hand.

| Field | Derivation |
|---|---|
| `id` | `` `${group.id}.${suffix}` `` |
| `box` | group box offset by `index × pitch` along the group's axis |
| `hasLed` | inherited from group |
| `label` | member suffix, uppercased for display |

---

## Region

A named crop target. Nine come from the manufacturer's published interface layout; see
[research-geometry.md](./research-geometry.md).

| Field | Type | Rules |
|---|---|---|
| `id` | string | kebab-case, e.g. `step-buttons` |
| `label` | string | display name |
| `box` | Box | mm; must contain every control it claims |
| `contains` | string[] | group ids wholly inside this region |

---

## Span (derived view)

Produced by view derivation (research D5), never authored directly as data.

| Field | Type | Notes |
|---|---|---|
| `group` | string | group id |
| `from` / `to` | integer | inclusive member indices, snapped outward to `group.snap` |
| `box` | Box | union of member boxes, plus context padding |

A span is what makes zoom useful: cropping to the whole `step-buttons` region buys 6% magnification,
while `step.1-8` buys 113%.

---

## LedColour

| Field | Type | Rules |
|---|---|---|
| `name` | string | `white` \| `green` \| `red` \| `yellow` \| `blue` \| `purple` |
| `mark` | enum | `open` \| `solid` \| `top-half` \| `bottom-half` \| `left-half` \| `quarters` |
| `colour` | string | palette key |
| `means` | string | what the device is telling you, for the legend |
| `confidence` | enum | `documented` \| `community` \| `approximate` |

`mark` values are mutually exclusive and each must be used by at most one colour — enforced by the
profile check, since two colours sharing a mark would silently collapse in grayscale.

---

## Colour

| Field | Type | Rules |
|---|---|---|
| `key` | string | palette key |
| `srgb` | string | `#rrggbb` |
| `confidence` | enum | `documented` \| `approximate` |

Per research D8, colour is applied as **fill only** and every shape retains a black stroke, so no
meaning ever depends on these values. Per D9, dial and LED colours are `approximate`.

---

## Source

| Field | Type |
|---|---|
| `url` | string |
| `covers` | string[] — which facts this source backs |
| `retrieved` | ISO date |

---

## DiagramSpec (authoring surface)

What an exercise author writes in frontmatter. Validated by Zod in `src/content.config.ts`; a typo
fails the build (FR-005).

| Field | Type | Default | Notes |
|---|---|---|---|
| `type` | `"device"` | — | required |
| `h` | number | — | drawing height, mm; required by the existing schema |
| `device` | string | `"op-z"` | profile id |
| `view` | string | `"auto"` | `auto` \| `full` \| region id \| span (`step.1-8`) |
| `highlight` | string[] | `[]` | control or group ids |
| `leds` | Record\<string,string\> | `{}` | control id → LED colour name |
| `labels` | Record\<string,string\> | `{}` | control id → short label drawn on the control |
| `caption` | string? | — | matches existing renderers |

**Cross-field validation**:

- every `highlight`, `leds` key and `labels` key resolves to a real control or group in `device`
- every `leds` value is a colour in that profile's vocabulary
- a `leds` key names a control whose group has `hasLed: true`
- `view`, when not `auto`/`full`, resolves to a region id or a well-formed span
- the derived view contains every highlighted control (FR-008c) — a violation is a build failure,
  never a silent crop

---

## Entity relationships

```text
DeviceProfile 1─┬─* ControlGroup ─* Control (derived)
                ├─* Region ──────── references group ids
                ├─* LedColour ───── references palette key
                └─* Source

DiagramSpec ──── references DeviceProfile by id
            └─── references Controls by id, resolved at render

View (derived) ── one of: full | Region | Span
```

## State transitions

None. Profiles are immutable at build time and drawings are pure functions of
`(profile, spec, widthMm)`. This is what keeps the drawing layer testable in bare node and keeps
output deterministic for a given commit — the property Principle V asks for and that the font stack
currently undermines for reasons outside this feature (plan Complexity Tracking C2).
