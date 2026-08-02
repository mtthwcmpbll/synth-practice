import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';
// @ts-expect-error — dependency-free ESM, deliberately untyped
import { deviceLayout } from './lib/diagrams.mjs';

/**
 * A diagram spec. These are validated here rather than in the renderer so a
 * typo in a lesson file fails the build instead of silently drawing nothing.
 * Keys mirror the arguments of the matching function in src/lib/diagrams.mjs.
 */
const diagram = z.object({
  type: z.enum(['keyboard', 'steps', 'notegrid', 'dials', 'fifths', 'tracks', 'device']),
  /** drawing height in millimetres */
  h: z.number().positive(),

  // keyboard
  octaves: z.number().int().min(1).max(2).optional(),
  /** semitone index (0 = lowest C) -> label; "" draws an unlabelled dot */
  marks: z.record(z.string()).optional(),
  /** [lowSemitone, highSemitone, label]; overlapping spans auto-stack */
  brackets: z.array(z.tuple([z.number(), z.number(), z.string()])).optional(),
  nameWhites: z.boolean().optional(),

  // steps
  /** 0-based step indices to fill */
  filled: z.array(z.number().int().min(0).max(15)).optional(),
  labels: z.record(z.string()).optional(),
  rows: z.union([z.number().int(), z.array(z.string())]).optional(),

  // notegrid
  cells: z.record(z.array(z.number().int().min(0).max(15))).optional(),

  // dials
  pointers: z.array(z.number().min(0).max(1)).length(4).optional(),

  // fifths / tracks / device
  highlight: z.array(z.union([z.number().int(), z.string()])).optional(),

  // device
  /** profile id; defaults to the OP-Z */
  device: z.string().optional(),
  /** "auto" | "full" | a region id | a span such as "step.1-8" */
  view: z.string().optional(),
  /** control id -> LED colour name */
  leds: z.record(z.string()).optional(),

  caption: z.string().optional(),
}).superRefine((spec, ctx) => {
  if (spec.type !== 'device') return;
  // Validate by attempting the real layout: it already resolves control ids,
  // views, LED colours and the legibility floor, and its messages name the
  // offending value. Cheaper and truer than restating those rules in Zod.
  try {
    deviceLayout({ ...spec, w: 104.5, h: spec.h });
  } catch (e) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: (e as Error).message,
    });
  }
});

const exercises = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/exercises' }),
  schema: z.object({
    /** printed big on the page, e.g. "07" */
    num: z.string(),
    /** print order within the booklet */
    order: z.number().int().positive(),
    tag: z.enum(['MECHANICS', 'THEORY', 'EAR', 'RHYTHM']),
    title: z.string(),
    /** one or two sentences on why this exercise earns a page */
    why: z.string(),
    /** what to touch on the OP-Z before starting */
    setup: z.string(),
    /** the assignment itself */
    do: z.array(z.string()).min(2).max(5),
    /** the ear/tone layer — this is what makes it more than finger drilling */
    listen: z.string(),
    levelUp: z.string(),
    diagrams: z.array(diagram).max(2).default([]),
  }),
});

const matter = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/matter' }),
  schema: z.object({
    kind: z.enum(['howto', 'back']),
    order: z.number().int(),
    title: z.string(),
    tag: z.string(),
    intro: z.string().optional(),
    rotation: z.array(z.object({
      week: z.string(),
      exercises: z.string(),
    })).optional(),
    notesLabel: z.string().optional(),
    /** Front matter earns a diagram too — the how-to page is where the reader
     *  meets the instrument, before any exercise asks them to touch it. */
    diagrams: z.array(diagram).max(2).default([]),
  }),
});

export const collections = { exercises, matter };
