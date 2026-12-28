/**
 * 2026-12-23: what stirs in the night, by ear (src/game/sound/stirVoices.ts). Every number [guess], set against the rain by tools/sound/table.ts, since no agent hears.
 * `stall`: seven notes of a tune through a small horn, each slower and flatter; `flag`: a wire rope on a hollow pole; `bin`: tin going over, and its
 * ribs on the paving as it rolls; `bough`: three cracks, leaves torn through, a thud; `lamp`: two buzzes and a tick; `small`: claws the size of a thumb, and two chirps.
 */
export const STIR_SOUND = {
  stall: { level: 1.1, baseHz: 523, notes: [0, 4, 7, 4, 5, 2, -1], beat: 0.26, slows: 1.17, sinksCents: 5, ring: 0.7, over: [[2.76, 0.35], [5.4, 0.12]], hornHz: 1150, hornQ: 0.9 },
  flag: { level: 0.8, knocks: 6, hz: 684, over: [[2.32, 0.5], [4.25, 0.25]], ring: 0.55, gap: [0.24, 0.7] },
  bin: { level: 1.2, fallHz: 420, shellHz: 238, over: [[1.7, 0.6], [2.9, 0.4], [4.3, 0.2]], ribs: 12, ribHz: 640 },
  bough: { level: 1.1, crackHz: 1250, cracks: [0, 0.05, 0.19], fallsAt: 0.32, fallSeconds: 0.9, leavesHz: 3400, thudHz: 92, thudAt: 1.12 },
  lamp: { level: 0.8, humHz: 100, buzzes: [[0, 0.5], [0.8, 0.25], [1.4, 0.9]], diesAt: 2.35 },
  /** R444, on a calm night: a long low hoot, and after a while a short one and a long one; each: when, and how long. */
  owl: { level: 0.9, hz: 372, hoots: [[0, 0.46], [1.35, 0.17], [1.62, 0.62]], sinks: 0.93, breathHz: 820 },
  small: { level: 0.9, feet: 26, gap: 0.055, footHz: [1500, 2900], chirps: [0.35, 0.95], chirpHz: [2600, 3700] },
} as const
