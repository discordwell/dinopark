/**
 * The coordinating session, 2026-12-27: "the hand holds what it carries." In the cabin of the high land's own line his hand turned in the air over the crank's axle while the crank went round beside it, and pulled a hand's
 * breadth off the brake (found by tools/play/reaches.ts). Where the view sends his hand is where the handle is drawn.
 */
import { type Mesh, Triangle, Vector3 } from 'three'
import { expect, it } from 'vitest'
import { getAsset } from '../../assets/registry.ts'
import { assetSpec } from '../../contract/asset-names.ts'
import type { BreachAct } from '../../contract/game.ts'
import type { Tick } from '../../contract/ids.ts'
import type { ChairNight } from '../../contract/ownPark.ts'
import type { Vec3 } from '../../contract/view.ts'
import { newArea } from '../../core/areas/site.ts'
import { playIsle } from '../../core/areas/play.ts'
import { areaOf } from '../../core/areas/state.ts'
import { landingZoo } from '../../core/areas/zoo.ts'
import { cabinNow } from '../../core/breach/cableways.ts'
import { handAt, isLift, type LiftLine } from '../../core/breach/chair.ts'
import { TICK_HZ } from '../../core/data/scale.ts'
import { startJourney } from '../../core/journey/areas.ts'
import { layLeg } from '../../core/journey/legs.ts'
import { breachView } from '../../core/view/firstPersonView.ts'

const played = playIsle(4, landingZoo(4), 'sensible', 16, { desk: 'good' }).isle, isle = areaOf(played, 'high') === undefined ? { ...played, areas: [...played.areas, newArea(4, 'high', 0)] } : played, j = startJourney(isle), first = j.areas[0]!
const laid = layLeg(isle, { ...j, areas: [first, 'high'], seen: [first, 'high'], done: [first], leg: { kind: 'area', area: 'high' } })
const night: BreachAct = { ...laid, breach: { ...laid.breach, tick: (120 * TICK_HZ) as Tick, armed: true, opening: null, phase: 'crossing', headline: { ...laid.breach.headline, phase: 'away' }, actors: laid.breach.actors.map((a) => ({ ...a, mode: 'dead' as const })) } }
const line = night.level.own!.lines!.findIndex(isLift), c = night.level.own!.lines![line] as LiftLine

/** In its cabin, `more` of it so, E held, his eyes on the crank or the brake. */
function works(part: 'crank' | 'brake', more: Partial<ChairNight>): BreachAct {
  const b = night.breach, was = b.cables![line]!, n = { ...was, ...(part === 'crank' ? { run: c.lift.dips } : {}), chair: { ...was.chair!, ...more } }, p = cabinNow(c, n, 0), on = handAt(p, part)
  return { ...night, breach: { ...b, useHeld: true, cables: b.cables!.map((m, i) => (i === line ? n : m)), player: { ...b.player, at: { x: p.x, z: p.z }, yaw: Math.atan2(-(on.x - p.x), -(on.z - p.z)), pitch: -0.45, feet: p.y, inside: null, underground: null, up: { on: 'cabin', line, cabin: 0, at: { x: p.x, z: p.z, y: p.y }, facing: p.facing } as NonNullable<BreachAct['breach']['player']['up']> } } }
}
/** How far a place of the world is from what is drawn of a piece of it, metres. */
function offDrawn(act: BreachAct, key: string, { x, y, z }: Vec3): number {
  const e = breachView(act, []).entities.find((q) => q.key === `own:${key}:${line}`)!, made = getAsset(e.asset, assetSpec(e.asset).size, e.variant ?? 0, 'breach'), p = new Vector3(x, y, z), t = new Triangle(), q = new Vector3()
  made.setPose('hold', e.clipTime)
  made.root.position.set(e.at.x, e.at.y, e.at.z)
  made.root.rotation.set(0, e.facing, 0)
  made.root.updateMatrixWorld(true)
  let least = Infinity
  made.root.traverse((o) => {
    const at = (o as Mesh).isMesh ? (o as Mesh).geometry.getAttribute('position') : undefined
    for (let i = 0; at !== undefined && i + 2 < at.count; i += 3) { t.setFromAttributeAndIndices(at, i, i + 1, i + 2); for (const k of [t.a, t.b, t.c]) k.applyMatrix4(o.matrixWorld); least = Math.min(least, t.closestPointToPoint(p, q).distanceTo(p)) }
  })
  made.dispose()
  return least
}

it('his hand goes round with the crank, on its handle', () => {
  const places: Vec3[] = []
  for (const wound of [0, 0.07, 0.21, 0.4, 0.66, 0.9]) {
    const act = works('crank', { does: 'hangs', wound, since: (night.breach.tick - 6 * TICK_HZ) as Tick }), r = breachView(act, []).hands!.reach!
    expect(r.grip).toBe('crank')
    // In the middle of the grip: no farther from its skin than half as thick as that is.
    expect(offDrawn(act, 'crank', r.at), `wound ${wound}`).toBeLessThan(0.042)
    places.push(r.at)
  }
  expect(Math.max(...places.map((p) => Math.hypot(p.x - places[0]!.x, p.y - places[0]!.y, p.z - places[0]!.z)))).toBeGreaterThan(0.3)
})
it('it has hold of the brake as he pulls it', () => {
  for (const pull of [0.2, 0.5, 0.85]) {
    const act = works('brake', { does: 'stands', pull }), r = breachView(act, []).hands!.reach!
    expect(r.grip).toBe('lever')
    expect(offDrawn(act, 'brakeLever', r.at), `pulled ${pull}`).toBeLessThan(0.04)
  }
})
