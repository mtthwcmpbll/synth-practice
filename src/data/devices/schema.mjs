/**
 * Device profile validation.
 *
 * Returns a list of problems rather than throwing, so the checker can report
 * every fault in one pass instead of making you fix them one rebuild at a
 * time. Dependency-free: this runs in bare node, before Astro exists.
 *
 * The rules here are the ones that catch real damage — geometry escaping the
 * device, ids colliding, two LED colours collapsing onto one mark. A profile
 * check that cannot fail is decoration, so scripts/check-device-profiles.mjs
 * deliberately breaks a copy of the profile and asserts each rule fires.
 */

const EPS = 0.05;   // mm; geometry is quoted to 2dp
const ID_RE = /^[a-z0-9][a-z0-9#-]*$/;

const boxOk = (b) => b && ['x', 'y', 'w', 'h'].every(
  (k) => typeof b[k] === 'number' && Number.isFinite(b[k]),
);

const inside = (outer, inner) =>
  inner.x >= outer.x - EPS
  && inner.y >= outer.y - EPS
  && inner.x + inner.w <= outer.x + outer.w + EPS
  && inner.y + inner.h <= outer.y + outer.h + EPS;

/** Box of one member of a group, by index. Shared with the renderer. */
export function memberBox(group, i) {
  const { box } = group;
  if (group.offsets) {
    return {
      x: box.x + group.offsets[i],
      y: box.y,
      w: group.memberWidth,
      h: group.memberHeight ?? box.h,
    };
  }
  const pitch = group.pitch ?? box.w;
  return { x: box.x + i * pitch, y: box.y, w: pitch, h: box.h };
}

/** Full control id for a group member — singleton groups use the bare id. */
export const memberId = (group, i) =>
  group.members[i] === '' ? group.id : `${group.id}.${group.members[i]}`;

export function validateProfile(profile) {
  const problems = [];
  const bad = (m) => problems.push(m);

  for (const f of ['id', 'label']) {
    if (typeof profile?.[f] !== 'string' || !profile[f]) bad(`missing ${f}`);
  }
  for (const f of ['width', 'height']) {
    if (typeof profile?.[f] !== 'number' || profile[f] <= 0) bad(`missing or invalid ${f}`);
  }
  if (!Array.isArray(profile?.sources) || profile.sources.length === 0) {
    bad('sources is empty — every profile must record where its facts came from');
  }
  if (problems.length) return problems;

  const envelope = { x: 0, y: 0, w: profile.width, h: profile.height };
  const seen = new Map();
  const groupsById = new Map();

  for (const g of profile.groups ?? []) {
    if (!ID_RE.test(g.id ?? '')) { bad(`group id "${g.id}" is not kebab-case`); continue; }
    if (groupsById.has(g.id)) bad(`duplicate group id "${g.id}"`);
    groupsById.set(g.id, g);

    if (!boxOk(g.box)) { bad(`group "${g.id}" has an invalid box`); continue; }
    if (!inside(envelope, g.box)) {
      bad(`group "${g.id}" box escapes the device envelope`);
    }
    if (!Array.isArray(g.members) || g.members.length !== g.count) {
      bad(`group "${g.id}" declares count ${g.count} but has ${g.members?.length} members`);
      continue;
    }

    // A group is laid out either on a uniform pitch or on explicit offsets.
    if (g.offsets) {
      if (g.offsets.length !== g.count) {
        bad(`group "${g.id}" has ${g.offsets.length} offsets for ${g.count} members`);
      }
      if (typeof g.memberWidth !== 'number') {
        bad(`group "${g.id}" uses offsets but declares no memberWidth`);
      }
    } else if (g.count > 1) {
      const span = g.count * g.pitch;
      if (Math.abs(span - g.box.w) > EPS) {
        bad(`group "${g.id}": ${g.count} x pitch ${g.pitch?.toFixed(4)} = `
          + `${span.toFixed(4)}mm, but its box is ${g.box.w}mm wide`);
      }
    }

    for (let i = 0; i < g.count; i++) {
      const id = memberId(g, i);
      if (seen.has(id)) bad(`duplicate control id "${id}"`);
      seen.set(id, true);
      if (!inside(envelope, memberBox(g, i))) {
        bad(`control "${id}" escapes the device envelope`);
      }
    }

    if (g.colours) {
      for (const c of g.colours) {
        if (!profile.palette?.[c]) bad(`group "${g.id}" references unknown palette colour "${c}"`);
      }
    }
  }

  // LED vocabulary: names and marks must both be unique. Two colours sharing a
  // mark is the failure that survives review and dies on the photocopier.
  const marks = new Map();
  const ledNames = new Set();
  for (const led of profile.leds ?? []) {
    if (ledNames.has(led.name)) bad(`duplicate LED colour "${led.name}"`);
    ledNames.add(led.name);
    if (marks.has(led.mark)) {
      bad(`LED colours "${marks.get(led.mark)}" and "${led.name}" share mark `
        + `"${led.mark}" — they would be identical in grayscale`);
    }
    marks.set(led.mark, led.name);
    if (!profile.palette?.[led.colour]) {
      bad(`LED "${led.name}" references unknown palette colour "${led.colour}"`);
    }
    if (!led.means) bad(`LED "${led.name}" has no legend text`);
  }

  for (const r of profile.regions ?? []) {
    if (!boxOk(r.box)) { bad(`region "${r.id}" has an invalid box`); continue; }
    if (!inside(envelope, r.box)) bad(`region "${r.id}" escapes the device envelope`);
    for (const gid of r.contains ?? []) {
      const g = groupsById.get(gid);
      if (!g) { bad(`region "${r.id}" claims unknown group "${gid}"`); continue; }
      if (!inside(r.box, g.box)) {
        bad(`region "${r.id}" does not contain group "${gid}"`);
      }
    }
  }

  for (const c of Object.values(profile.palette ?? {})) {
    if (!/^#[0-9a-f]{6}$/i.test(c.srgb ?? '')) bad(`palette entry "${c.srgb}" is not #rrggbb`);
  }

  return problems;
}
