/** R333: what is lit on a hut is what is inside it, and the dressing in it is taken by hand, once. */
import { describe, expect, it } from 'vitest'
import type { BreachAct } from '../../contract/game.ts'
import { BINDING } from '../data/ownHands.ts'
import { TICK_HZ } from '../data/scale.ts'
import { advanceGame } from '../game.ts'
import { groundAt } from '../ground/world.ts'
import { cellCentreWorld } from '../ids.ts'
import { FRESH_MIND, nextBreachStep } from '../scripted/breachBot.ts'
import { fromCheckpoint } from '../scripted/roomBot.ts'
import { NIGHT_PLAYERS } from '../testing/night.ts'
import { oneNight } from '../testing/oneNight.ts'
import { breachView } from '../view/firstPersonView.ts'
import { aidAt, rackAt, stationHolds } from './power.ts'

const PARKS = ['compact', 'sprawling', 'exposed'] as const

describe('R333: the huts of the one night', () => {
  it.each(PARKS)('%s has some with rounds, some with a dressing, one with both and some that are dark houses, whose lamp is out', (park) => {
    const act = oneNight(park)
    const { level, breach: b } = act
    const kinds = level.stations.map((s) => `${rackAt(level, b, s.cell) > 0 ? 'rounds' : ''}${aidAt(level, b, s.cell) ? 'aid' : ''}`)
    for (const kind of ['rounds', 'aid', 'roundsaid', '']) expect(kinds, kind).toContain(kind)
    const lamps = new Set(breachView(act, []).entities.map((e) => e.key))
    for (const s of level.stations) expect(lamps.has(`lamp:station:${s.cell}`), `${s.cell}`).toBe(stationHolds(level, b, s.cell))
  })

  it('mends whoever is hurt by the box inside and not for standing on its ground, once, and is dark after', () => {
    const begun = fromCheckpoint(oneNight('compact')).act
    const { level } = begun
    const hut = level.stations.find((s) => s.aid === true && s.rounds === 0)!
    const c = cellCentreWorld(hut.cell, level.cellWorldMetres)
    const at = { x: c.x + 3, z: c.z + 9 }
    const b = begun.breach
    let act: BreachAct = { ...begun, breach: { ...b, hurt: { at: b.tick, by: 'fall' as const }, actors: b.actors.map((a) => ({ ...a, mode: 'dead' as const })), player: { ...b.player, at, feet: groundAt(level, at) } } }
    let mind = FRESH_MIND
    let took: { readonly tick: number; readonly near: number } | undefined
    let mended: number | undefined
    const said: string[] = []
    for (let t = 0; t < 20 * TICK_HZ && mended === undefined; t++) {
      const step = nextBreachStep(act, NIGHT_PLAYERS.skilled, 'escape', 'skilled', mind)
      mind = step.mind
      const r = advanceGame(act, { act: 'breach', input: { ...step.input, ...(took === undefined ? {} : { fire: true, sprint: true }) } })
      if (!r.ok || r.state.act !== 'breach') throw new Error('the night went on without him')
      act = r.state
      said.push(...r.events.flatMap((e) => (e.kind === 'binds' ? [e.did] : e.kind === 'shot' || e.kind === 'mended' ? [e.kind] : [])))
      if (took === undefined && act.breach.aidUsed !== undefined) took = { tick: t, near: Math.hypot(act.breach.player.at.x - c.x, act.breach.player.at.z - c.z) }
      if (act.breach.hurt === undefined) mended = t
    }
    expect(took?.near).toBeLessThan(2.6)
    expect(act.breach.aidUsed).toEqual([hut.cell])
    expect(stationHolds(level, act.breach, hut.cell)).toBe(false)
    // It goes on with both his hands, however he pulls the trigger, and he is whole as its end is pulled tight.
    expect((mended! - took!.tick) / TICK_HZ).toBeCloseTo(BINDING.seconds * BINDING.tightAt, 0)
    expect(said).toEqual([...Array.from({ length: BINDING.turns }, () => 'wind'), 'tight', 'mended'])
  })
})
