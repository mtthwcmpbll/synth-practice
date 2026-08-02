/**
 * Copy that belongs to the book as an object rather than to any one lesson.
 * Kept out of the content collections because it is not a page you iterate on.
 */
export const BOOK = {
  title: 'OP-Z FIELD MANUAL',
  subtitle: 'a practice zine for hands and ears',
  edition: 'vol. 1  ·  twenty-nine exercises',
  kicker: 'UNOFFICIAL · FOR THE OP-Z',
  coverFields: ['this copy belongs to', 'started'],
  coverFoot: 'fold · staple · keep it with the instrument',
} as const;

/**
 * Saddle stitch needs a page count divisible by four. If you add exercises,
 * add them in fours or pad with blank pages — scripts/impose.mjs will refuse
 * to run otherwise.
 */
export const PAGES_PER_SHEET = 4;
