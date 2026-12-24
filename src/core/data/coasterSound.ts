/** The numbers of the coaster's sounds (src/game/sound/coasterVoices.ts, R324): hertz, seconds and shares, every one a guess. */
export const COASTER_SOUND = {
  piece: { level: 0.2, woodHz: 190, railHz: 392, railSeconds: 0.5, steps: [0, 2, 4, 7, 9, 12, 9, 7] },
  chain: { level: 0.07, clacks: 9, gap: 0.105, hz: 1500, lowHz: 180 },
  rush: { level: 0.16, seconds: 1.1, hz: [240, 900], lowHz: 95 },
  scream: { level: 0.1, voices: 4, seconds: [0.7, 1.25], hz: [620, 1050], mouthHz: [1100, 1900] },
  /** The long dive of any ride (R361): the rattle over the top, then air that falls as far as the ride does, a cable's or a rail's hum bending down under it. */
  dive: { level: 0.2, seconds: [1.3, 2.3], fromHz: 1500, toHz: 210, humHz: [196, 82], rattles: 4, rattleHz: 420 },
} as const
