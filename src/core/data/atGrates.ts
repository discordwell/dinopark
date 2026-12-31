/**
 * 2026-12-31: what is over him while he goes in one of his keepers' tunnels, and knows of him by an iron grate (breach/animals/atGrates.ts). [mine], every number. It gets no nearer to him than the bars.
 * - `hears`: from so far it comes to the grate he goes by upright, or runs by, metres: a pen's large one, and the large one that goes about.
 * - `large`: from so far off a grate its eyes find him in the light under that (`eyes`: the tallest looks down by it from across its pen); it stands over him so many seconds, and `sees` more while it has him before them, `most` in all; gives up a way of more
 *   than `way` seconds; at what pace it comes; and not again for `again` seconds.
 * - `pair`: one of the two at the bars and the other `beside`, metres; `keeps`: so long after it last saw him; `most` in all; `again`, as above.
 * - `wakes`: what lies asleep in a pen, or eats there, hears of his feet by a grate of it, as KEEPER_EARS has it of a man in the pen: `share` a second beside the grate, falling to nothing at `metres` from it. Going by once upright it stirs, and sighs; to
 *   and fro, or at a run, it is up, and comes to the bars.
 * - `growls`: the seconds between two growls at him.
 */
export const AT_GRATE = {
  hears: { pen: { step: 16, run: 40 }, big: { step: 26, run: 60 } },
  large: { eyes: 12, stands: 5, sees: 3, most: 9, way: 14, pace: 3.6, again: 24 },
  pair: { pace: 4.4, beside: 2.4, keeps: 3, most: 11, again: 22 },
  wakes: { step: { metres: 30, share: 0.24 }, run: { metres: 44, share: 0.8 } },
  growls: 4,
} as const
