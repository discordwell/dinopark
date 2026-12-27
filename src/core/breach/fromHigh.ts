/**
 * Unit `breach-core`. What he has seen from the head of his own coaster (R438): by the lightning before its largest fall the whole of the area lies under him, whoever walks there and the signs on the huts' roofs. With his next free
 * hand his pen puts that on the paper: claws where they were, and beside each hut what was still in it. It is what he saw then: they go on, and nothing on the paper follows them.
 */
import type { BreachState } from '../../contract/breach.ts'
import type { GameEvent } from '../../contract/game.ts'
import type { BreachLevel } from '../../contract/level.ts'
import type { Sighted } from '../../contract/way.ts'
import { cellCentreWorld } from '../ids.ts'
import { distance } from '../geom/vec2.ts'
import { clear, yourEye } from '../ground/sight.ts'
import { feetOf, groundAt } from '../ground/world.ts'
import { aidAt, rackAt } from './power.ts'
import { seatOf } from './seat.ts'

/** As far as one walks there black on the lit ground, and a hut's roof sign is read; and how high over the ground each is looked for, metres. */
const SEES = { hunters: 190, huts: 240, over: { hunter: 1.4, hut: 3.6 }, apart: 18 } as const

export function seenFromHigh(level: BreachLevel, b: BreachState, events: readonly GameEvent[]): BreachState {
  if (b.mapNight === undefined || seatOf(b) === null || !events.some((e) => e.kind === 'coaster' && e.what === 'sky')) return b
  const eye = yourEye(level, b.player), inView = (at: { readonly x: number; readonly z: number }, y: number, far: number): boolean => distance(at, eye) < far && clear(level, eye, { x: at.x, z: at.z, y }, 'coaster:')
  // Two that stand together are one mark: nearer than that their claws ran into each other on the paper.
  const hunters: Sighted['hunters'][number][] = []
  for (const a of b.actors) if (a.pack !== null && a.mode !== 'dead' && a.kind !== 'compy' && !hunters.some((h) => distance(h.at, a.at) < SEES.apart) && inView(a.at, feetOf(level, a) + SEES.over.hunter, SEES.hunters)) hunters.push({ at: { x: a.at.x, z: a.at.z } })
  const big = b.headline
  if (level.bigOne !== undefined && big.phase === 'called' && inView(big.at, feetOf(level, big) + 3, SEES.hunters)) hunters.push({ at: { x: big.at.x, z: big.at.z }, large: true })
  const huts = level.stations.flatMap((s): Sighted['huts'][number][] => {
    const at = cellCentreWorld(s.cell, level.cellWorldMetres)
    return s.cell === level.strongpoint || !inView(at, groundAt(level, at) + SEES.over.hut, SEES.huts) ? [] : [{ cell: s.cell, rounds: rackAt(level, b, s.cell) > 0, aid: s.aid === true && aidAt(level, b, s.cell) }]
  })
  return hunters.length + huts.length === 0 ? b : { ...b, mapNight: { ...b.mapNight, sighted: { at: b.tick, hunters, huts } } }
}
