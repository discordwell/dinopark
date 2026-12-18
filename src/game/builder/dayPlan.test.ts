/**
 * The day's plan (art/ground and art/exhibits placed), on real scripted parks as they open: no walk or road
 * runs into a ridge's face, each pen is its exhibit with nothing painted on the grass, the buildings stand on
 * courts, the island has no hedge along its edges, and the ground's field is laid once.
 */
import { beforeAll, describe, expect, it } from 'vitest'
import type { GameState, OperationsAct } from '../../contract/game.ts'
import type { EntityView } from '../../contract/view.ts'
import { advanceGame, newGame } from '../../core/game.ts'
import { seedOf } from '../../core/ids.ts'
import type { Persona } from '../../core/scripted/personas.ts'
import { scriptedInput } from '../../core/scripted/run.ts'
import { exhibitRecords, meadowOf, parkEntities } from '../../core/view/builderView.ts'
import { SITE, CELL_WORLD_METRES } from '../../core/data/scale.ts'
import { dayPlanner, type DayPlan } from './dayPlan.ts'
import { splitStill } from './still.ts'

const PAVING = new Set(['ground.path', 'ground.service-road'])
const at = (e: EntityView) => `${e.at.x},${e.at.z}`
const site = { width: SITE.width, height: SITE.height, cellWorldMetres: CELL_WORLD_METRES }

/** A persona's park on its first opening day. */
function opened(persona: Persona): OperationsAct {
  let state: GameState = newGame(seedOf(1))
  while (state.act !== 'operations') {
    const next = advanceGame(state, scriptedInput(state, persona))
    if (!next.ok) throw new Error('refused')
    state = next.state
  }
  return state
}

let parks: { act: OperationsAct; lay: ReturnType<typeof dayPlanner>; plan: DayPlan; still: EntityView[]; all: EntityView[] }[] = []
beforeAll(() => {
  parks = (['careful', 'thrillSeeker'] as const).map((persona) => {
    const act = opened(persona)
    const all = parkEntities(act.park, act.risk)
    const { still } = splitStill(all)
    const lay = dayPlanner(site)
    return { act, lay, still, all, plan: lay(still, exhibitRecords(act.park), meadowOf(act.park), all) }
  })
}, 120_000)

describe("the day's plan", () => {
  it('cuts a ridge level wherever a walk or a road crosses it (blind judge: "the entrance path runs straight into the cliff face")', () => {
    let crossings = 0
    for (const { plan } of parks) {
      const paved = new Set(plan.park.filter((e) => PAVING.has(e.asset)).map(at))
      for (const ridge of plan.park.filter((e) => e.asset === 'ground.ridge' && paved.has(at(e)))) {
        crossings++
        expect(ridge.variant! & 64).toBe(64)
      }
    }
    expect(crossings).toBeGreaterThan(0)
  })

  it("lays each pen as its animal's exhibit, with no plain floor or number on the grass", () => {
    for (const { plan, act } of parks) {
      expect(plan.park.filter((e) => e.asset === 'ground.pen')).toEqual([])
      expect(plan.park.filter((e) => e.asset === 'ground.exhibit')).toHaveLength(act.park.pens.length)
    }
  })

  it('stands every station, command center and strongpoint on its court', () => {
    for (const { plan } of parks) {
      const courts = new Set(plan.park.filter((e) => e.asset === 'ground.service-road' && e.variant === 16).map(at))
      const served = plan.park.filter((e) => e.asset === 'station.security' || e.asset === 'building.bunker' || e.asset === 'building.strongpoint')
      expect(served.length).toBeGreaterThan(0)
      for (const b of served) expect(courts.has(`${24 * Math.floor(b.at.x / 24) + 12},${24 * Math.floor(b.at.z / 24) + 12}`)).toBe(true)
    }
  })

  it("draws no hedge along the island: of the verge, only the gate's two aprons", () => {
    for (const { plan } of parks) {
      expect(plan.park.filter((e) => e.asset === 'ground.verge')).toHaveLength(2)
      expect(plan.island.filter((e) => e.asset === 'ground.coast')).toHaveLength(1)
    }
  })

  it('lays the same plan and the same ground field again while nothing changes', () => {
    const { lay, still, all, act, plan } = parks[0]!
    const again = lay(still, exhibitRecords(act.park), meadowOf(act.park), all)
    expect(again).toBe(plan)
    expect(again.field).toBe(plan.field)
  })
})
