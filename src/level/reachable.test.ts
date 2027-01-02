/**
 * Round nineteen (stranger U, notes/play/first-half-u: "Holding E at a relay across a fence, with nothing happening,
 * inside a paddock with no gate", 124 s; "a bullet icon pointed at crates I could never reach"). On the nights of
 * parks the scripted players build (the follower and the careful first-timer, ten seeds each), a person walking
 * from where the night begins (a circle of PLAYER.radius, on a half-metre grid over the colliders) reaches every
 * job's lever, every rack and the way out, and never a held pen: a paddock drawn shut is shut. Before, every held
 * pen's fence had a 6 m gap behind its closed gate, and on all 20 nights a walker could step into a held pen
 * (8 to 80 of its cells) and meet nothing drawn that showed the way back out.
 */
import { describe, expect, it } from 'vitest'
import type { Seed } from '../contract/ids.ts'
import type { BreachLevel } from '../contract/level.ts'
import { rackPoint } from '../core/breach/power.ts'
import { PLAYER } from '../core/data/breach.ts'
import { nightOf } from '../core/frontback/night.ts'
import { playGame } from '../core/frontback/play.ts'
import type { PlayerName } from '../core/frontback/players.ts'
import { collidersIn } from '../core/geom/colliders.ts'
import { signedDistance } from '../core/geom/shapes.ts'
import type { Vec2 } from '../core/geom/vec2.ts'
import { cellOfWorld } from '../core/ids.ts'
import { atTheDoor } from '../core/testing/cut.ts'
import { blockerKindOf, levelColliders } from './geometry.ts'
import { relayBoxGap } from './pads.ts'

/** The walking grid's step, metres. */
const STEP = 0.5

/** The points a person can walk to from `from`: a flood over the grid points a circle of PLAYER.radius stands on clear. */
function walkable(level: BreachLevel, from: Vec2): Vec2[] {
  const set = levelColliders(level)
  const { min, max } = level.geometry.bounds
  const cols = Math.ceil((max.x - min.x) / STEP)
  const rows = Math.ceil((max.z - min.z) / STEP)
  const at = (k: number): Vec2 => ({ x: min.x + ((k % cols) + 0.5) * STEP, z: min.z + (Math.floor(k / cols) + 0.5) * STEP })
  const r = PLAYER.radius
  const free = (k: number): boolean => {
    const p = at(k)
    return collidersIn(set, { min: { x: p.x - r, z: p.z - r }, max: { x: p.x + r, z: p.z + r } }, (c) => c.blocksMove).every((c) => signedDistance(c.shape, p).distance >= r)
  }
  const seen = new Uint8Array(cols * rows)
  const start = Math.floor((from.z - min.z) / STEP) * cols + Math.floor((from.x - min.x) / STEP)
  const queue = [start]
  seen[start] = 1
  const out: Vec2[] = []
  while (queue.length > 0) {
    const k = queue.pop()!
    out.push(at(k))
    const i = k % cols
    for (const n of [i + 1 < cols ? k + 1 : -1, i > 0 ? k - 1 : -1, k + cols < cols * rows ? k + cols : -1, k - cols]) {
      if (n < 0 || seen[n]) continue
      seen[n] = 1
      if (free(n)) queue.push(n)
    }
  }
  return out
}

const PARKS: readonly { player: PlayerName; seed: number }[] = (['follower', 'careful'] as const).flatMap((player) => Array.from({ length: 10 }, (_, i) => ({ player, seed: i + 1 })))

describe('round nineteen (stranger U): a night is walkable from its door', () => {
  it.each(PARKS)('$player seed $seed: every job, rack and the way out, and no held pen', ({ player, seed }) => {
    const act = atTheDoor(nightOf(playGame(seed, player).park, seed as Seed).act)
    const level = act.level
    const pts = walkable(level, act.breach.player.at)
    for (const r of level.relays) expect(pts.some((p) => relayBoxGap(r, p) <= PLAYER.relayReachMetres), `job ${r.id}`).toBe(true)
    for (const s of level.stations.filter((x) => x.rounds > 0)) {
      const locker = rackPoint(level, s.cell)
      expect(pts.some((p) => Math.hypot(p.x - locker.x, p.z - locker.z) <= PLAYER.useRangeMetres || cellOfWorld(p, level.cellWorldMetres) === s.cell), `rack at ${s.cell}`).toBe(true)
    }
    const out = level.geometry.safeZones.find((z) => z.kind === 'strongpoint')!.bounds
    expect(pts.some((p) => p.x >= out.min.x && p.x <= out.max.x && p.z >= out.min.z && p.z <= out.max.z), 'the way out').toBe(true)
    const inHeld = pts.filter((p) => {
      const c = cellOfWorld(p, level.cellWorldMetres)
      return c !== null && (level.grid[c] === 'heldPen' || level.grid[c] === 'gate')
    })
    expect(inHeld.length, 'points inside a held pen').toBe(0)
    // Look's ask (blockerKindOf): every collider that stops a walk has a kind.
    expect(level.geometry.colliders.filter((c) => c.blocksMove && blockerKindOf(c) === null).map((c) => c.id)).toEqual([])
  }, 300_000)
})
