/**
 * 2026-12-27 (save-check "night morning", seed 5, found by the scripted sneaker, who was not out after an hour): in the corner of a cut the big one's body came no nearer to him than 2.7 metres, it hits within 2.5, and it saw him:
 * so it stood there and roared every five seconds, and neither had him nor went. Each large kind, before a place a person gets into and it does not: some ten seconds on it has struck, warned as always, or has gone.
 */
import { describe, expect, it } from 'vitest'
import { IDLE_INPUT, type BreachEvent } from '../../contract/breach.ts'
import type { BreachAct, GameEvent } from '../../contract/game.ts'
import type { SpeciesId } from '../../contract/park.ts'
import type { Tick } from '../../contract/ids.ts'
import { advanceBreach } from '../acts/breach.ts'
import { MEANS_IT, REACH } from '../data/animals.ts'
import { TICK_HZ } from '../data/scale.ts'
import { SPECIES } from '../data/species.ts'
import { distance, type Vec2 } from '../geom/vec2.ts'
import { clear } from '../ground/sight.ts'
import { fitsAt, groundAt, worldOf } from '../ground/world.ts'
import { HEIGHTS } from '../data/ground.ts'
import { oneNight } from '../testing/oneNight.ts'
import { bigStands } from './animals/bigWay.ts'

const night = oneNight('compact'), { level, breach: b } = night, world = worldOf(level), { min, max } = level.geometry.bounds
/** Places in a corner of something, below or by a wall, where a person stands and the nearest it can stand at is so far off, in plain sight. */
const corners = ((): readonly { readonly his: Vec2; readonly its: Vec2 }[] => {
  const out: { his: Vec2; its: Vec2 }[] = []
  for (let i = 0; i < 60_000 && out.length < 6; i++) {
    const his = { x: min.x + 15 + ((i * 7.31) % (max.x - min.x - 30)), z: min.z + 15 + ((i * 3.77) % (max.z - min.z - 30)) }, y = groundAt(level, his)
    if (!fitsAt(world, his, y, 0.35, HEIGHTS.you.stand) || out.some((c) => distance(c.his, his) < 25)) continue
    const its = bigStands(level, his), off = its === null ? 0 : distance(its, his)
    if (its === null || off < REACH.largeMetres + 0.15 || off > 3.4 || Math.abs(its.y - y) > 0.3) continue
    if (clear(level, { ...his, y: y + 1.6 }, { ...its, y: its.y + 2 })) out.push({ his, its })
  }
  return out
})()
const LARGE = (Object.keys(SPECIES) as SpeciesId[]).filter((s) => SPECIES[s].breach.role.kind !== 'fodder' && s !== ('compy' as string))

interface Went { readonly over: number | null; readonly hurt: number; readonly told: number | null }
function before({ his, its }: { readonly his: Vec2; readonly its: Vec2 }, species: SpeciesId): Went {
  const facing = Math.atan2(-(his.x - its.x), -(his.z - its.z)), tick = (120 * TICK_HZ) as Tick
  let act: BreachAct = { ...night, level: { ...level, bigOne: { ...level.bigOne!, species } }, breach: { ...b, tick, withYou: [], opening: null, doorSince: null, armed: true, phase: 'crossing', actors: b.actors.map((a) => ({ ...a, mode: 'dead' as const })), player: { ...b.player, at: his, feet: groundAt(level, his), yaw: facing + Math.PI, underground: null, inside: null },
    headline: { ...b.headline, phase: 'striking', at: its, feet: groundAt(level, its), facing, unseenFor: 0, hits: 0, hunt: { ...b.headline.hunt!, leg: 'comes' } } } }
  let over: number | null = null, hurt = 0, told: number | null = null
  for (let t = 0; t < 14 * TICK_HZ && over === null; t++) {
    const r = advanceBreach(act, IDLE_INPUT)
    if (!r.ok || r.state.act !== 'breach') throw new Error('the night ended')
    act = r.state
    for (const e of r.events as readonly GameEvent[]) if (e.kind === 'hurt') hurt++
    if ((r.events as readonly BreachEvent[]).some((e) => e.kind === 'tell' && e.by === 'headline')) told = t / TICK_HZ
    // Or it has left him for another way round to him.
    if (act.breach.headline.phase !== 'striking' || distance(act.breach.headline.at, act.breach.player.at) > 10) over = t / TICK_HZ
  }
  return { over, hurt, told }
}

describe('a large one before a place it cannot come into', () => {
  it('there are such places, and large ones of every sort', () => {
    expect(corners.length).toBeGreaterThanOrEqual(3)
    expect(LARGE.length).toBeGreaterThanOrEqual(4)
  })
  it.each(LARGE)('a %s has struck or gone within some ten seconds, and strikes nobody it has not warned', (species) => {
    for (const c of corners.slice(0, 3)) {
      const w = before(c, species), said = `${species} at ${c.its.x.toFixed(1)},${c.its.z.toFixed(1)}, he ${distance(c.its, c.his).toFixed(1)} m off: ${JSON.stringify(w)}`
      expect(w.over, said).not.toBeNull()
      expect(w.over!, said).toBeLessThan(11)
      if (w.hurt > 0) expect(w.over! - w.told!, said).toBeGreaterThan(Math.min(MEANS_IT.warns, 1) - 0.1)
    }
  }, 60_000)
})
