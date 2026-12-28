/**
 * The sounds of what he built, at night (R287, R294; src/game/sound/ownVoices.ts): hertz, seconds and shares, every one a [guess] measured
 * (tools/sound/table.ts) and listened to by nobody yet. `level` is a voice's own; the rest is how loud the frame asks for it (src/core/view/cableView.ts).
 */
export const OWN_SOUND = {
  hum: { level: 0.3, every: 0.75, seconds: 1.15, hz: 49, wheelHz: 11, aboard: 0.8, near: 1, motor: 1 },
  idles: { level: 0.2, hz: 46 },
  motor: { level: 0.42, hz: 37 },
  creak: { level: 0.75, every: 4.3, metres: 24, seconds: 0.75, hz: [148, 262], aboard: 0.9, near: 0.6 },
  horn: { level: 0.95, hz: [233, 294, 349], seconds: 1.45 },
  starts: { level: 0.45, fromHz: 14, hz: 49, seconds: 1.9 },
  stops: { level: 0.4, toHz: 11, seconds: 1.7 },
  dies: { level: 0.45, seconds: 2.6 },
  clunk: { level: 0.6 },
  mast: { level: 0.7, ticks: 7, gap: 0.075 },
  rung: { level: 0.7, hz: 760 },
  rain: { level: 0.3, every: 0.7, seconds: 1.15, taps: 26, volume: 1 },
  water: { level: 0.32, every: 0.8, seconds: 1.25, metres: 26, volume: 1 },
  /**
   * R402, the high land's lift (src/core/view/liftView.ts), which has no motor. `wheel` carries over the ground to the gate, by `law`: a large iron wheel the wind turns a quarter round, that cries on its axle and falls back.
   * `runs`: its two little wheels on the cable, faster and higher the faster it goes. `bites`: the brake on them. `hangs`: they run down, and it swings. `tooth`: a pawl over a ratchet. `knock`: something under it, against its floor.
   * `thunder`: near, and rolling off over the ridge.
   */
  lift: {
    law: { nearMetres: 42, power: 0.72 },
    wheel: { level: 0.5, hz: [[318, 452], [402, 286]] as readonly (readonly [number, number])[], at: [0, 1.25], cries: [1.05, 0.8], knockHz: 128, seconds: 3 },
    runs: { level: 0.5, every: 0.5, seconds: 0.85, hz: [96, 262], hissHz: [900, 2600] },
    lets: { level: 0.7 },
    bites: { level: 0.55, hz: 1180, seconds: 0.9 },
    hangs: { level: 0.7, seconds: 2.2 },
    tooth: { level: 0.8, hz: 610 },
    lowers: { level: 0.75, every: 0.62, clacks: 4, hz: 430, lowHz: 66 },
    lands: { level: 0.8 },
    knock: { level: 1.2, hz: 92, seconds: 0.8 },
    leans: { level: 0.75, seconds: 1.3, seams: 6 },
    thunder: { level: 0.95, seconds: 5.2, after: 0.55 },
  },
  /** R326, his coaster (src/core/view/trainView.ts). `law`: how far the loud of it carries, for it is heard across the park (engine.ts hearCue). */
  train: {
    law: { nearMetres: 24, power: 1.15 },
    off: { level: 0.7, seconds: 1.5 },
    bell: { level: 0.24, hz: 1320, strokes: 9, gap: 0.085 },
    chain: { level: 1, every: 0.62, clacks: 5, hz: 520, lowHz: 74 },
    rolls: { level: 0.95, every: 0.55, seconds: 0.95, hz: 62, knocks: [0, 0.13, 0.31, 0.44] },
    rush: { level: 0.75, every: 0.7, seconds: 1.2, hz: [300, 1150] },
    falls: { level: 0.75, seconds: 2.4 },
    brakes: { level: 0.7, seconds: 1.9, hz: 1480 },
    fills: { level: 0.7, every: 0.5, hz: 41, metres: 26 },
    ready: { level: 0.7 },
    creaks: { level: 1, every: 6.3, metres: 22, near: 0.8, hz: [96, 170], seconds: 1.1 },
    wind: { level: 1.1, every: 1.3, seconds: 2.3, hz: [210, 420] },
    /** R438, from the front seat. `still`: how much of the world is left in the second at the top, decibels, and how quickly it goes and comes back. */
    sits: { level: 0.6 },
    bar: { level: 0.75, hz: 1150, teeth: 6, over: 0.38 },
    still: { level: 0.7, db: -38, goes: 0.3, back: 0.12 },
    down: { level: 0.9, seconds: 3.4 },
    snaps: { level: 0.8 },
  },
} as const
