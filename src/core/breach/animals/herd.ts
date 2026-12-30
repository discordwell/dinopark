/**
 * What grazes on a range of his stands on it by night too: some of the herd, no more than are there by day, near one another. They hunt nobody. Whoever comes near them, he or one that hunts, or a
 * shot, sends them off over their own ground, and once it is quiet they graze again. (Till 2026-12-28 a range by night had its hunters and nobody they had lived with, and a range of herds alone nobody at all.)
 *
 * They go by straight lines over open ground and look for no way round anything: where none leads off, they stand. Undo: `withHerds` as given.
 */
import type { Actor, AnimalTickInput } from '../../../contract/breach.ts'
import type { BreachLevel, LevelHerd } from '../../../contract/level.ts'
import type { ParkState } from '../../../contract/park.ts'
import { levelNav } from '../../../level/geometry.ts'
import { HERD } from '../../data/animals.ts'
import { TICK_HZ, TICK_SECONDS } from '../../data/scale.ts'
import { SPECIES } from '../../data/species.ts'
import * as exact from '../../geom/exactMath.ts'
import { add, distance, dot, forward, scale, sub, type Vec2 } from '../../geom/vec2.ts'
import { cellCentreWorld, cellOfWorld } from '../../ids.ts'
import { hash } from '../../land/ground.ts'
import { createRng } from '../../rng.ts'
import { roomFor } from '../lyingRoom.ts'
import { huntsBySight } from '../sight.ts'
import { clearLine } from '../way.ts'
import { underGround } from '../aloft.ts'

const yawTo = (a: Vec2, b: Vec2): number => exact.atan2(-(b.x - a.x), -(b.z - a.z))

/** The level with some of each of his herds on its range, where there is room for them. */
export function withHerds(level: BreachLevel, park: Pick<ParkState, 'terrain' | 'herds' | 'grounds'>): BreachLevel {
  const rng = createRng(level.seed).fork('herds'), m = level.cellWorldMetres
  const herds = (park.herds ?? []).flatMap(({ ground, species, head }): LevelHerd[] => {
    const cells = park.grounds?.find((g) => g.id === ground)?.cells ?? [], at: Vec2[] = [], own = rng.fork(`${ground}`)
    const place = (by: Vec2 | undefined): Vec2 | undefined => {
      for (let i = 0; i < HERD.tries; i++) {
        const mid = cellCentreWorld(cells[own.int(cells.length)]!, m), p = { x: mid.x + (own.next() - 0.5) * m * 0.86, z: mid.z + (own.next() - 0.5) * m * 0.86 }
        if ((by === undefined || distance(p, by) <= HERD.round) && at.every((q) => distance(p, q) >= HERD.apart) && roomFor(level, park, species, p)) return p
      }
      return undefined
    }
    if (cells.length > 0) for (let i = 0; i < Math.min(HERD.most, head); i++) { const p = place(at[0]); if (p !== undefined) at.push(p) }
    return at.length === 0 ? [] : [{ ground, species, at, cells }]
  })
  return herds.length === 0 ? level : { ...level, herds }
}

const HUNTER_NEAR = (a: Actor) => (x: Actor): boolean => x.mode !== 'dead' && huntsBySight(x.kind) && distance(x.at, a.at) < HERD.from.hunter
/** From what it runs, the nearest first: he, one that hunts, a shot. */
function runsFrom(a: Actor, level: BreachLevel, { player, actors, noises, out }: AnimalTickInput): Vec2 | undefined {
  const you = !underGround(level, player) && player.inside === null && distance(player.at, a.at) < (player.stance === 'crouch' ? HERD.from.low : HERD.from.you) ? [player.at] : []
  const near = [...you, ...actors.filter((x) => out?.has(x.id) !== true).filter(HUNTER_NEAR(a)).map((x) => x.at), ...noises.flatMap((n) => (n.kind === 'shot' && distance(n.at, a.at) < HERD.from.shot ? [n.at] : []))]
  return near.sort((p, q) => distance(p, a.at) - distance(q, a.at))[0]
}

/** Which of their places is whose, the `leg`th time round. */
export const grazesAt = ({ at }: Pick<LevelHerd, 'at'>, id: number, leg: number): Vec2 => at[(id + leg) % at.length]!

/** One tick of one of a herd. */
export function herdStep(level: BreachLevel, given: Actor, input: AnimalTickInput): Actor {
  const { penned: _p, ...a } = given, herd = level.herds![a.herd!]!, m = level.cellWorldMetres, nav = levelNav(level)
  const goes = (dir: Vec2, metres: number): boolean => { const to = add(a.at, scale(dir, metres)), cell = cellOfWorld(to, m); return cell !== null && herd.cells.includes(cell) && clearLine(nav, a.at, to) }
  const from = runsFrom(a, level, input)
  if (from !== undefined || a.mode === 'flee') {
    const timer = from === undefined ? a.timer - TICK_SECONDS : HERD.runs
    if (timer <= 0) return { ...a, mode: 'wander', timer: 0, penned: 'listens' }
    const ahead = forward(a.facing), off = from === undefined || distance(a.at, from) < 1e-6 ? ahead : scale(sub(a.at, from), 1 / distance(a.at, from))
    // On as it goes while that leads off, so that it does not turn about at every step.
    const turned = (degrees: number): Vec2 => { const r = (degrees * Math.PI) / 180, c = exact.cos(r), s = exact.sin(r); return { x: off.x * c - off.z * s, z: off.x * s + off.z * c } }
    const dir = [...(a.mode === 'flee' && dot(ahead, off) > HERD.keeps ? [ahead] : []), ...HERD.turns.map(turned)].find((d) => goes(d, HERD.looks))
    if (dir === undefined) return { ...a, mode: 'flee', timer, penned: 'listens', ...(from === undefined ? {} : { facing: yawTo(a.at, from) }) }
    return { ...a, mode: 'flee', timer, at: add(a.at, scale(dir, SPECIES[herd.species].breach.speedWorld * TICK_SECONDS)), facing: yawTo({ x: 0, z: 0 }, dir), penned: 'runs' }
  }
  // Every so often each by its own clock goes over to another place of theirs.
  const nth = (a.id as number) + 1, clock = (input.tick as number) / (HERD.grazes * TICK_HZ) + hash(nth, level.seed % 9973), leg = Math.floor(clock), to = grazesAt(herd, a.id, leg), gap = distance(a.at, to)
  if (gap > 0.3 && clearLine(nav, a.at, to)) return { ...a, at: add(a.at, scale(sub(to, a.at), Math.min(1, (HERD.pace * TICK_SECONDS) / gap))), facing: yawTo(a.at, to), penned: 'walks' }
  return { ...a, penned: hash(nth, leg) < HERD.listens ? 'listens' : 'eats' }
}
