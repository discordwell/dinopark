/** The brief lights (src/game/scene/brief.ts): a relay pops only when it turns on. */
import { describe, expect, test } from 'vitest'
import { Vector3 } from 'three'
import type { EntityView, FirstPersonView } from '../../contract/view.ts'
import { NIGHT_LIGHTS } from '../../core/data/look.ts'
import { createBriefLights, exitSpill } from './brief.ts'
import { GRAB_AT } from '../../core/breach/opening.ts'

const thing = (key: string, asset: EntityView['asset'], clip: EntityView['clip'] = null): EntityView =>
  ({ key, asset, at: { x: 10, y: 0, z: 10 }, facing: 0, clip, clipTime: 0, scale: 1, length: null, tint: 'none' })
const frame = (entities: EntityView[]): FirstPersonView => ({ entities, lamps: [] }) as unknown as FirstPersonView

describe('brief lights', () => {
  test('the broken bay nearest the eye sounds its alarm lamp', () => {
    const lights = createBriefLights([thing('pen:0:broken', 'fence.broken')]).frame(frame([]), new Vector3(10, 1.7, 10), 0)
    expect(lights.map((l) => l.what)).toEqual(['alarm'])
  })

  test('a relay pops when it turns on, not when it was on as the screen opened, and the pop fades', () => {
    const eye = new Vector3()
    const brief = createBriefLights([])
    expect(brief.frame(frame([thing('relay:1', 'relay.box', 'on'), thing('relay:2', 'relay.box', 'dead')]), eye, 0)).toEqual([])
    const popped = brief.frame(frame([thing('relay:1', 'relay.box', 'on'), thing('relay:2', 'relay.box', 'on')]), eye, 1)
    expect(popped.map((l) => l.what)).toEqual(['relayOn'])
    expect(brief.frame(frame([thing('relay:1', 'relay.box', 'on'), thing('relay:2', 'relay.box', 'on')]), eye, 1 + NIGHT_LIGHTS.relayOn.seconds)).toEqual([])
  })

  // Look round twenty-eight (actors' 17:25Z; stranger W, sprawling's claw: "nothing draws you round to the EXIT behind you").
  test("in the dome, once the claw has its man, the EXIT's red beats from behind you, between the dome's lamps; not before, not in the tunnel", () => {
    const lamp = (key: string, x: number, z: number) => ({ key, at: { x, y: 0, z }, colour: 0xffffff, on: true })
    const dome = (beat: string) => ({ entities: [], lamps: [lamp('lamp:opening:dome:0', -3, 30), lamp('lamp:opening:dome:1', 3, 30), lamp('lamp:opening:tunnel:0', 0, 22)], opening: { beat } }) as unknown as FirstPersonView
    const eye = new Vector3(0, 1.65, 35)
    expect(exitSpill(dome('dome'), eye, GRAB_AT)).toBeNull()
    const lit = exitSpill(dome('dome'), eye, GRAB_AT + NIGHT_LIGHTS.exitSpill.after + 0.01)!
    expect(lit.power).toBeLessThan(0)
    // Behind the eye (facing the console, +z), toward the lamps between it and the tunnel.
    expect([lit.at.x, lit.at.y, lit.at.z]).toEqual([0, NIGHT_LIGHTS.exitSpill.up, 35 - NIGHT_LIGHTS.exitSpill.behind])
    expect(exitSpill(dome('tunnel'), eye, 10)).toBeNull()
    // It beats: half a beat later it is at its low.
    const low = exitSpill(dome('dome'), eye, GRAB_AT + NIGHT_LIGHTS.exitSpill.after + 0.5 / NIGHT_LIGHTS.exitSpill.hz)!
    expect(low.power / lit.power).toBeCloseTo(NIGHT_LIGHTS.exitSpill.low, 2)
  })
})
