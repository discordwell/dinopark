/**
 * Look round twenty-nine, step 4b (08 section 2.6, R182 (4): "The circle always contains the true place and the fan the
 * true facing. Vague, never wrong."): over walks on the three test parks under the map's night, the pencil's ring as drawn
 * on the isometric paper holds where you truly stand, and its fan the way you truly face, map up or down, tight or loose.
 * The marks are the artist's (art/checkpoint, brochure pencil.ts bearingLines). The paper is the builder's own picture camera (isoPictureCamera, as parkPicture draws it) to the final sheet.
 */
import { Vector3 } from 'three'
import { describe, expect, it } from 'vitest'
import { IDLE_INPUT } from '../../contract/breach.ts'
import type { BreachAct } from '../../contract/game.ts'
import type { Seed } from '../../contract/ids.ts'
import { advanceBreach } from '../../core/acts/breach.ts'
import { drawnBearings, withWay } from '../../core/breach/mapNight.ts'
import { MAP_FACE } from '../../core/data/look.ts'
import { SITE } from '../../core/data/scale.ts'
import { nightOf } from '../../core/frontback/night.ts'
import { forward } from '../../core/geom/vec2.ts'
import { nextBreachInput, nextOpeningInput } from '../../core/scripted/breachBot.ts'
import { atTheDoor } from '../../core/testing/cut.ts'
import { referencePark } from '../../core/testing/referenceParks.ts'
import { isoPictureCamera } from '../../gfx/rigs/iso.ts'
import { bearingLines, type Projection } from '../../assets/looks/brochure/pencil.ts'

/**
 * The whole site on the final paper as the held map's picture lies on it (no crop: the crop is a scale and a shift),
 * `zoom` times larger, so the nib (a least size on the paper) is under a metre and the ground's own circle is tested.
 */
function paper(metres: number, zoom: number): Projection {
  const [w, h] = MAP_FACE.sheet
  const camera = isoPictureCamera({ min: { x: 0, z: 0 }, max: { x: SITE.width * metres, z: SITE.height * metres } }, w / h)
  camera.updateMatrixWorld(true)
  return (x, z) => {
    const p = new Vector3(x, 0, z).project(camera)
    return [((p.x + 1) / 2) * w * zoom, ((1 - p.y) / 2) * h * zoom]
  }
}

const inside = (poly: readonly (readonly [number, number])[], [x, y]: readonly [number, number]): boolean => {
  let odd = false
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i]!
    const [xj, yj] = poly[j]!
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) odd = !odd
  }
  return odd
}
const angle = ([ax, ay]: readonly [number, number], [bx, by]: readonly [number, number]): number => Math.atan2(ax * by - ay * bx, ax * bx + ay * by)
const minus = ([ax, ay]: readonly [number, number], [bx, by]: readonly [number, number]): [number, number] => [ax - bx, ay - by]

function outOfTheTunnel(park: 'compact' | 'sprawling' | 'exposed'): BreachAct {
  const found = referencePark(park)
  let act = withWay(atTheDoor(nightOf(found.park, found.seed as Seed).act), 'map')
  for (let i = 0; act.breach.opening !== null; i++) {
    if (i > 3000) throw new Error('the opening did not end')
    const next = advanceBreach(act, nextOpeningInput(act))
    if (!next.ok || next.state.act !== 'breach') throw new Error('left the breach')
    act = next.state
  }
  return act
}

/**
 * The act as the bot decides from it: the way's own map reader (src/core/scripted/mapReader.ts) stands and reads with the
 * map up until the circle is tight, so the walk here (map down fifteen seconds in twenty) takes today's bot, which walks
 * knowing where it is; the rules still run the map's night.
 */
const plain = new WeakMap<BreachAct['level'], BreachAct['level']>()
const knowing = (act: BreachAct): BreachAct => {
  // One level object per level: the bot keeps its fields per level object.
  const level = plain.get(act.level) ?? { ...act.level, way: undefined }
  plain.set(act.level, level)
  return { ...act, level, breach: { ...act.breach, mapNight: undefined } }
}

describe('the pencil is vague and never wrong', () => {
  for (const park of ['compact', 'sprawling', 'exposed'] as const) {
    it(`${park}: on a walk of three minutes, the map up five seconds in every twenty, the ring holds you and the fan your facing`, () => {
      let act = outOfTheTunnel(park)
      const at = paper(act.level.cellWorldMetres, 20)
      let checked = 0
      let loosest = 0
      let tightest = Infinity
      for (let tick = 0; tick < 180 * 30; tick++) {
        const up = tick % 600 >= 450
        const input = { ...(act.breach.ending ? IDLE_INPUT : nextBreachInput(knowing(act), 1)), map: up }
        const next = advanceBreach(act, input)
        if (!next.ok || next.state.act !== 'breach') break
        act = next.state
        if (tick % 15 !== 0 || act.breach.mapNight === undefined) continue
        const { player } = act.breach
        const d = drawnBearings(act.level.seed, act.breach.mapNight.bearings, player.at, player.yaw)
        const lines = bearingLines(at, { x: d.centre.x, z: d.centre.z, yaw: d.yaw, radius: d.radiusMetres, halfAngle: (d.halfAngle * 180) / Math.PI })
        const truth = at(player.at.x, player.at.z)
        expect(inside(lines.ring, truth), `${park} tick ${tick}: the ring misses you`).toBe(true)
        // The way you face on the paper, from the ring's middle: between the fan's two edges as the paper draws them.
        const f = forward(player.yaw)
        const facing = minus(at(d.centre.x + f.x, d.centre.z + f.z), lines.centre)
        const mid = minus(at(d.centre.x + forward(d.yaw).x, d.centre.z + forward(d.yaw).z), lines.centre)
        const edges = [[lines.foot[0]!, lines.fan[0]!], [lines.foot.at(-1)!, lines.fan.at(-1)!]] as const
        const [a, b] = edges.map(([from, to]) => angle(mid, minus(to, from)))
        const t = angle(mid, facing)
        expect(t, `${park} tick ${tick}: the fan misses your facing`).toBeGreaterThanOrEqual(Math.min(a!, b!) - 1e-9)
        expect(t).toBeLessThanOrEqual(Math.max(a!, b!) + 1e-9)
        loosest = Math.max(loosest, d.radiusMetres)
        tightest = Math.min(tightest, d.radiusMetres)
        checked++
      }
      expect(checked).toBeGreaterThan(300)
      // The walk saw the circle both loose and tight, so the test covers both.
      expect(loosest).toBeGreaterThan(2 * tightest)
    }, 120_000)
  }
})
