/**
 * Validates every registered device profile, then proves the validator can
 * actually fail.
 *
 * The second half matters as much as the first. A profile check that only ever
 * prints "ok" is indistinguishable from one that is silently broken, so each
 * rule is exercised against a deliberately damaged copy of a real profile and
 * must be caught.
 *
 *   node scripts/check-device-profiles.mjs
 */
import { allProfiles, getProfile, profileIds } from '../src/data/devices/index.mjs';
import { validateProfile } from '../src/data/devices/schema.mjs';

let failures = 0;

// --- real profiles ----------------------------------------------------------
console.log('profiles:');
for (const p of allProfiles()) {
  const problems = validateProfile(p);
  const controls = p.groups.reduce((n, g) => n + g.count, 0);
  if (problems.length) {
    failures++;
    console.error(`  FAIL ${p.id}`);
    for (const m of problems) console.error(`         ${m}`);
  } else {
    console.log(`  ok   ${p.id.padEnd(6)} ${p.width}x${p.height}mm  `
      + `${p.groups.length} groups  ${controls} controls  `
      + `${p.regions.length} regions  ${p.leds.length} LED colours`);
  }
}

// --- unknown id -------------------------------------------------------------
try {
  getProfile('nope');
  console.error('  FAIL getProfile did not throw on an unknown id');
  failures++;
} catch (e) {
  if (!e.message.includes(profileIds()[0])) {
    console.error('  FAIL unknown-device message does not list known devices');
    failures++;
  }
}

// --- negative cases ---------------------------------------------------------
// Each mutation must be caught. `match` is a substring of the expected problem.
const base = () => structuredClone(getProfile('op-z'));

const CASES = [
  ['control outside the envelope', (p) => {
    p.groups.find((g) => g.id === 'step').box.x = 190;
  }, 'escapes the device envelope'],

  ['duplicate control id', (p) => {
    const g = p.groups.find((x) => x.id === 'step');
    g.members[1] = g.members[0];
  }, 'duplicate control id'],

  ['two LED colours sharing a mark', (p) => {
    p.leds[1].mark = p.leds[0].mark;
  }, 'share mark'],

  ['count x pitch disagreeing with the box', (p) => {
    p.groups.find((g) => g.id === 'step').pitch = 11;
  }, 'but its box is'],

  ['no sources', (p) => { p.sources = []; }, 'sources is empty'],

  ['member count disagreeing with count', (p) => {
    p.groups.find((g) => g.id === 'dial').members.pop();
  }, 'members'],

  ['region not containing its group', (p) => {
    p.regions.find((r) => r.id === 'step-buttons').box.w = 10;
  }, 'does not contain group'],

  ['unknown palette colour on an LED', (p) => {
    p.leds[0].colour = 'led-chartreuse';
  }, 'unknown palette colour'],

  ['malformed palette value', (p) => {
    p.palette['dial-green'].srgb = 'green';
  }, 'is not #rrggbb'],
];

console.log('\nnegative cases (each must be detected):');
for (const [name, mutate, match] of CASES) {
  const p = base();
  mutate(p);
  const problems = validateProfile(p);
  const caught = problems.some((m) => m.includes(match));
  console.log(`  ${caught ? 'ok  ' : 'FAIL'} ${name}`);
  if (!caught) {
    failures++;
    console.error(`         expected a problem containing "${match}"`);
    console.error(`         got: ${problems.length ? problems.join(' | ') : '(none)'}`);
  }
}

console.log(failures ? `\n${failures} failure(s)` : '\nall profile checks passed');
process.exit(failures ? 1 : 0);
