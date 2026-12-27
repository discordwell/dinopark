/** R434: the open land between the roads of the night, as it is seen and heard (journey/fieldPlaces.ts laid it; breach/field.ts steps what moves): the things that stand in it, the tracks over it, and those of his own that are out there. */
import type { BreachState } from '../../contract/breach.ts'
import { FIELD_KINDS } from '../../contract/journey.ts'
import type { BreachLevel } from '../../contract/level.ts'
import type { SpeciesId } from '../../contract/park.ts'
import type { EntityView, OpeningMoment, SoundCue } from '../../contract/view.ts'
import { fieldNight } from '../breach/field.ts'
import { FIELD_MAKES, HIS_OUT } from '../data/field.ts'
import { bornScale, centsOf, lookOf } from '../data/genes.ts'
import { WARNING } from '../data/look.ts'
import { TICK_HZ } from '../data/scale.ts'
import { SPECIES } from '../data/species.ts'
import { TIDE } from '../data/tide.ts'
import { distance } from '../geom/vec2.ts'
import { groundAt } from '../ground/world.ts'
import { entity, v3 } from './parkPlan.ts'
import { printEntity } from './tideView.ts'

/** A thing is in the frame from so far; the tall ones from farther. */
const SEEN = { low: 70, tall: 110 } as const
/** Who can wear the saddle, by its variant (assets/looks/brochure/field/saddle.ts). */
const SADDLE_OF: readonly SpeciesId[] = ['triceratops', 'stegosaurus', 'diplodocus']
const key = (i: number): string => `field:his:${i}`

export function fieldEntities(level: BreachLevel, b: BreachState): EntityView[] {
  const F = level.road?.field, you = b.player.at
  if (F === undefined || b.player.underground !== null) return []
  const night = fieldNight(level, b), seconds = b.tick / TICK_HZ
  return [
    ...F.things.flatMap((t, i): EntityView[] => {
      if (distance(t.at, you) > (FIELD_MAKES[t.kind].high > 3 ? SEEN.tall : SEEN.low)) return []
      const g = night.gates[i]
      return [entity(`field:${i}`, 'prop.field', v3(t.at.x, groundAt(level, t.at), t.at.z), { facing: t.facing, variant: FIELD_KINDS.indexOf(t.kind), clip: 'on', clipTime: t.kind === 'gate' ? (g === undefined ? 0 : -g.to * g.open) : seconds + i * 1.7 })]
    }),
    ...F.prints.flatMap((f, i): EntityView[] => (distance(f.at, you) > TIDE.trails.seen ? [] : [printEntity(level, `field:print:${i}`, f, i)])),
    ...F.his.flatMap((own, i): EntityView[] => {
      const h = night.his[i]!
      if (h.does === 'gone' || distance(h.at, you) > SEEN.tall) return []
      const traits = own.genes === undefined ? undefined : lookOf(own.species, own.genes), clip = h.does === 'feeds' ? 'eat' as const : h.does === 'along' ? 'walk' as const : h.does === 'runs' ? 'run' as const : 'idle' as const
      const at = v3(h.at.x, groundAt(level, h.at), h.at.z), size = traits === undefined ? {} : { scale: bornScale(traits) }, since = (b.tick - h.since) / TICK_HZ
      // R434, 650: the one with the saddle on does not feed: it stands.
      if (own.saddled === true) return [entity(key(i), SPECIES[own.species].asset, at, { facing: h.facing, clip: clip === 'eat' ? 'idle' : clip, clipTime: clip === 'eat' ? seconds : since, ...(traits === undefined ? {} : { traits }), ...size }), entity(`${key(i)}:saddle`, 'prop.saddle', at, { facing: h.facing, clip: clip === 'walk' || clip === 'run' ? 'walk' : 'idle', clipTime: seconds, variant: Math.max(0, SADDLE_OF.indexOf(own.species)), ...size })]
      return [entity(key(i), SPECIES[own.species].asset, at, { facing: h.facing, clip, clipTime: h.does === 'feeds' ? seconds : since, ...(traits === undefined ? {} : { traits }), ...size })]
    }),
  ]
}
/** What each of his wears, by its key. */
export const fieldCoats = (level: BreachLevel): Readonly<Record<string, string>> => Object.fromEntries((level.road?.field?.his ?? []).flatMap((h, i) => (h.coat === undefined ? [] : [[key(i), h.coat]])))

/** What the wind does with the things; the gate as it gives, and as it falls to; and of his own its breath as it looks at him, one low call, its feet beside his. */
export function fieldMoments(level: BreachLevel, b: BreachState, seconds: number): OpeningMoment[] {
  const F = level.road?.field, you = b.player.at
  if (F === undefined || b.player.underground !== null) return []
  const night = fieldNight(level, b), out: OpeningMoment[] = [], lately = (at: number | undefined): boolean => at !== undefined && b.tick - at < WARNING.momentWindow * TICK_HZ
  F.things.forEach((t, i) => {
    const s = FIELD_MAKES[t.kind].sound, d = distance(t.at, you), at = v3(t.at.x, groundAt(level, t.at) + Math.min(3, FIELD_MAKES[t.kind].high * 0.7), t.at.z), g = night.gates[i]
    if (g !== undefined && d < 40) {
      if (lately(g.gave)) out.push({ key: `field:${i}:gives:${g.gave}`, cue: { sound: 'field.gives', at, volume: 0.8 } })
      if (lately(g.fell)) out.push({ key: `field:${i}:falls:${g.fell}`, cue: { sound: 'field.falls', at, volume: 0.9 } })
    }
    if (s === undefined || d > s.metres || (g !== undefined && g.fell === undefined)) return
    // No two of them in step.
    const own = seconds + i * 0.83, k = Math.floor(own / s.every)
    if (own - k * s.every < Math.min(WARNING.momentWindow, s.every)) out.push({ key: `field:${i}:${k}`, cue: { sound: s.name, at, volume: s.loud } })
  })
  F.his.forEach((own, i) => {
    const h = night.his[i]!, t = (b.tick - h.since) / TICK_HZ
    // An iron stirrup that knocks, as it breathes: heard before anything of it is seen.
    if (own.saddled === true && h.does !== 'gone' && distance(h.at, you) < HIS_OUT.irons.metres) { const k = Math.floor(seconds / HIS_OUT.irons.every); if (seconds - k * HIS_OUT.irons.every < WARNING.momentWindow) out.push({ key: `${key(i)}:iron:${k}`, cue: { sound: 'field.irons', at: v3(h.at.x, groundAt(level, h.at) + 1.4, h.at.z), volume: 0.8 } }) }
    if (h.does === 'gone' || h.met === undefined || distance(h.at, you) > 40) return
    const cents = own.genes === undefined ? 0 : centsOf(lookOf(own.species, own.genes)), at = v3(h.at.x, groundAt(level, h.at) + 1.4, h.at.z)
    const say = (name: string, sound: SoundCue['sound'], volume: number): void => void out.push({ key: `${key(i)}:${name}`, cue: { sound, at, volume, by: own.species, ...(cents === 0 ? {} : { cents }) } })
    if (lately(h.met)) say('has', 'animal.snort', 0.8)
    if (b.tick - h.met >= HIS_OUT.says * TICK_HZ && b.tick - h.met < (HIS_OUT.says + WARNING.momentWindow) * TICK_HZ) say('says', 'animal.call', 0.5)
    if (h.does === 'looks' || h.does === 'stands') { const k = Math.floor(t / HIS_OUT.breathes); if (k > 0 && t - k * HIS_OUT.breathes < WARNING.momentWindow) say(`breath:${h.since}:${k}`, 'animal.breath', 0.7) }
  })
  return out
}
