/**
 * R389, the stables' own (data/unasked.ts TREATS): the bag of treats on the counter of the stables' store, and his open palm to whoever of his has come to its fence to him (atHome.ts). It leans to it and takes it, and is
 * busy eating where it stands for a while: that is all it does.
 */
import type { BreachState } from '../../contract/breach.ts'
import type { GameEvent } from '../../contract/game.ts'
import type { PenId } from '../../contract/ids.ts'
import type { BreachLevel } from '../../contract/level.ts'
import type { Vec3 } from '../../contract/view.ts'
import { assetSpec } from '../../contract/asset-names.ts'
import { placed } from '../../level/built.ts'
import { TREATS as T } from '../data/unasked.ts'
import { SPECIES } from '../data/species.ts'
import { TICK_HZ } from '../data/scale.ts'
import { add, distance, forward, scale } from '../geom/vec2.ts'
import { groundAt } from '../ground/world.ts'
import { eatsYet } from './eats.ts'
import { usableOf } from './usable.ts'
import { underGround } from './aloft.ts'

/** The stables with the bag on their store's counter; any other area as it is. */
export function withTreats(level: BreachLevel): BreachLevel {
  const store = level.houses?.houses.find((h) => h.plan === 'treats')
  if (store === undefined || level.loose === undefined) return level
  const at = placed(store, T.lies)
  return { ...level, loose: [...level.loose, { id: T.lies.id, at, on: groundAt(level, at) + T.lies.high, facing: 0.6, what: 'treats', rounds: 0 }] }
}

/** How high a grazer has its mouth as it leans to a hand, of its own height; none that eats meat takes a treat. */
const MOUTH: Readonly<Partial<Record<string, number>>> = { triceratops: 0.36, stegosaurus: 0.27, diplodocus: 0.2, gallimimus: 0.42 }

/** Whoever of his stands at its fence before him and is not eating yet, and where its mouth is; null: nobody, or he has no treat. */
export function mouthBy(level: BreachLevel, b: Pick<BreachState, 'homes' | 'hands' | 'actors' | 'player' | 'tick'>): { readonly pen: PenId; readonly at: Vec3 } | null {
  if ((b.hands?.treats ?? 0) <= 0 || b.homes === undefined || underGround(level, b.player)) return null
  for (const n of b.homes) {
    if (n.does !== 'stands' || n.home !== undefined || eatsYet(n.fed, b.tick)) continue
    const a = b.actors.find((x) => x.pen === n.pen && x.pack === null && x.mode !== 'dead'), high = a === undefined ? undefined : MOUTH[a.kind]
    if (a === undefined || high === undefined) continue
    const [, tall, long] = assetSpec(SPECIES[a.kind as keyof typeof SPECIES].asset).size, head = add(a.at, scale(forward(a.facing), long * 0.46))
    if (distance(head, b.player.at) <= T.reach) return { pen: n.pen, at: { x: head.x, y: Math.max(groundAt(level, a.at) + tall * high, groundAt(level, b.player.at) + 0.9), z: head.z } }
  }
  return null
}

/** One tick of his palm held out: `use` held or not. */
export function stepPalm(level: BreachLevel, b: BreachState, use: boolean, events: GameEvent[]): BreachState {
  if (b.hands?.treats === undefined) return b
  const u = use ? usableOf(level, b) : null
  if (u?.kind !== 'palm') {
    if (b.hands.offers === undefined) return b
    const { offers: _o, ...hands } = b.hands
    return { ...b, hands }
  }
  const offers = (b.hands.offers ?? 0) + 1
  if (offers < T.takes * TICK_HZ) return { ...b, hands: { ...b.hands, offers } }
  const { offers: _o, ...hands } = b.hands, a = b.actors.find((x) => x.pen === u.pen && x.pack === null)!
  events.push({ kind: 'fed', species: a.kind as keyof typeof SPECIES, at: { x: u.at.x, z: u.at.z } })
  return { ...b, hands: { ...hands, treats: b.hands.treats - 1 }, homes: b.homes!.map((n) => (n.pen === u.pen ? { ...n, fed: b.tick } : n)) }
}
