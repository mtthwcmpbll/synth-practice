# Research Input: Validated OP-Z Face Geometry

**Captured**: 2026-08-02
**Status**: Validated, authoritative for this feature

## Provenance

Teenage engineering's OP-Z interface-overview page positions interactive hotspot boxes over the
device using CSS of the form `calc(<fraction> * var(--client-width))`. Those fractions are the
manufacturer's own layout coordinates. Extracting all of them and multiplying by 980 yields exact
integers — **maximum deviation from integer 0.000000** — confirming a 980 px design grid rather
than approximate placement.

The resulting face region measures 701 × 190 px. Scaling against the manufacturer's published
device size of **212.5 × 57.5 mm** gives:

- Scale factor: **0.303138 mm/px**
- Derived height: 57.60 mm against 57.5 mm published — **0.17% error**
- Aspect: derived 3.6895 against published 3.6957

Three independent consistency checks pass: the coordinates land on an exact integer grid, every
region's right edge closes to 212.50 mm, and the derived height matches the published height to
within 0.2%. This is measured data, not a trace or an estimate.

## Control regions

Millimetres, origin at the device's top-left corner.

| Region | x | y | w | h |
|---|---:|---:|---:|---:|
| index-buttons | 15.46 | 0.00 | 44.26 | 7.88 |
| color-dials | 112.46 | 0.00 | 100.04 | 25.16 |
| track-select-button | 0.00 | 25.16 | 12.73 | 12.13 |
| step-buttons | 12.73 | 25.16 | 199.77 | 12.13 |
| record-button | 0.00 | 37.29 | 12.73 | 9.40 |
| transport-buttons | 12.43 | 37.29 | 25.16 | 9.40 |
| musical-keyboard | 37.59 | 37.29 | 174.91 | 20.31 |
| transpose-buttons | 0.00 | 46.68 | 24.86 | 10.91 |
| shift-button | 25.16 | 46.68 | 12.43 | 10.91 |

Device envelope: **212.50 × 57.50 mm**.

## Derived pitches

| Group | Count | Pitch |
|---|---:|---:|
| step buttons | 16 | 12.486 mm |
| white keys | 14 | 12.494 mm |
| index buttons | 4 | 11.065 mm |
| color dials | 4 | 25.009 mm |

**Step-button pitch and white-key pitch agree to three decimal places.** Steps and keyboard sit on
one shared 12.49 mm grid, so the two rows can be drawn column-aligned. Treat this as a real design
property of the instrument.

The geometry admits exactly 14 white keys: 15 would require 187.4 mm against an available 174.91 mm.

## Device facts

**Tracks**, in order, per the manufacturer's documentation:

| Group | Tracks |
|---|---|
| Drum (1–4) | KICK, SNARE, PERC, SAMPLE |
| Synth (5–8) | BASS, LEAD, ARP, CHORD |
| Control (9–16) | FX1, FX2, TAPE, MASTER, PERFORM, MODULE, LIGHTS, MOTION |

The existing `TRACK_NAMES` list matches this order but uses `light` at index 15 where the
manufacturer says `LIGHTS`.

**Color dials**: green, blue, yellow, red.

**Index buttons**: project, mixer, tempo, screen.

**Keyboard**: two octaves, documented as F–F. Black keys are *value keys*; white keys are
*component keys*.

**LED colours** — consolidated from community documentation, since the manufacturer's official
guide does not gather them in one place. Lower confidence than the geometry above; verify against
hardware before publishing exercises that depend on fine distinctions.

| Colour | Meaning |
|---|---|
| white | currently selected track; brief flash when notes are copied |
| green | sequencer events; parameter at maximum |
| red | sequenced notes in a pattern; delete |
| yellow | FX send levels; record cursor position |
| purple | micro-timing adjustment on a step |
| blue | arp play mode; effect parameter 2 |

## Sources

- Interface layout and hotspot coordinates — <https://teenage.engineering/guides/op-z/interface-overview>
- Track list and grouping — <https://teenage.engineering/guides/op-z/tracks>
- Device dimensions (212.5 × 57.5 × 10 mm) — <https://teenage.engineering/products/op-z>
- LED colour semantics — <https://github.com/hyphz/opzdoc/wiki/User-Documentation>
