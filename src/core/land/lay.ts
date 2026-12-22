/**
 * The land laid on a night (src/contract/land.ts): the switch (`withLand`, the test door's `&world=land` over `&way=map`), what
 * it takes off the flat night, and everybody put down on the new ground.
 */
import type { Actor, BreachState } from '../../contract/breach.ts'
import type { BreachAct } from '../../contract/game.ts'
import type { BreachLevel, LevelPack } from '../../contract/level.ts'
import { distance, type Vec2 } from '../geom/vec2.ts'
import { cellCentreWorld } from '../ids.ts'
import { feedingSpot, indexInPack } from '../breach/animals/spawn.ts'
import { standing } from './walk.ts'
import { groundOf, outOfBox, sampleAt } from './ground.ts'
import { flatKept, landColliders, landOf } from './place/place.ts'

/** Where the job's boxes and signs of the open ground go when the rooms have their work (R228): out of the way of everything. */
const NOWHERE: Vec2 = { x: 719, z: 479 }

/**
 * The night with its land (`&world=land`), or the act as it was where there is none to lay (a night without the map, a park
 * with no pen). Called at the door, before the opening is over, after the rooms.
 */
export function withLand(act: BreachAct): BreachAct {
  const { level } = act
  if (level.way === undefined) return act
  const land = landOf(level, act.park)
  if (land === null) return act
  const m = level.cellWorldMetres
  // Under the prototype's room the night's work is there, and no box or sign in the open is any use.
  const roomed = level.room !== undefined
  const relays = roomed ? level.relays.map((r) => ({ ...r, box: NOWHERE, lamps: [] })) : level.relays
  const way = roomed
    ? { ...level.way, named: level.way.named.filter((n) => n.kind !== 'sensor'), ...(level.way.signs === undefined ? {} : { signs: level.way.signs.filter((s) => s.place !== 'sensor') }) }
    : level.way
  // A pack that eats where the land has dug, or where nothing stands level, eats on the nearest way in its cell.
  const packs: LevelPack[] = level.packs.map((p) => {
    if (level.room?.hatches.some((h) => h.holder?.pack === p.id) === true) return p
    const from = p.at ?? cellCentreWorld(p.cell, m)
    let best: Vec2 | null = null
    for (const w of land.ways) if (w.kind === 'track' || w.kind === 'walk') for (const [x, z] of w.at) {
      const q = { x, z }
      if (distance(q, from) < m * 0.7 && land.pits.every((b) => outOfBox(b.box, 0, x, z) > 2) && (best === null || distance(q, from) < distance(best, from))) best = q
    }
    return best === null ? p : { ...p, at: best }
  })
  const kept = level.geometry.colliders.filter((c) => flatKept(land, c) && !(roomed && (c.id.startsWith('relay:') || c.id.startsWith('way:sign:sensor'))))
  const laid: BreachLevel = { ...level, way, land, relays, packs, geometry: { ...level.geometry, colliders: [...kept, ...landColliders(level, land)] } }
  const place = <S extends Pick<BreachState, 'actors' | 'player' | 'tick'>>(s: S): S => ({
    ...s,
    player: { ...s.player, land: standing(laid, s.player)! },
    actors: s.actors.map((a) => {
      const pack = a.pack === null ? undefined : packs.find((p) => p.id === a.pack)
      return footed(laid, pack === undefined || pack === level.packs.find((p) => p.id === a.pack) ? a : { ...a, at: feedingSpot(laid, pack, indexInPack(laid, a), s.tick) })
    }),
  })
  const b = act.breach
  return { ...act, level: laid, breach: { ...place(b), save: { ...b.save, snapshot: place(b.save.snapshot) } } }
}

/** An animal put down on the land: its feet where the ground is. */
export function footed<A extends Pick<Actor, 'at'>>(level: BreachLevel, a: A): A {
  if (level.land === undefined) return a
  const s = sampleAt(groundOf(level.land), a.at.x, a.at.z)
  return { ...a, foot: s.out < 0 ? s.floor : s.top }
}
