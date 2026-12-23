/**
 * The night across the island (R339 to R343; docs/design/12-the-night-across-the-island.md): its one table of constants, read only
 * under `BreachAct.journey`. Every number a [guess] until a tool or a player has tried it. Metres and seconds.
 */

import type { Goal } from '../../contract/journey.ts'

export const JOURNEY = {
  /** How many areas the night goes through at most, the landing among them ("up to four areas"). */
  areas: 4,
  /** What makes an area one he cared for: what he built, painted, named and bred there, and not what it earned. */
  cares: { pen: 2, named: 3, painted: 4, bred: 4, zoo: 3, tower: 2, resort: 1.5, range: 3, ride: 3, line: 4, coaster: 6, decor: 0.25, decorMost: 10, attention: 0.2 },
} as const

/** The one keepers' hall of an area (in place of ZONES' three rooms): the most pens it has a tunnel to, the nearest first, and none farther off than this. */
export const HALL = {
  pens: 8,
  reachMetres: 330,
} as const

/** What stands on a gate's lintel, by where it leads, nine letters at the most (view/placeName.ts), and `road` on an area's own from inside. The paper has the same words. */
export const GATE_NAMES: Readonly<Record<Goal | 'road', string>> = {
  road: 'The road', town: 'Town gate', landing: 'Landing', stables: 'Stables', safari: 'Range', aviary: 'Cliffs', hatchery: 'Hatchery', high: 'High land', woods: 'Old woods', townroad: 'Town road',
}

/** A gate between a leg and the next (the area's gate on its road, and the road's own ends). */
export const LEG_GATE = {
  /** He is through it this far past its line. */
  pastMetres: 1.1,
  /** Its leaves come together behind him over this long; no sooner than this does the next leg begin. */
  shutSeconds: 2.6,
  /** Where he stands as the next leg begins, metres before its gate's line. */
  inMetres: 2.6,
  /** Between them it goes dark before his eyes from and to these seconds after he is through, and clears from and to these of the next leg. */
  darkens: [1.1, 2.3],
  clears: [0.5, 2.2],
  /** Past a road's fork by this much, the area at the end of that arm is laid. */
  armMetres: 26,
} as const

/** A road between two areas: how it lies. */
export const ROAD_LIES = {
  /** The ground it is laid on, in site cells: across and down, inside the site's 30 by 20. */
  cells: { from: 4, to: 26, top: 0, bottom: 20 },
  /** A gate stands this far inside the ground's edge. */
  gateIn: 5,
  /** Two arms' ends are no nearer each other than this, round the middle (radians). */
  apart: 0.95,
  /** Its fork lies this far along the way from the gate he comes out of to the middle of the ground. */
  forkShare: 0.72,
  /** How far its bends go off the straight line, and one for every so many metres. */
  bends: { off: [12, 30], every: 92 },
  /** Half its width. */
  half: 3.1,
  /** Its ditches: how far out from its edge their middle lies, half their width, how deep, how long a stretch and the gaps between, metres. */
  ditch: { out: 2.7, half: 0.85, deep: 1.15, long: [34, 62], gap: [10, 26] },
  /** The river it crosses: half its bed. */
  river: { half: 3.4 },
  /** The culverts under it, one for so many metres, and half their bore. */
  culvert: { every: 170, half: 0.75 },
  /** Footpaths off into the country and back: one for so many metres, how far out they go. */
  tracks: { every: 120, out: [16, 34] },
  /** Its lamps: one for so many metres, the share that still burns, by how late it is (R341). */
  lamps: { every: 44, burns: [0.5, 0.36, 0.24, 0.14] },
  /** What stands along it: something to hide behind on each side every so many metres. */
  beside: { every: 7.5, out: [0.9, 3.6] },
  /** What stands over its country: one tried every so many metres, out to this far from the road; the share that stands. */
  over: { every: 6.2, out: 88, share: 0.62 },
} as const

/** Who is out on it (R343). */
export const ROAD_LIFE = {
  /** Pairs of hunters: one for so many metres of it, and as many more by how late it is; the least and the most. */
  pairs: { every: 210, late: 0.5, least: 2, most: 6 },
  /** None lives within this many metres of the gate he comes out of. */
  clearOfStart: 95,
  /** Its huts: one an arm at about this share of its length, and the rounds in each, by how late it is; nothing: a dark hut. */
  hut: { at: [0.46, 0.62], rounds: [4, 3, 2, 0] },
} as const
