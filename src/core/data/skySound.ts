/** The numbers of the cliffs' two sounds (src/game/sound/skyVoices.ts, R275): hertz, seconds and shares. Every number a guess. */
export const SKY_SOUND = {
  cry: { level: 0.44, hz: 640, spread: 0.24, breaksTo: 0.62, longSeconds: 0.55, shortSeconds: 0.17, gapSeconds: 0.07, after: [0, 3], raspHz: 34, rasp: 0.55, formants: [1350, 2700, 4100], formantQ: 5, breath: 0.16 },
  plunge: { level: 0.62, seconds: 0.5, fromHz: 5200, toHz: 420, drops: 9, dropsOver: 0.55 },
  /** One of them cries this often while the view is near, and past this half height of the view nobody hears them. */
  everySeconds: [3.5, 9], fromHalfM: 330,
} as const
