import { describe, expect, it } from 'vitest'
import { advice } from '../frontback/players.ts'
import { sirensOf } from '../frontback/day.ts'
import { CUT_AFTER_ROUND, flowAct, flowAnswer, flowRead, flowReplay, flowRunDay, flowStart, flowTick, type Flow } from './fbFlow.ts'

/** Builds as the follower would until the advisor says the park is ready, then stops. */
function buildToOpen(f: Flow): Flow {
  for (let i = 0; i < 40; i++) {
    const a = advice(f.park)
    if (!a.click) return f
    const next = flowAct(f, a.click)
    if (!next) return f
    f = next
  }
  return f
}

/** Runs the day out, answering every siren with its cheapest answer; returns the flow at the first beat after the day. */
function dayOut(f: Flow): Flow {
  f = flowRunDay(f)
  for (let i = 0; i < 1000 && f.beat.kind === 'day'; i++) f = f.beat.waiting ? flowAnswer(f, f.beat.waiting.answers[0]!) : flowTick(f, 0.25)
  return f
}

describe('the builder flow', () => {
  it('goes letter, build, day, line, verdict, and the next letter; Series A ends in the cut', () => {
    let f = flowRead(flowStart(16))
    const seen: string[] = []
    for (let day = 0; day < 12 && f.beat.kind !== 'end'; day++) {
      f = dayOut(buildToOpen(f))
      seen.push(f.beat.kind)
      while (f.beat.kind === 'closing') f = flowTick(f, 0.5)
      if (f.beat.kind === 'verdict') {
        seen.push(`verdict ${f.beat.round}`)
        f = flowRead(f)
        if (f.beat.kind === 'letter') f = flowRead(f)
      }
    }
    expect(f.beat.kind).toBe('end')
    expect(seen).toContain('verdict 0')
    expect(seen.at(-1)).toBe(`verdict ${CUT_AFTER_ROUND}`)
  })

  // Played in the page, round twelve: while the day's line was read, before the verdict came, a click
  // placed a pen in the next round, before its letter was opened.
  it('takes no click between the day and the verdict', () => {
    let f = dayOut(buildToOpen(flowRead(flowStart(3))))
    expect(f.beat.kind).toBe('closing')
    const click = advice(f.park).click
    expect(click).toBeDefined()
    // The same click is good once the build is back.
    expect(flowAct({ ...f, beat: { kind: 'build' } }, click!)).not.toBeNull()
    expect(flowAct(f, click!)).toBeNull()
    while (f.beat.kind === 'closing') f = flowTick(f, 0.5)
    expect(f.beat.kind).toBe('verdict')
  })

  it('stops the day at each siren until it is answered, and the answer is what the day settles', () => {
    // Seed 16, as the follower builds: a breakout on Series A's second day (.audit/tools/fbsiren-seeds.ts).
    let f = flowRead(flowStart(16))
    let sirened: Flow | null = null
    for (let day = 0; day < 8 && !sirened && f.beat.kind !== 'end'; day++) {
      f = flowRunDay(buildToOpen(f))
      for (let i = 0; i < 1000 && f.beat.kind === 'day'; i++) {
        if (f.beat.waiting) { sirened = f; break }
        f = flowTick(f, 0.25)
      }
      while (f.beat.kind === 'closing') f = flowTick(f, 0.5)
      if (f.beat.kind === 'verdict') f = flowRead(f)
      if (f.beat.kind === 'letter') f = flowRead(f)
    }
    expect(sirened).not.toBeNull()
    const waiting = sirened!.beat.kind === 'day' ? sirened!.beat.waiting! : null
    expect(waiting).not.toBeNull()
    expect(sirensOf(sirened!.park).some((s) => s.pen === waiting!.pen)).toBe(true)
    // Time does not move while the siren waits.
    expect(flowTick(sirened!, 5).beat).toEqual(sirened!.beat)
    const lethal = waiting!.answers.find((a) => a.rounds === 'lethal')!
    let g = flowAnswer(sirened!, lethal)
    for (let i = 0; i < 1000 && g.beat.kind === 'day' && !g.beat.waiting; i++) g = flowTick(g, 0.25)
    const day = g.steps.at(-1)!
    expect(day.kind).toBe('day')
    if (day.kind === 'day') expect(day.answers.find(([pen]) => pen === waiting!.pen)?.[2]).toBe('lethal')
  })

  it('a reload replays the run to the same park and beat', () => {
    let f = dayOut(buildToOpen(flowRead(flowStart(7))))
    while (f.beat.kind === 'closing') f = flowTick(f, 0.5)
    f = flowRead(f)
    const back = flowReplay({ seed: f.seed, steps: f.steps })
    expect(back.beat).toEqual(f.beat)
    expect(back.park).toEqual(f.park)
  })
})
