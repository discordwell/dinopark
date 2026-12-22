/**
 * How much the night says (R244). `SPOKEN` is today's night. `HUSHED`, the night with a face (R264), is less, nearer, and with
 * silence before: what lives in the grass stops earlier and is slower to start again; the pack does not chatter or chuckle,
 * it breathes, close by or not at all; the bed under everything goes almost out while a hunter is awake to you, so the
 * growl (GROWL, the default before an attack, unchanged) comes out of nothing. And once in a long while a dead lamp's
 * speaker near you, full of water, plays the first notes of the park's own chime.
 *
 * Data and pure choices only; the engine reads it (engine.ts, beds.ts).
 */
import type { SoundCue } from '../../contract/view.ts'
import { EARS, NIGHT_BED, PROWL } from '../../core/data/sound.ts'
import type { Vec2 } from '../../core/geom/vec2.ts'
import type { SoundScene } from './scene.ts'

type Between = readonly [number, number]
export interface NightTuning {
  readonly bed: {
    readonly insects: { readonly hushMetres: number; readonly backSeconds: number }
    readonly calls: { readonly everySeconds: Between; readonly volume: number }
    readonly whistle: number
    /** The rain you see, heard: its share of RAIN's own level; 0, not heard. */
    readonly rain: number
    /** The drowned speaker: every so many seconds, from a dead lamp's post this near; null, never. */
    readonly speaker: null | { readonly everySeconds: Between; readonly metres: Between; readonly volume: number; readonly sag: number; readonly slower: number; readonly crackle: number; readonly hz: number; readonly gurgleHz: number }
  }
  readonly duck: { readonly db: number; readonly nearMetres: number; readonly seconds: number; readonly backSeconds: number }
  /** R265: while a hunter near you growls: the bed's level, how fast it goes there, and how long past the growl it stays; null, it does not. */
  readonly worst: null | { readonly bedDb: number; readonly seconds: number; readonly afterSeconds: number }
  /** What is said in place of a sound, how loud, and past how many metres it is not said at all. */
  readonly as: Readonly<Partial<Record<SoundCue['sound'], { readonly sound: SoundCue['sound']; readonly volume: number; readonly withinMetres: number }>>>
}

export const SPOKEN: NightTuning = {
  bed: { insects: NIGHT_BED.insects, calls: NIGHT_BED.calls, whistle: NIGHT_BED.wind.whistle, rain: 0, speaker: null },
  duck: { db: PROWL.duckDb, nearMetres: EARS.nearMetres, seconds: PROWL.duckSeconds, backSeconds: PROWL.backSeconds },
  worst: null,
  as: {},
}

export const HUSHED: NightTuning = {
  bed: {
    insects: { hushMetres: 40, backSeconds: 14 },
    calls: { everySeconds: [38, 85], volume: 0.7 },
    whistle: 0.05,
    rain: 0.36,
    speaker: { everySeconds: [150, 280], metres: [6, 24], volume: 0.5, sag: 0.42, slower: 1.75, crackle: 0.25, hz: 760, gurgleHz: 5.5 },
  },
  duck: { db: -19, nearMetres: 22, seconds: 1.4, backSeconds: 7 },
  worst: { bedDb: -34, seconds: 0.18, afterSeconds: 0.7 },
  as: {
    'pack.chitter': { sound: 'animal.prowl', volume: 0.8, withinMetres: 14 },
    'pack.follow': { sound: 'animal.prowl', volume: 0.7, withinMetres: 18 },
    'animal.hiss': { sound: 'animal.hiss', volume: 0.55, withinMetres: 16 },
  },
}

/** Which of the two a scene is heard with. */
export const tuningOf = (scene: SoundScene): NightTuning => ('speaks' in scene && scene.speaks === true ? HUSHED : SPOKEN)

/** What is heard for `cue` from `metres` off under `tuning`: itself, another sound more or less loud, or nothing. */
export function heardAs(tuning: NightTuning, cue: SoundCue, metres: number): { readonly cue: SoundCue; readonly voice: SoundCue['sound'] } | null {
  const swap = tuning.as[cue.sound]
  if (!swap) return { cue, voice: cue.sound }
  if (metres > swap.withinMetres) return null
  return { cue: { ...cue, volume: cue.volume * swap.volume }, voice: swap.sound }
}

/** The dead lamp's post the speaker speaks from: the nearest within its reach, behind you sooner than ahead; none, null. */
export function speakerPost(posts: readonly Vec2[], player: Vec2, [near, far]: Between): Vec2 | null {
  let best: Vec2 | null = null
  let gap = far
  for (const p of posts) {
    const d = Math.hypot(p.x - player.x, p.z - player.z)
    if (d >= near && d <= gap) [best, gap] = [p, d]
  }
  return best
}
