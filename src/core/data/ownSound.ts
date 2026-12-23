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
} as const
