/**
 * The sounds of a jeep on the road at night (R340; src/game/sound/jeepVoices.ts): hertz, seconds and shares, every one a [guess] measured
 * (tools/sound/table.ts) and listened to by nobody yet. `level` is a voice's own; how loud the frame asks for it is src/core/view/jeepView.ts.
 */
export const JEEP_SOUND = {
  /** The bell of a door left open with the key in it. */
  bell: { level: 0.34, hz: [1318, 1046], gap: 0.42, seconds: 0.8 },
  door: { level: 0.6 },
  fits: { level: 0.6 },
  dead: { level: 0.5 },
  ticks: { level: 0.28 },
  starter: { level: 0.5, hz: 96, beats: 6.4, seconds: 1.45 },
  coughs: { level: 0.75, seconds: 0.6 },
  catches: { level: 0.8, seconds: 1.5 },
  /** The motor: how often its cylinders fire a second, standing, rolling, driven; each a grain laid over the next. */
  motor: { idles: { level: 0.42, hz: 27, seconds: 1.9 }, rolls: { level: 0.5, hz: 39, seconds: 1.6 }, drives: { level: 0.58, hz: 58, seconds: 1.4 } },
  /** R371: the tyres on the side he turns to; two wheels in the verge. */
  bites: { level: 0.9, hz: [1500, 760], seconds: 0.5, stones: 9, stoneHz: 2100 },
  verge: { level: 1, hz: 420, seconds: 1.1, thuds: 6, thudHz: 84 },
  /** R375: two reeds a third apart, as old jeeps have them. */
  horn: { level: 0.95, hz: [349, 440], seconds: 0.62 },
  /** R418: a stroke of its one wiper over the wet glass, its rubber worn. */
  wipes: { level: 0.5, hz: [980, 1420, 860], seconds: 0.92, rubHz: 720, knockHz: 210 },
  brakes: { level: 0.42, hz: [820, 610], seconds: 0.7 },
  stops: { level: 0.7, seconds: 1.8 },
  cools: { level: 0.3, hz: [1900, 3400], seconds: 1.5 },
  struck: { level: 0.95 },
  glass: { level: 0.7, seconds: 0.9 },
  /** R430: its door by his own hand, the weight of one of them on it, claws, and a nose at the glass. */
  groans: { level: 0.5, seconds: 0.9 },
  sways: { level: 0.5 },
  shuts: { level: 0.85 },
  clicks: { level: 0.5 },
  grips: { level: 0.4 },
  mounts: { level: 0.95, creakHz: [230, 150], seconds: 0.9 },
  treads: { level: 0.6 },
  springs: { level: 0.7, creakHz: [140, 260], seconds: 0.7 },
  claws: { level: 0.65, hz: [2700, 1500], seconds: 0.62 },
  fogs: { level: 0.8, seconds: 0.42 },
} as const
