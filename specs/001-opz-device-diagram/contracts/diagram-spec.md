# Contract: `device` Diagram Spec

**Date**: 2026-08-02
**Consumers**: exercise authors writing frontmatter; `src/content.config.ts` (Zod); the `device`
renderer in `src/lib/diagrams.mjs`.

This is the project's authoring interface. It is the contract that matters, because it is the one
a human types by hand and the one a typo can break.

---

## Shape

```yaml
diagrams:
  - type: "device"          # required
    h: 34                   # required — drawing height in mm
    device: "op-z"          # default "op-z"
    view: "auto"            # default "auto"
    highlight: []           # default []
    leds: {}                # default {}
    labels: {}              # default {}
    caption: null           # optional
```

## Fields

### `view`

| Value | Meaning |
|---|---|
| `"auto"` | derive the narrowest view containing everything emphasised (default) |
| `"full"` | whole device face, regardless of emphasis |
| region id | e.g. `"color-dials"`, `"musical-keyboard"` |
| span | `"<group>.<from>-<to>"`, e.g. `"step.1-8"`, snapped outward to the group's boundary |

An explicit value always wins over derivation (FR-008b).

### `highlight`

Array of control ids or group ids.

```yaml
highlight: ["dial.green", "step.5", "shift"]   # three specific controls
highlight: ["step"]                            # the whole step row
```

### `leds`

Map of control id to LED colour name. Only valid on controls whose group carries LEDs.

```yaml
leds:
  step.5: "purple"     # micro-timing nudged
  step.1: "white"      # selected track
```

Setting any LED engages the legibility floor (research D7): the host control must render at ≥ 9 mm,
and derivation tightens the crop to achieve it.

### `labels`

Map of control id to a short string drawn on the control. Subject to the 4 pt annotation floor from
constitution v1.0.1, and never the sole carrier of meaning.

---

## Control id vocabulary (`op-z`)

| Group | Ids | LED |
|---|---|---|
| `dial` | `dial.green` `dial.blue` `dial.yellow` `dial.red` | no |
| `index` | `index.project` `index.mixer` `index.tempo` `index.screen` | no |
| `step` | `step.1` … `step.16` | **yes** |
| `key` (component) | `key.f1` … `key.e2` (14, F-based, evenly spaced) | **yes** |
| `key-value` | `key-value.f#1` … `key-value.d#2` (10, in 3-2 groups) | **yes** |
| `track-select` | `track-select` | yes |
| `record` | `record` | yes |
| `transport` | `play` `stop` | no |
| `transpose` | `transpose.down` `transpose.up` | no |
| `shift` | `shift` | no |

A bare group id addresses the whole group.

## LED colour vocabulary (`op-z`)

| Name | Mark | Means |
|---|---|---|
| `white` | open disc | currently selected track |
| `green` | solid disc | sequencer event; parameter at maximum |
| `red` | top half solid | sequenced note in the pattern |
| `yellow` | bottom half solid | FX send level; record cursor |
| `blue` | left half solid | arp play mode |
| `purple` | opposite quadrants | micro-timing on a step |

---

## Guarantees

1. **Fail loud.** An unknown control id, group id, LED colour, view, or out-of-range index fails the
   build, naming the offending value and the file. Nothing invalid reaches a page.
2. **Never silently crop.** If a derived view cannot contain every emphasised control, the view
   widens. An emphasised control is never dropped to obtain a tighter crop.
3. **Colour is removable.** Stripping every colour changes no meaning. Colour is fill-only; every
   shape keeps a black stroke.
4. **To scale.** Within any single view, all geometry shares one scale factor. Nothing is
   selectively enlarged for convenience.
5. **Deterministic.** `(profile, spec, widthMm)` fully determines the output.

## Worked examples

Point at one dial — derivation crops to the dial cluster:

```yaml
- type: "device"
  h: 26
  highlight: ["dial.green"]
  caption: "hold track and turn the green dial"
```

Show micro-timing on a step — LED floor forces a span view:

```yaml
- type: "device"
  h: 30
  highlight: ["step.6"]
  leds: { step.6: "purple" }
  caption: "step 6 nudged late"
```

Whole-device orientation, explicitly overriding derivation:

```yaml
- type: "device"
  h: 34
  view: "full"
  caption: "the face, end to end"
```

Emphasis spanning two regions — the view widens to contain both:

```yaml
- type: "device"
  h: 34
  highlight: ["track-select", "step.12"]
```

---

## Compatibility

Additive. The existing `keyboard`, `steps`, `notegrid`, `dials`, `fifths` and `tracks` types are
untouched and keep their current behaviour. In particular the C-based `keyboard` primitive stays
C-based for theory work; only the `device` view is F-based, matching the hardware (FR-011, FR-012).
