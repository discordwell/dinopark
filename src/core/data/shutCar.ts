/**
 * R430 (playtest day-6, 2026-12-27, in a jeep whose battery was flat, a head in at its door: "I took my hands off everything and sat still. It pulled me out. Fair? Half: I had no way to know what to do in a dead car"):
 * the door he can pull to in a car that does not go, and what comes to look for him through its glass (journey/shutCar.ts, journey/atTheGlass.ts). Metres, seconds, radians, in the jeep's own frame:
 * `ahead` of its middle and to its `right`; the driver sits on its left. Every number a [guess].
 */
export const SHUT_CAR = {
  /** What there is of them that sends his hand to the door: one that is after him or looks for him, one that only goes by, and a large one on its feet; no farther off than this. */
  comes: { hunts: 60, near: 26, large: 18, /** One that is after him and so near: then it is too late for the door. */ big: 9.5 },
  /**
   * The door. Held, E draws it to over `draws`, and it clicks; let go of before that it swings by itself, `swings` for all of its way, and bangs: heard so far. The nose of anything so near sees it shut.
   * The hand takes the leaf at `hand` where it stands open, and at `handle` once it is shut.
   */
  door: { draws: 1.35, swings: 0.3, bang: 13, nose: 3, hand: { ahead: 0.58, right: -1.2, high: 1.18 }, handle: { ahead: 0.02, right: -0.86, high: 1.06 } },
  /** While something comes and it stands open it goes a little on its hinge, so far (radians), and is heard so often. */
  sways: { by: 0.075, every: 2.7 },
  /** Nearer than this what is about it is heard through the glass as it is; the rest is dulled. */
  near: 3.2,
  /** With somebody at the glass the key that gets him down has to be held so long: a tap is his hand closing on the handle. */
  out: 0.6,
  /**
   * How far he may stir. His head may go round at `free` radians a second for ever; what it does over that runs up, and at `stares` they stop and look, at `found` they have him. A key pressed at the handle, going down in the seat or up in it,
   * the paper coming up or down count as `starts`. While they look (`looks`), what they see him do on top of it, from `grace` after it began, is as good as `found` from `more` on.
   */
  stir: { free: 0.9, stares: 0.38, found: 1.05, starts: 0.4, looks: 1.9, grace: 0.45, more: 0.16 },
  /** Its battery has just given out: a calm pair no farther off than `metres` comes to look at it, so that it is there after about `after` seconds, and not before he has had `least` to see what has happened; while he sits in it, or stands no farther from it than `by`. */
  calls: { metres: 120, after: 15, least: 3, by: 12 },
  /** Who comes to look: those after him from so far, those that look about from nearer, and who goes by his very door. The hand lamp burning in there is seen: they look at that, and after so long they have him. */
  from: { coming: 45, looking: 14, by: 5.5 }, lamp: 3,
  /** It is over after so long, by the night's own draw; where one is alone, after so long. A pair that has not got there by then has other things to do. */
  lasts: { two: [15, 25], one: [12, 17] }, late: 22,
  /** One that goes round it keeps so far off its sides. */
  round: 0.4,
  /** From farther off than this from where it is to stand it faces the way it goes, and not the car. */
  faces: 1.2,
  /** They trot up to it, and go the last of it at a walk. */
  pace: { trots: 3.6, walks: 1.35, last: 7, /** Beside it, from one place to the next, and up on to the bonnet. */ steps: 1.7, hops: 6.5 },
  /** Going, the one that was on the bonnet makes off so far; the other as far as `looksBack`, where it turns its head to the car for so long; and then both are gone, so far. */
  goes: { first: 16, looksBack: 7, looks: 1.7, off: 42 },
  /** Found: the first blow on the glass and the one it goes at, its head in after that, and its teeth, by when he is out by the other door or has shot it. And who was at the window is no sooner after him on his feet. */
  found: { cracks: 0.55, breaks: 1.3, head: 1.7, bites: 3.4, stuck: 1.2 },
  /** What they leave on the glass stays till the rain has washed it: a breath thins from its edge after so many seconds, twice, and is gone; the streak runs off from the end it began at, from then till then. */
  washed: { breath: [28, 70, 130], streak: [110, 190] },
  /** The bonnet's top over the ground. */
  bonnet: 1.3,
  /** How it rocks under them: its lean at the most, radians, how often a second, after how long it is still; and how low its nose stands with one on it. */
  rocks: { roll: 0.035, hz: 1.35, stills: 2.4, down: 0.02 },
} as const

/** Where one of them is, by the seconds of the scene as if it were `SCENE_SECONDS` long: its feet, which way it faces (0: as the car points, more is to the left), and where it has its eye, if that is said: the middle between both (0) or its left (1) or right (-1), its nose's way in the same frame. */
export interface GlassKey {
  readonly t: number
  readonly ahead: number
  readonly right: number
  readonly yaw: number
  readonly up?: true
  readonly eye?: { readonly ahead: number; readonly right: number; readonly high: number; readonly side: -1 | 0 | 1; readonly yaw: number; readonly pitch: number }
}
export const SCENE_SECONDS = 18

/** The one at his window, on the driver's side: along the car from behind, its nose on the glass; its eye at it; its claws at the door's edge. */
export const AT_WINDOW: readonly GlassKey[] = [
  { t: 0, ahead: -2.9, right: -2.05, yaw: -0.2 },
  { t: 1.6, ahead: -2.35, right: -2, yaw: -0.45 },
  { t: 3, ahead: -1.75, right: -1.95, yaw: -0.5, eye: { ahead: -0.72, right: -1.13, high: 1.42, side: 0, yaw: -0.5, pitch: 0.05 } },
  { t: 6.6, ahead: -0.85, right: -1.95, yaw: -0.5, eye: { ahead: 0.22, right: -1.13, high: 1.5, side: 0, yaw: -0.5, pitch: 0.05 } },
  { t: 8, ahead: -0.85, right: -1.95, yaw: -0.5, eye: { ahead: 0.26, right: -1.15, high: 1.46, side: 0, yaw: -0.55, pitch: 0.05 } },
  { t: 9.6, ahead: -1.3, right: -1.85, yaw: -0.25, eye: { ahead: -0.1, right: -1.04, high: 1.6, side: -1, yaw: 0.05, pitch: 0.02 } },
  { t: 12.8, ahead: -1.3, right: -1.85, yaw: -0.25, eye: { ahead: -0.06, right: -1.03, high: 1.62, side: -1, yaw: 0.08, pitch: 0.04 } },
  { t: 13.8, ahead: -1.45, right: -1.95, yaw: -0.8, eye: { ahead: -0.72, right: -1.25, high: 1.3, side: 0, yaw: -0.8, pitch: 0.3 } },
  { t: 16, ahead: -1.45, right: -1.95, yaw: -0.8, eye: { ahead: -0.7, right: -1.25, high: 1.28, side: 0, yaw: -0.8, pitch: 0.3 } },
]
/** The other: up on the bonnet, its head down before the windscreen from one side to the other, and off it again. */
export const ON_BONNET: readonly GlassKey[] = [
  { t: 0, ahead: 3.9, right: 1, yaw: 2.9 },
  { t: 1.7, ahead: 3.6, right: 0.9, yaw: 2.9 },
  { t: 2.2, ahead: 1.6, right: 0.1, yaw: 3.14, up: true },
  { t: 4.4, ahead: 1.6, right: 0.1, yaw: 3.14, up: true },
  { t: 5.6, ahead: 1.62, right: 0.15, yaw: 3.14, up: true, eye: { ahead: 1.02, right: 0.35, high: 1.62, side: 0, yaw: 3, pitch: 0.2 } },
  { t: 7.2, ahead: 1.6, right: -0.05, yaw: 3.14, up: true, eye: { ahead: 0.98, right: -0.3, high: 1.6, side: 0, yaw: 3.2, pitch: 0.18 } },
  { t: 9.4, ahead: 1.6, right: -0.08, yaw: 3.14, up: true, eye: { ahead: 0.96, right: -0.42, high: 1.62, side: 1, yaw: 2.3, pitch: 0.1 } },
  { t: 10.4, ahead: 1.62, right: 0, yaw: 3.14, up: true },
  { t: 11.6, ahead: 1.62, right: 0.1, yaw: 2.4, up: true },
  { t: 12.1, ahead: 2.1, right: 2.3, yaw: -1.4 },
]
/** By the same seconds: when the one goes from the bonnet's side, when the other goes from the window; the nose drawn in at the glass, its breath on it, and where along the window (`ahead`); the claws at the door. */
export const SCENE_BEATS = {
  off: 12.6, leaves: 16,
  sniffs: [0.5, 3.4, 4.7, 6], breath: [{ t: 3.6, ahead: -0.3 }, { t: 7.3, ahead: 0.5 }, { t: 10.6, ahead: 0.4 }], streak: { from: 3.2, to: 6.6 }, breathes: [7.2, 10.5, 12.2], claws: [14.1, 14.75, 15.4], up: 2.2, steps: [3.1, 5.2, 9.9], down: 12.1,
} as const
