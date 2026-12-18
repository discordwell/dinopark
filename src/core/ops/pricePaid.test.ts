/**
 * R106: a price shown is a price paid. The siren card shows what each answer costs (R86,
 * `ConsoleAlarmView.costs`): lethal rounds cost `killM` for certain, and guests hurt or a member
 * injured stunning cost `incidentM` when they happen. Whatever happens is seen leaving the value by
 * exactly that figure, in the same unit; what does not happen leaves it where it was. (The fifth
 * stranger saw "-$55.7M" beside a 50% stun and nothing move after "Nobody hurt": the figure was at
 * stake, not charged.)
 */
import { describe, expect, it } from 'vitest'
import type { OpenPark, OperationsEvent } from '../../contract/park.ts'
import { buildPark, PLANS, riskOf } from '../../testing/parks.ts'
import { ipoValueM, sirenCostsM } from '../ratings/funding.ts'

const risk = riskOf(PLANS.THRILL_SEEKER)
const built = buildPark(PLANS.THRILL_SEEKER)
const park: OpenPark = { ...built, operations: { events: [], bridgeRounds: 0 }, ipo: null }

const pen = park.pens[0]
const team = park.stations[0]
if (!pen || !team) throw new Error('the thrill park has a pen and a station')
const siren = (change: Partial<OperationsEvent>): OperationsEvent => ({ day: 1, pen: pen.id, team, rounds: 'stun', pathCells: 5, incident: null, injured: null, ...change })
const after = (events: readonly OperationsEvent[]): OpenPark => ({ ...park, operations: { events, bridgeRounds: 0 } })

describe('R106: a price shown is a price paid', () => {
  const shown = sirenCostsM(park, risk, pen.id)
  const before = ipoValueM(park, risk)

  it('lethal rounds take exactly the kill figure the card showed off the value', () => {
    expect(ipoValueM(after([siren({ rounds: 'lethal' })]), risk) - before).toBeCloseTo(-shown.killM, 9)
  })

  it('guests hurt, or the member a stun sends injured, take exactly the incident figure', () => {
    const view = park.views[0]
    const member = park.detail[0]
    if (!view || !member) throw new Error('the thrill park has a viewing point and a detail')
    expect(ipoValueM(after([siren({ incident: view.id })]), risk) - before).toBeCloseTo(-shown.incidentM, 9)
    expect(ipoValueM(after([siren({ injured: member.id })]), risk) - before).toBeCloseTo(-shown.incidentM, 9)
  })

  it('a stun with nobody hurt costs nothing, as the card said it might not', () => {
    expect(ipoValueM(after([siren({})]), risk)).toBeCloseTo(before, 9)
  })

  it('a second siren is priced on the park as it then stands, and pays what it showed', () => {
    const once = after([siren({ rounds: 'lethal' })])
    const second = sirenCostsM(once, risk, pen.id)
    expect(ipoValueM(after([siren({ rounds: 'lethal' }), siren({ rounds: 'lethal', day: 2 })]), risk) - ipoValueM(once, risk)).toBeCloseTo(-second.killM, 9)
  })
})
