/** R389: what is seen and heard at the pen of an animal he is fond of (breach/atHome.ts): its round trodden inside the fence of one that is not at home, one that comes over its ground to him, and their voices. */
import type { BreachState } from '../../contract/breach.ts'
import type { HomeNight, LovedPen } from '../../contract/journey.ts'
import type { BreachLevel } from '../../contract/level.ts'
import type { EntityView, OpeningMoment, SoundCue } from '../../contract/view.ts'
import { notAtHome, tracksOf, voiceOf, whereIs } from '../breach/atHome.ts'
import { eatsYet } from '../breach/eats.ts'
import { AT_HOME as H } from '../data/atHome.ts'
import { TREATS } from '../data/unasked.ts'
import { bornScale, centsOf, lookOf } from '../data/genes.ts'
import { TICK_HZ } from '../data/scale.ts'
import { SPECIES } from '../data/species.ts'
import { distance, type Vec2 } from '../geom/vec2.ts'
import { groundAt } from '../ground/world.ts'
import { entity, v3 } from './parkPlan.ts'
import { printEntity } from './tideView.ts'

const key = (l: Pick<LovedPen, 'pen'>): string => `home:${l.pen}`
/** One that comes in from outside, as it is now; null: none does. */
function guest(b: BreachState, l: LovedPen): (HomeNight & { readonly at: Vec2 }) | null {
  const n = b.homes?.find((x) => x.pen === l.pen)
  return n?.at === undefined || n.home === undefined || n.does === 'quiet' || n.does === 'gone' ? null : { ...n, at: n.at }
}

export function homeEntities(level: BreachLevel, b: BreachState): EntityView[] {
  const you = b.player.at
  return level.loved!.flatMap((l): EntityView[] => {
    const own = level.animals.find((a) => a.pen === l.pen)
    if (own === undefined) return []
    const out: EntityView[] = []
    if (notAtHome(level, b, l)) tracksOf(level, l).forEach((t, i) => { if (distance(t.at, you) <= H.round.seen) out.push(printEntity(level, `${key(l)}:print:${i}`, t)) })
    const n = guest(b, l)
    if (n !== null && whereIs(level, b, l).is === 'out' && distance(n.at, you) <= H.seen) {
      const { at } = n, traits = l.genes === undefined ? undefined : lookOf(l.species, l.genes)
      const clip = n.does === 'stands' ? ('idle' as const) : n.does === 'runs' ? ('run' as const) : ('walk' as const)
      out.push(entity(key(l), SPECIES[l.species].asset, v3(at.x, groundAt(level, at), at.z), { facing: n.facing ?? 0, clip, clipTime: (b.tick - n.since) / TICK_HZ, ...(traits === undefined ? {} : { traits, scale: bornScale(traits) }) }))
    }
    return out
  })
}
/** What it wears. */
export const homeCoats = (level: BreachLevel, b: BreachState): Readonly<Record<string, string>> => Object.fromEntries((level.loved ?? []).flatMap((l) => (l.coat === undefined || guest(b, l) === null ? [] : [[key(l), l.coat]])))

/** Its answer out of the dark, once; its breath by him, and its voice, low, once it has stood there a while. */
export function homeMoments(level: BreachLevel, b: BreachState): OpeningMoment[] {
  if (level.loved === undefined || b.homes === undefined) return []
  return b.homes.flatMap((n): OpeningMoment[] => {
    const l = level.loved!.find((x) => x.pen === n.pen), out: OpeningMoment[] = []
    const from = l === undefined || (n.called === undefined && n.does !== 'stands') ? null : voiceOf(level, b, n)
    if (l === undefined || from === null) return []
    const cents = l.genes === undefined ? 0 : centsOf(lookOf(l.species, l.genes)), at = v3(from.x, groundAt(level, from) + 1.4, from.z)
    const say = (name: string, sound: SoundCue['sound'], volume: number): void => void out.push({ key: `${key(l)}:${name}`, cue: { sound, at, volume, by: l.species, ...(cents === 0 ? {} : { cents }) } })
    if (n.called !== undefined && b.tick - n.called < 0.5 * TICK_HZ) say(`calls:${n.called}`, 'animal.call', 1)
    // R389: a treat held out to it, and eaten off his palm: it breathes on it first.
    if (n.does === 'stands' && (b.hands?.offers ?? 0) === Math.round(TREATS.leans * TICK_HZ)) say(`leans:${b.tick}`, 'animal.sniff', 0.9)
    // Its chewing is heard as any animal's that feeds (game/sound/feeding.ts).
    if (eatsYet(n.fed, b.tick)) return out
    if (n.does === 'stands') {
      const t = (b.tick - n.since) / TICK_HZ, k = Math.floor(t / H.breathes)
      if (t - k * H.breathes < 0.5) say(`breath:${n.since}:${k}`, k % 2 === 0 ? 'animal.snort' : 'animal.breath', 0.7)
      if (n.came !== undefined && b.tick - n.came >= H.says * TICK_HZ && b.tick - n.came < (H.says + 0.5) * TICK_HZ) say(`says:${n.came}`, 'animal.call', 0.5)
    }
    return out
  })
}
