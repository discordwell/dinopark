/**
 * An escape played on the control screen goes into the day (R250): its bill comes off the day's money, the pen it left
 * stands broken in the park, a lost animal's place has a new one under a new name, and a saved run gives the same park.
 */
import { describe, expect, it } from 'vitest'
import { flowAnswer, flowReplay, flowRunDay, flowTick, parkOnScreen, type Flow } from '../view/fbFlow.ts'
import { firstSiren } from '../testing/firstSiren.ts'
import { caseOf, nextCase } from './cases.ts'
import { commander } from './commanders.ts'
import { playEscape } from './escape.ts'
import { afterEscape, resultOf } from './result.ts'
import { referencePark } from '../testing/referenceParks.ts'

const dayOver = (f: Flow): Flow => {
  for (let i = 0; i < 1000 && f.beat.kind === 'day' && !f.beat.waiting; i++) f = flowTick(f, 0.25)
  return f
}

describe('an escape\'s result', () => {
  it('is settled by the day, stands in the park at once, and replays to the same park', () => {
    const sirened = firstSiren()
    const pen = sirened.beat.kind === 'day' ? sirened.beat.waiting!.pen : -1
    const result = resultOf(playEscape(sirened.park, nextCase(sirened.park, pen)!, commander('first-timer')))
    const back = flowAnswer(sirened, { kind: 'escape', result })
    expect(parkOnScreen(back).cashM).toBeCloseTo(sirened.park.cashM - result.billM, 9)
    expect(parkOnScreen(back).broken).toContain(result.pen)
    const answered = dayOver(back)
    const recorded = answered.park.breakouts.at(-1)!
    expect(recorded.pen).toBe(result.pen)
    expect(recorded.billM).toBe(result.billM)
    expect(answered.park.broken).toContain(result.pen)
    const again = flowReplay({ seed: answered.seed, steps: JSON.parse(JSON.stringify(answered.steps)) })
    expect(again.park.cashM).toBe(answered.park.cashM)
    expect(again.park.breakouts).toEqual(answered.park.breakouts)
    expect(again.park.broken).toEqual(answered.park.broken)
  })

  it('a day that must sound a siren sounds one, and its escape is paid for though no die called it', () => {
    let f = firstSiren()
    // The day after the first siren's: a build with no siren by its dice, when there is one.
    f = dayOver(flowAnswer(f, f.beat.kind === 'day' ? f.beat.waiting!.answers[0]! : (undefined as never)))
    while (f.beat.kind !== 'build') f = f.beat.kind === 'closing' ? flowTick(f, 1) : { ...f, beat: { kind: 'build' } }
    let run = flowRunDay(f, true)
    for (let i = 0; i < 200 && !(run.beat.kind === 'day' && run.beat.waiting); i++) run = flowTick(run, 0.25)
    expect(run.beat.kind === 'day' && run.beat.waiting).toBeTruthy()
    const pen = run.beat.kind === 'day' ? run.beat.waiting!.pen : -1
    const c = nextCase(run.park, pen)!
    const result = resultOf(playEscape(run.park, c, commander('idle')))
    const before = run.park.breakouts.length
    const after = dayOver(flowAnswer(run, { kind: 'escape', result }))
    expect(after.park.breakouts.length).toBe(before + 1)
    const again = flowReplay({ seed: after.seed, steps: after.steps })
    expect(again.park.cashM).toBe(after.park.cashM)
  })

  it('puts a new animal under a new name in a lost one\'s place, unpainted', () => {
    const { park } = referencePark('exposed')
    const c = caseOf(park, 'hunter', 3)!
    const played = resultOf(playEscape(park, c, commander('first-timer', { arms: 'lethal' })))
    const result = { ...played, animals: [{ ...played.animals[0]!, fate: 'dead' as const }] }
    const lost = park.pens.find((p) => p.id === result.pen)!
    const after = afterEscape({ ...park, pens: park.pens.map((p) => (p.id === lost.id ? { ...p, coat: 'ember', named: true } : p)) }, result)
    const now = after.pens.find((p) => p.id === result.pen)!
    expect(now.name).not.toBe(lost.name)
    expect(after.pens.filter((p) => p.name === now.name)).toHaveLength(1)
    expect(now.coat).toBeUndefined()
    expect(now.species).toBe(lost.species)
  })
})
