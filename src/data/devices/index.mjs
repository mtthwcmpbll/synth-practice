/**
 * Device profile registry.
 *
 * A profile describes one physical instrument: its envelope, its controls,
 * where they sit in millimetres, and what its LEDs mean. Nothing in
 * src/lib/diagrams.mjs knows what an OP-Z is — it asks for a profile by id and
 * draws whatever it gets back. Adding an instrument means adding a file here
 * and one line below, and touching no drawing code.
 *
 * Plain ESM with no dependencies so scripts/ can import it in bare node.
 */
import { opz } from './op-z.mjs';

const PROFILES = Object.freeze({ [opz.id]: opz });

/** All registered profile ids, sorted. */
export const profileIds = () => Object.keys(PROFILES).sort();

/** Every registered profile, for the validator to sweep. */
export const allProfiles = () => Object.values(PROFILES);

/**
 * Look up a profile, or throw naming what was asked for and what exists.
 * A bad `device:` in frontmatter is an author typo, so the message has to be
 * useful to someone who has never opened this file.
 */
export function getProfile(id) {
  const p = PROFILES[id];
  if (!p) {
    throw new Error(
      `unknown device "${id}" — known devices: ${profileIds().join(', ')}`,
    );
  }
  return p;
}
