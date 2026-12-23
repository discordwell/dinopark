/**
 * 2026-12-23 (playtests one-1 to one-4: "45 to 110 seconds through dark ground with nothing to hear, see or choose"; one-3: "in twelve minutes no hunter
 * ever showed itself"): what the night does where nothing hunts near you (src/core/breach/stirs.ts, and `passesBy` in animals/prowl.ts). Every number
 * [guess], set by tools/play/spell.ts. Not `as const`, so a tool can turn one for a run.
 */
export const STIRS = {
  /** Something stirs so many seconds after the last thing you heard or saw that was not you, each time another number between these. Undo: 1e9 each. */
  gapSeconds: [14, 24] as readonly [number, number],
  longestSeconds: 34,
  /** Come up out of a room or a station you hear the first after so many seconds. */
  firstSeconds: 9,
  /** Nothing is asked for while a hunter's feet, a voice or the big one is this near. */
  nearMetres: 26,
  /** What stirs stands between these from you. */
  metres: { thing: [11, 46], lamp: [7, 34], call: [14, 110] } as Readonly<Record<'thing' | 'lamp' | 'call', readonly [number, number]>>,
  /** Not behind you: within so many degrees of the way you walk or look. */
  aheadDegrees: 115,
  /** The last so many kinds do not come again; and nothing, a stall or a lamp or an animal, ever does. */
  apart: 2,
  /** The small ones: how many cross, how far off, how quick, metres a second, and how far between them, metres. */
  small: { count: [2, 4] as readonly [number, number], metres: 14, half: 9, pace: 6.2, gapMetres: 1.1 },
  /** A lamp gutters for so long. */
  lampSeconds: 2.6,
  /** What a stall or a bin does brings the nearest calm pair to it to look, from no farther than this. */
  drawsMetres: 95,
}

/**
 * A hunter seen once (playtest one-3): a calm pair on its way somewhere is sent by a place you can see from where you will be: in a lamp's light, or against
 * the sky. It knows nothing of you; at `metres` from you it sees nobody who is down, and you may let it go by.
 */
export const PASSES = {
  /** Between these from where you will be, and within so many degrees of the way you walk or look. */
  metres: [13, 23] as readonly [number, number],
  aheadDegrees: 62,
  /** Out of your sight and hearing it hurries so. */
  hurryPace: 6.5,
  /** From so far off it walks. */
  walksMetres: 30,
  standSeconds: 6,
  /** How far off a pair may be to be sent. */
  fromMetres: 260,
}
