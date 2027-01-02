/**
 * Storms (the coordinating session, 2026-12-29; notes/design/round-15/small-break.md): the current fails in the fences of one zone, and whoever is most restless there gets out. A strong
 * fence holds a fed animal for good, so that what he pays for keeps its word; without storms whoever had bought them all would have sat at the control screen once a year, or never,
 * and it is one of the game's three parts. By day it rains in a storm and at no other time, so that the sky says it too. Lengths in months.
 */
export const STORM = {
  /** One in so many months, in the middle, where there is a strong fence to fail. The one number for how often: tools/play/unrest.ts says what comes of it. */
  every: 9,
  /** And never two nearer to each other than so many. */
  apart: 4,
  /** It is told so long before. */
  told: 0.5,
  /** So long it lasts, and after so much of that the animal is out. */
  lasts: 0.12,
  goes: 0.35,
  /** A zone closed for it is emptied from so long before. */
  empties: 0.15,
  /** What closing for it costs, of what a month takes there: a month played with it and without, the zoo 0.42 to 0.49, a zone of the island 0.14 to 0.40 [tools/areas/stormCosts.ts]. */
  takes: { zoo: 0.46, zone: 0.24 },
  /** The first escape of the game, for whoever has the fence already round the one that was to go: within so many months after it has been told, not before the third month of the zoo is over and not after the sixth. */
  first: { within: 1, from: 3, by: 6 },
} as const
