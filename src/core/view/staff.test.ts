/**
 * R37: the detail are people before they are lives. Each security station shows the member who
 * staffs it, and a small breakout names the team by that member, with the roster index their
 * portrait is keyed by.
 */
import { describe, expect, it } from 'vitest'
import type { OperationsAct } from '../../contract/game.ts'
import type { OpenPark, OperationsEvent } from '../../contract/park.ts'
import { ROSTER, STATION_STAFF } from '../data/risk.ts'
import { alarmId, memberId, penId, seedOf, tickOf } from '../ids.ts'
import { buildPark, PLANS, riskOf } from '../../testing/parks.ts'
import { startOperations } from '../acts/operations.ts'
import { builderView } from './builderView.ts'
import { consoleView } from './consoleView.ts'
import { IDLE_UI } from './screen.ts'

const thrill = buildPark(PLANS.THRILL_SEEKER)
const risk = riskOf(PLANS.THRILL_SEEKER)
const opening: OpenPark = { ...thrill, operations: null, ipo: null }

describe('R37: a face and a name on each station, the same on the console', () => {
  it('the builder shows each station with its member, from the second in the roster', () => {
    const view = builderView({ version: 1, act: 'build', seed: seedOf(1), park: thrill, risk, round: 'seriesA' }, IDLE_UI.cursor, [])
    expect(view.staff.map((s) => s.station)).toEqual(thrill.stations)
    expect(view.staff.map((s) => s.staff)).toEqual(thrill.stations.map((_, i) => ({ member: STATION_STAFF.firstMember + i, name: ROSTER[STATION_STAFF.firstMember + i] })))
  })

  it('the siren names each team by who staffs its station', () => {
    const act = startOperations(seedOf(1), opening, risk, 1)
    const loose: OperationsAct = {
      ...act,
      ops: { ...act.ops, day: 1, phase: { phase: 'day', tickInDay: tickOf(30) }, alarms: [{ id: alarmId(0), pen: penId(2), day: 1, startedTick: tickOf(30), state: { phase: 'loose' } }] },
    }
    const options = consoleView(loose, []).alarms[0]?.options ?? []
    expect(options.length).toBeGreaterThan(0)
    for (const o of options) expect(o.staff?.name).toBe(ROSTER[STATION_STAFF.firstMember + thrill.stations.indexOf(o.station)])
  })

  it('a small breakout\'s log line names the member who went, or the one a stun hurt', () => {
    const station = thrill.stations[1]!
    const event = (injured: OperationsEvent['injured']): OperationsEvent => ({ day: 2, pen: penId(2), team: station, rounds: 'stun', pathCells: 7, incident: null, injured })
    const park: OpenPark = { ...opening, operations: { events: [event(null), event(memberId(4))], bridgeRounds: 0 } }
    const act = startOperations(seedOf(1), park, risk, 1)
    const [went, hurt] = consoleView({ ...act, park }, []).log
    expect(went).toEqual({ text: expect.stringContaining(`${ROSTER[2]}'s team`), staff: { member: 2, name: ROSTER[2] } })
    expect(hurt?.staff).toEqual({ member: 4, name: ROSTER[4] })
    expect(hurt?.text).toContain(`${ROSTER[4]} injured`)
    expect(hurt?.text).not.toContain(ROSTER[2]!)
  })
})
