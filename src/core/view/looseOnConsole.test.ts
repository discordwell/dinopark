/**
 * R70: a small breakout is seen. The console puts a loose animal outside its pen, where the team
 * meets it, and the siren's line says who is at risk: guests at a viewing point, a keeper on a stun.
 */
import { describe, expect, it } from 'vitest'
import type { OperationsAct } from '../../contract/game.ts'
import type { OpenPark } from '../../contract/park.ts'
import { LOOSE_RISK } from '../data/advisor.ts'
import { CELL_WORLD_METRES } from '../data/scale.ts'
import { SPECIES } from '../data/species.ts'
import { alarmId, cellX, cellY, seedOf, tickOf } from '../ids.ts'
import { penCells } from '../park/footprint.ts'
import { buildPark, PLANS, riskOf } from '../../testing/parks.ts'
import { startOperations } from '../acts/operations.ts'
import { atRisk } from '../ops/response.ts'
import { consoleAdvice } from './advisor.ts'
import { consoleView } from './consoleView.ts'

const thrill = buildPark(PLANS.THRILL_SEEKER)
const risk = riskOf(PLANS.THRILL_SEEKER)
const opening: OpenPark = { ...thrill, operations: null, ipo: null }

/** Day one running with the pen's animal loose and no team sent yet. */
function looseAt(pen: OpenPark['pens'][number], park: OpenPark = opening): OperationsAct {
  const act = startOperations(seedOf(1), opening, risk, 1)
  return {
    ...act,
    park,
    ops: { ...act.ops, day: 1, phase: { phase: 'day', tickInDay: tickOf(30) }, alarms: [{ id: alarmId(0), pen: pen.id, day: 1, startedTick: tickOf(30), state: { phase: 'loose' } }] },
  }
}

describe('R70: a small breakout is seen', () => {
  it('the console says the animal is outside its pen, never inside it', () => {
    for (const pen of thrill.pens) {
      const alarm = consoleView(looseAt(pen), []).alarms[0]
      expect(alarm).toBeDefined()
      if (!alarm) continue
      const inside = penCells(pen).some((c) => alarm.x >= cellX(c) && alarm.x < cellX(c) + 1 && alarm.y >= cellY(c) && alarm.y < cellY(c) + 1)
      expect(inside, `${pen.species} drawn loose inside its pen`).toBe(false)
    }
  })

  it('stands by its own fence, so two animals out of neighbouring pens never share a spot (the fourth stranger)', () => {
    for (const plan of [PLANS.THRILL_SEEKER, PLANS.CAREFUL, PLANS.SPRAWLING]) {
      const built: OpenPark = { ...buildPark(plan), operations: null, ipo: null }
      // How far, in cells, a point is from a pen's square (0 inside it).
      const from = (pen: OpenPark['pens'][number], x: number, y: number) => {
        const side = Math.sqrt(penCells(pen).length)
        const dx = Math.max(cellX(pen.corner) - x, 0, x - cellX(pen.corner) - side)
        const dy = Math.max(cellY(pen.corner) - y, 0, y - cellY(pen.corner) - side)
        return Math.hypot(dx, dy)
      }
      const spots = built.pens.map((pen) => {
        const alarm = consoleView(looseAt(pen, built), []).alarms[0]!
        expect(from(pen, alarm.x, alarm.y), `${pen.species} out of its pen`).toBeGreaterThan(0)
        expect(from(pen, alarm.x, alarm.y), `${pen.species} beside its fence`).toBeLessThanOrEqual(0.5)
        for (const other of built.pens) if (other !== pen) expect(from(other, alarm.x, alarm.y)).toBeGreaterThanOrEqual(from(pen, alarm.x, alarm.y))
        return `${alarm.x},${alarm.y}`
      })
      expect(new Set(spots).size).toBe(spots.length)
    }
  })

  it('the loose animal is not in its pen but where the console says it got out, and a killed one is gone from its pen', () => {
    // First-timer, 2026-12-17: "Dilophosaurus loose" with the animal standing in its pen, and the
    // same animal back in the pen after a lethal round. The day draws the loose animal itself at `out`
    // (brochure.md "The daytime siren"), and nothing of it stays in the pen.
    for (const pen of thrill.pens) {
      const view = consoleView(looseAt(pen), [])
      const alarm = view.alarms[0]!
      expect(view.entities.filter((e) => e.key.startsWith(`pen:${pen.id}:animal`))).toEqual([])
      expect(alarm.out.x * CELL_WORLD_METRES).toBeCloseTo(alarm.x * CELL_WORLD_METRES)
      expect(alarm.out.y * CELL_WORLD_METRES).toBeCloseTo(alarm.y * CELL_WORLD_METRES)
      const act = looseAt(pen)
      const after: OperationsAct = { ...act, ops: { ...act.ops, alarms: [], replacing: [pen.id] } }
      expect(consoleView(after, []).entities.some((e) => e.key.startsWith(`pen:${pen.id}:animal`))).toBe(false)
      expect(consoleView({ ...after, ops: { ...after.ops, replacing: [] } }, []).entities.some((e) => e.key === `pen:${pen.id}:animal`)).toBe(true)
    }
  })

  it('the siren says who is at risk: guests at the place facing it, a keeper when a stun takes one', () => {
    let guests = 0
    let keeper = 0
    // The thrill seeker's stations are near every pen (r50: no harm within 3 cells); with its one
    // station on the far side of the site, a team comes too late for guests at some pens.
    const far: OpenPark = { ...opening, stations: [...opening.stations].sort((a, b) => b - a).slice(0, 1) }
    for (const [park, pen] of [...thrill.pens.map((p) => [opening, p] as const), ...thrill.pens.map((p) => [far, p] as const)]) {
      const act = looseAt(pen, park)
      const said = consoleAdvice(act).text
      const who = atRisk(act.park, pen.id)
      // R86: every stun sends the station's member, whatever the animal.
      expect(who.member).not.toBeNull()
      expect(said).not.toMatch(/\{|\}/)
      if (who.guests !== null) guests++
      if (who.member !== null) keeper++
      expect(said.includes('keeper')).toBe(who.member !== null)
      expect(said.includes('Guests')).toBe(who.guests !== null)
      expect(said).not.toContain('Nobody')
      const costs = consoleView(act, []).alarms[0]?.costs
      expect(costs?.incidentM).toBeGreaterThan(0)
      expect(costs?.killM).toBeGreaterThan(0)
      expect(costs?.injuryChance).toBeGreaterThan(0)
      expect(consoleView(act, []).alarms[0]?.atRisk).toEqual(who)
    }
    expect(guests).toBeGreaterThan(0)
    expect(keeper).toBeGreaterThan(0)
  })

  it('R86: with no member left to send, the siren says what lethal costs (it said "Nobody\u2019s in reach yet")', () => {
    // Only the first member, who stays beside you: no station is staffed and a stun has nobody to send.
    const alone: OpenPark = { ...opening, detail: opening.detail.slice(0, 1) }
    let said = 0
    for (const pen of thrill.pens) {
      const act = looseAt(pen, alone)
      const who = atRisk(act.park, pen.id)
      expect(who.member).toBeNull()
      if (who.guests !== null) continue
      expect(consoleAdvice(act).text).toContain(LOOSE_RISK.animal)
      said++
    }
    expect(said).toBeGreaterThan(0)
  })
})
