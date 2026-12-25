/** R371, 158: what is heard and seen of an area's largest hunter as it is felt (breach/felt.ts): its tread, its breath, and the trees it goes by. */
import type { BreachState } from '../../contract/breach.ts'
import type { BreachLevel } from '../../contract/level.ts'
import type { EntityView, OpeningMoment, SoundCue } from '../../contract/view.ts'
import { feltFor, shaken, towardIt } from '../breach/felt.ts'
import { FELT } from '../data/felt.ts'
import { TICK_HZ } from '../data/scale.ts'
import * as exact from '../geom/exactMath.ts'
import { groundAt } from '../ground/world.ts'
import { v3 } from './parkPlan.ts'

export function feltMoments(level: BreachLevel, b: BreachState): OpeningMoment[] {
  const out: OpeningMoment[] = [], treads = feltFor(b, 'treads'), hush = feltFor(b, 'hush')
  const once = (since: number, when: number, key: string, sound: SoundCue['sound'], metres: number, volume: number): void => {
    if (since < when || since >= when + 0.5) return
    const at = towardIt(b, metres)
    out.push({ key: `felt:${key}`, cue: { sound, at: v3(at.x, groundAt(level, at) + 0.2, at.z), volume } })
  }
  if (treads !== null) FELT.treads.at.forEach((when, i) => once(treads, when, `tread:${i}`, 'felt.tread', FELT.treads.from, FELT.treads.loud[i]!))
  if (hush !== null) { once(hush, FELT.hush.breathAt, 'breath', 'felt.breath', FELT.hush.breathFrom, 1); once(hush, FELT.hush.treadAt, 'after', 'felt.tread', FELT.treads.from, 0.8) }
  // It is about to cross his way: heard first, from where it stands.
  const h = b.headline, crosses = b.felt?.way === 'crosses' && h.phase === 'called' && h.hunt?.leg === 'crosses' ? (b.tick - h.hunt.since) / TICK_HZ : null
  if (crosses !== null) FELT.shown.heard.forEach((when, i) => { if (crosses >= when && crosses < when + 0.5) out.push({ key: `felt:crosses:${i}`, cue: { sound: 'felt.tread', at: v3(h.at.x, groundAt(level, h.at) + 0.2, h.at.z), volume: FELT.shown.loud[i]! } }) })
  for (const s of shaken(level, b)) out.push({ key: `felt:tree:${s.id}`, cue: { sound: 'stir.bough', at: v3(s.at.x, groundAt(level, s.at) + 5, s.at.z), volume: 1.2 } })
  return out
}

/** A tree it goes by, shaken: over the one that stands there, a little larger. `planted`: that one, as the land draws it. */
export function shakenTrees(level: BreachLevel, b: BreachState, planted: (id: string) => EntityView | undefined): EntityView[] {
  return shaken(level, b).flatMap((s): EntityView[] => {
    const tree = planted(`land:${s.id}`), t = b.tick / TICK_HZ
    if (tree === undefined) return []
    const swing = FELT.trees.roll * exact.sin(2 * Math.PI * FELT.trees.hertz * t) * (0.7 + 0.3 * exact.sin(9.1 * t))
    return [{ ...tree, key: `felt:tree:${s.id}`, scale: tree.scale * 1.04, roll: swing, tilt: swing * 0.6 }]
  })
}
