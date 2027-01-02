/**
 * Actors round twenty (R179 (2), 08 section 3.2; art/checkpoint's "One eye through both pickups"): the checkpoint's scene
 * as the screen stages it, tick by tick from the door of each test park under the map's night, through the view
 * (breachView) and the screen's stage (createCheckpoint), as fpScreen draws it.
 */
import { describe, expect, it } from 'vitest'
import { IDLE_INPUT } from '../../contract/breach.ts'
import type { BreachAct } from '../../contract/game.ts'
import type { Seed } from '../../contract/ids.ts'
import type { CameraView } from '../../contract/view.ts'
import { advanceBreach } from '../../core/acts/breach.ts'
import { withOneNight } from '../../core/breach/oneNight.ts'
import { CHECKPOINT_EYE, NIGHT_PRINT, PISTOL_HELD } from '../../core/data/look.ts'
import { CHECKPOINT } from '../../core/data/mapNight.ts'
import { TICK_HZ } from '../../core/data/scale.ts'
import { nightOf } from '../../core/frontback/night.ts'
import { nextOpeningInput } from '../../core/scripted/breachBot.ts'
import { stepNight } from '../../core/testing/oneNight.ts'
import { referencePark } from '../../core/testing/referenceParks.ts'
import { breachView } from '../../core/view/firstPersonView.ts'
import { assetSpec } from '../../contract/asset-names.ts'
import { getAsset } from '../../assets/registry.ts'
import { createCheckpoint, inTheHands } from './checkpoint.ts'
import { paperUp } from './hud.ts'

type Frame = { readonly act: BreachAct; readonly camera: CameraView; readonly made: readonly string[]; readonly paper: boolean; readonly held: readonly string[]; readonly shelf: readonly string[]; readonly scene: number | null }

/** Every frame from the door until `after` seconds past the opening's end, staged as the screen stages it. */
function played(park: 'compact' | 'sprawling' | 'exposed', after: number, fire = false): Frame[] {
  const found = referencePark(park)
  let act = withOneNight(nightOf(found.park, found.seed as Seed).act as BreachAct)
  // What is before it is asked in shutters.test.ts.
  while (act.breach.opening!.beat !== 'map') act = stepNight(act, nextOpeningInput(act)).act
  const stage = createCheckpoint()
  const frames: Frame[] = []
  let left = Math.round(after * TICK_HZ)
  for (let i = 0; left > 0; i++) {
    if (i > 4000) throw new Error('the opening did not end')
    const input = act.breach.opening !== null ? nextOpeningInput(act) : { ...IDLE_INPUT, fire }
    const next = advanceBreach(act, input)
    if (!next.ok || next.state.act !== 'breach') throw new Error('left the breach')
    act = next.state
    if (act.breach.opening === null) left--
    const { view, shelf } = stage(breachView(act, next.events), 1 / TICK_HZ)
    // What is made ready far under him is in nobody's hands (R446).
    const eyes = view.entities.filter((e) => assetSpec(e.asset).pivot === 'eye'), held = eyes.filter((e) => e.at.y > -10).map((e) => e.asset)
    frames.push({ act, camera: view.camera, made: eyes.map((e) => e.asset), paper: paperUp(view), held, shelf: shelf.map((e) => e.asset), scene: view.way?.scene?.seconds ?? null })
  }
  return frames
}

describe('the checkpoint\'s scene, staged (R179 (2))', () => {
  for (const park of ['compact', 'sprawling', 'exposed'] as const) {
    const frames = played(park, 2)
    const inScene = frames.filter((f) => f.scene !== null)

    it(`${park}: the pistol and the map are each on the booth or in the hands, never both and never neither, and leave the booth in that order`, () => {
      expect(inScene.length).toBeGreaterThan(2 * TICK_HZ)
      const before = frames.filter((x) => x.act.breach.opening !== null), lies = (asset: string) => before.map((f) => f.shelf.includes(asset))
      for (const f of before) expect([f.held.includes('fp.map'), f.shelf.includes('fp.map')].filter(Boolean)).toHaveLength(1)
      // The gun is his own hands' from where he takes it (ownHands.ts), and does not come back to the shelf.
      const gone = lies('fp.pistol').indexOf(false)
      expect(lies('fp.pistol').slice(gone)).not.toContain(true)
      // R446: nothing of it is made in the picture that first shows it, or it holds that picture up.
      const first = new Set([...frames[0]!.made, ...frames[0]!.shelf])
      expect(inScene.flatMap((f) => f.made).filter((k) => !first.has(k))).toEqual([])
      // And nobody holds it: with the map among it under the map's own name, a map was seen put away as the scene began.
      expect(frames.filter((f) => f.scene === null && f.act.breach.opening !== null).every((f) => !f.paper)).toBe(true)
      const taken = (asset: string) => inScene.findIndex((f) => !f.shelf.includes(asset))
      expect(taken('fp.pistol')).toBeGreaterThan(0)
      expect(taken('fp.map')).toBeGreaterThan(taken('fp.pistol'))
      // Nothing is left on the booth once control is back.
      expect(frames.at(-1)!.shelf).toEqual([])
    })

    it(`${park}: the eye is one camera moved, never placed: no jump between frames, and it never stands inside the booth`, () => {
      const desk = frames[0]!.act.level.way!.checkpoint
      const out = { x: -Math.sin(desk.facing), z: -Math.cos(desk.facing) }
      for (let i = 1; i < frames.length; i++) {
        const [a, b] = [frames[i - 1]!.camera, frames[i]!.camera]
        // A cut would move it the 4 m from where you stood to the counter in one frame. (While the rules give the walk only
        // the clip's 0.5 s before its grip, the eye covers that way at up to 18 m/s: asks/way.md, actors 2026-12-20.)
        expect(Math.hypot(b.at.x - a.at.x, b.at.y - a.at.y, b.at.z - a.at.z)).toBeLessThan(1)
        expect(Math.abs(Math.atan2(Math.sin(b.yaw - a.yaw), Math.cos(b.yaw - a.yaw)))).toBeLessThan(0.45)
        // In the booth's own frame (+Z its front, half 2.4 m wide and 1.55 m deep): the eye stays out of its walls, or
        // under the counter's lip at the crouch the kit gives (1.38 m out, 0.85 m up).
        const [dx, dz] = [b.at.x - desk.desk.x, b.at.z - desk.desk.z]
        const front = dx * out.x + dz * out.z
        const side = dx * out.z - dz * out.x
        if (Math.abs(side) < 2.4) expect(front).toBeGreaterThan(1.3)
      }
    })

    // Round twenty-one, step 5 (round twenty's cold read, row 1: the booth came into the frame only as the eye crouched to its
    // counter, frames .audit/r21/approach-strip-sprawling.png 015 and 018: a door marked STAFF, then the counter's corner;
    // round twenty's even turn swung the booth from 97 to 179 degrees off the look before it came round to it, at 1.5 s).
    it(`${park}: on the walk to the counter the booth stands in the frame from ${CHECKPOINT_EYE.lookLead} of the way on`, () => {
      const booth = frames[0]!.act.level.way!.checkpoint.desk
      const half = Math.atan(Math.tan((NIGHT_PRINT.fovDegrees * Math.PI) / 360) * (16 / 9))
      const walk = inScene.filter((f) => f.scene! >= CHECKPOINT.walkSeconds * CHECKPOINT_EYE.lookLead && f.scene! < CHECKPOINT.walkSeconds)
      expect(walk.length).toBeGreaterThan(20)
      for (const f of walk) {
        const want = Math.atan2(-(booth.x - f.camera.at.x), -(booth.z - f.camera.at.z))
        expect(Math.abs(Math.atan2(Math.sin(want - f.camera.yaw), Math.cos(want - f.camera.yaw))), `${f.scene}`).toBeLessThan(half)
      }
    })

    it(`${park}: control comes back with the eye where the rules have it, CHECKPOINT_EYE.returnSeconds after the scene`, () => {
      const last = frames.at(-1)!
      expect(last.act.breach.opening).toBeNull()
      expect(last.camera.at.x).toBeCloseTo(breachView(last.act, []).camera.at.x, 6)
      expect(last.camera.yaw).toBeCloseTo(breachView(last.act, []).camera.yaw, 6)
      expect(2).toBeGreaterThan(CHECKPOINT_EYE.returnSeconds)
    })
  }

  // Found in .audit/r20/p0 (compact, after the scene): the shot fired with the paper still drawn up in both hands.
  it('a press of fire as control comes back shows the pistol fire, not the paper held up', () => {
    const frames = played('compact', 0.3, true)
    const shot = frames.find((f) => f.act.breach.opening === null && f.act.breach.player.cooldown > 0)!
    expect(shot.act.breach.rounds).toBeLessThan(7)
    expect(shot.held).not.toContain('fp.map')
  })

  // Round twenty-one, step 2 (art/post-scene, "from the door to the map"): round twenty's hands stood in the pickup's first
  // pose the whole walk to the counter.
  it('on the walk to the counter the empty hands play the kit\'s approach, and it ends in the pickup\'s first pose', () => {
    const hands = getAsset('fp.hands', assetSpec('fp.hands').size, PISTOL_HELD.hands, 'breach')
    expect(hands.clipLength('approach')).toBeCloseTo(CHECKPOINT_EYE.handsApproach, 9)
    const walk = inTheHands(-1.2)
    expect(walk.map((e) => [e.asset, e.clip, e.variant])).toEqual([['fp.hands', 'approach', PISTOL_HELD.hands]])
    expect(walk[0]!.clipTime).toBeCloseTo(CHECKPOINT_EYE.handsApproach - 1.2, 9)
    const bones = (clip: string, t: number) => {
      hands.setPose(clip, t)
      hands.root.updateMatrixWorld(true)
      const out: number[] = []
      // What is drawn: a hidden arm may stand anywhere.
      hands.root.traverseVisible((o) => out.push(...o.matrixWorld.elements))
      return out
    }
    const [end, start] = [inTheHands(-1e-6)[0]!, inTheHands(0)[0]!]
    expect(start.clip).toBe('takePistol')
    const [a, b] = [bones(end.clip!, end.clipTime), bones(start.clip!, start.clipTime)]
    expect(a.length).toBe(b.length)
    expect(Math.max(...a.map((x, i) => Math.abs(x - b[i]!)))).toBeLessThan(1e-3)
    expect(bones('approach', 0.3)).not.toEqual(bones('approach', 0.9))
    hands.dispose()
  })
})

