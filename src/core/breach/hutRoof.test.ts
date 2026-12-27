/**
 * 657 (playtest day-6, 2026-12-27: "the counter of the hut lets me climb into the ceiling: picture full of roof"). On two huts of that island the ground had the ammunition chest a step under the counter behind it: off the
 * chest he walked on to the counter upright, his eye 0.2 m deep in the roof. Here every hut's chest is stood that high.
 */
import { describe, expect, it } from 'vitest'
import { IDLE_INPUT, type FirstPersonInput } from '../../contract/breach.ts'
import type { BreachAct } from '../../contract/game.ts'
import type { SiteCell } from '../../contract/ids.ts'
import { counterId } from '../../level/geometry.ts'
import { hutStep, inHut, turnOfHut } from '../../level/hutTurn.ts'
import { advanceBreach } from '../acts/breach.ts'
import { NIGHT_BODIES } from '../data/level.ts'
import { shapeBounds } from '../geom/shapes.ts'
import type { Vec2 } from '../geom/vec2.ts'
import { eyeHeightOf } from '../ground/sight.ts'
import { feetOf, groundAt } from '../ground/world.ts'
import { oneNight } from '../testing/oneNight.ts'
import { topOf } from './pastThings.ts'

const night = oneNight('compact'), stood = { ...night, breach: { ...night.breach, opening: null, actors: night.breach.actors.map((a) => ({ ...a, mode: 'dead' as const })) } }
const chestOf = (cell: SiteCell) => night.level.geometry.colliders.filter((c) => c.id.startsWith(`seen:station:${cell}:ammo#`))
const huts = night.level.stations.map((s) => s.cell).filter((cell) => chestOf(cell).length > 0)

/** He pushes the way `way` from `at`, `seconds` long: his eye over the hut's floor wherever he is under its roof, the highest his feet came there, and where he ends, in the hut's own frame. */
function pushes(act: BreachAct, cell: SiteCell, at: Vec2, feet: number, way: Vec2, seconds: number) {
  const { level } = act, floor = groundAt(level, inHut(level, cell, 0, 0)), o = inHut(level, cell, 0, 0), [side, out] = [hutStep(turnOfHut(level, cell), 1, 0), hutStep(turnOfHut(level, cell), 0, 1)]
  let now: BreachAct = { ...act, breach: { ...act.breach, player: { ...act.breach.player, at, feet, yaw: Math.atan2(-way.x, -way.z), pitch: 0, inside: null, underground: null } } }, [eye, up, x, z] = [0, 0, 0, 0]
  const input: FirstPersonInput = { ...IDLE_INPUT, moveZ: 1 }
  for (let t = 0; t < seconds * 30; t++) {
    const next = advanceBreach(now, input)
    if (!next.ok || next.state.act !== 'breach') throw new Error('left the breach')
    now = next.state
    const p = now.breach.player, d = { x: p.at.x - o.x, z: p.at.z - o.z }, stands = feetOf(level, p) - floor
    ;[x, z] = [d.x * side.x + d.z * side.z, d.x * out.x + d.z * out.z]
    const [x0, x1, z0, z1] = NIGHT_BODIES.hut
    if (x > x0 && x < x1 && z > z0 && z < z1) [eye, up] = [Math.max(eye, stands + eyeHeightOf(p)), Math.max(up, stands)]
  }
  return { eye, up, z }
}

describe('the counter of a security hut', () => {
  it('off the chest before it he goes over it into the hut with his head low, and never into the roof', () => {
    expect(huts.length).toBeGreaterThan(3)
    for (const cell of huts) {
      const counter = night.level.geometry.colliders.find((c) => c.id === counterId(cell))!, top = topOf(counter) - 0.3, chest = new Set(chestOf(cell).map((c) => c.id))
      const act = { ...stood, level: { ...night.level, geometry: { ...night.level.geometry, colliders: night.level.geometry.colliders.map((c) => (chest.has(c.id) ? { ...c, top, band: { from: top - 1.4, to: top } } : c)) } } }
      const boxes = chestOf(cell).map((c) => shapeBounds(c.shape)), at = { x: (Math.min(...boxes.map((b) => b.min.x)) + Math.max(...boxes.map((b) => b.max.x))) / 2, z: (Math.min(...boxes.map((b) => b.min.z)) + Math.max(...boxes.map((b) => b.max.z))) / 2 }
      const went = pushes(act, cell, at, top, hutStep(turnOfHut(night.level, cell), 0, -1), 4)
      expect(went.eye, `hut ${cell}`).toBeLessThan(NIGHT_BODIES.hutRoof.from)
      expect(went.up, `hut ${cell}: over it`).toBeGreaterThan(1)
      expect(went.z, `hut ${cell}: and in`).toBeLessThan(1.2)
    }
  }, 120_000)
  it('from the floor it holds him, as it always has', () => {
    for (const cell of huts) {
      const went = [0.4, 0.8, 1.2, 2, 2.3].map((x) => inHut(night.level, cell, x, 0)).map((from) => pushes(stood, cell, from, groundAt(night.level, from), hutStep(turnOfHut(night.level, cell), 0, 1), 2))
      expect(Math.max(...went.map((w) => w.up)), `hut ${cell}`).toBeLessThan(0.45)
      expect(Math.max(...went.map((w) => w.z)), `hut ${cell}`).toBeLessThan(1.58)
      // He did walk up to what stands behind it.
      expect(Math.max(...went.map((w) => w.z)), `hut ${cell}`).toBeGreaterThan(0.6)
    }
  }, 120_000)
})
