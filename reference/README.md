# Reference PDFs

Output from the original Python/ReportLab build, kept for visual comparison
until you've run `npm run zine` on a machine with Chromium available.

- `opz-zine-pages-a5.pdf` — 16 A5 pages, reading order. This is the shape
  `/print` should produce.
- `opz-zine-PRINT-a4.pdf` — the A5 file above run through this project's
  `scripts/impose.mjs`, which is how the imposer was verified end to end.
- `opz-zine-READER.pdf` — the old phone-shaped PDF reader. Superseded by the
  responsive `/` route; kept only so you can see what changed.

Delete this folder once the Astro output looks right.
