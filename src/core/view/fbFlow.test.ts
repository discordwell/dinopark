import { describe, expect, it } from 'vitest'
import { advice, stakeClick } from '../frontback/players.ts'
import { sirensOf } from '../frontback/day.ts'
import { CUT_AFTER_ROUND, flowAct, flowAnswer, flowRead, flowReplay, flowRunDay, flowStart, flowTick, parkOnScreen, type Flow } from './fbFlow.ts'
import { fbFrame, FB_IDLE } from './fbView.ts'
import { BRIDGE, ICE_AGE, ROUNDS } from '../data/frontBack.ts'
import { nightAhead } from '../frontback/iceAge.ts'
import { maxXOf } from '../frontback/park.ts'
import { playFollower } from '../testing/fbPlay.ts'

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
  it('goes letter, build, day, line, verdict, and the next letter; the cut round\'s verdict ends it', () => {
    let f = flowRead(flowStart(16))
    const seen: string[] = []
    for (let day = 0; day < 40 && f.beat.kind !== 'end'; day++) {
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

  // Stranger G, round twelve (frames 024, 025): the next party's strip, its money and the lab's lane were up
  // while this party's day closed, before its verdict.
  it('shows this party\'s park until its verdict is put away, then the next party\'s letter', () => {
    const built = buildToOpen(flowRead(flowStart(16)))
    let f = dayOut(built)
    expect(f.beat.kind).toBe('closing')
    expect(f.park.round).toBe(1)
    for (; f.beat.kind === 'closing'; f = flowTick(f, 0.5)) expect(fbFrame(parkOnScreen(f), FB_IDLE).party).toBe(ROUNDS[0]!.partyId)
    expect(f.beat.kind).toBe('verdict')
    expect(fbFrame(parkOnScreen(f), FB_IDLE).party).toBe(ROUNDS[0]!.partyId)
    // The lab's lanes to the standing pens come with the next round, not before its letter.
    expect(f.park.kind).not.toEqual(built.park.kind)
    expect(parkOnScreen(f).kind).toEqual(built.park.kind)
    f = flowRead(f)
    expect(f.beat.kind).toBe('letter')
    expect(fbFrame(parkOnScreen(f), FB_IDLE).party).toBe(ROUNDS[1]!.partyId)
  })

  // The coordinator's hand play, round twelve: a missed day moved the date with no card.
  it('gives a bridge its own card with the new date, and the build goes on after it', () => {
    let f = flowRead(flowStart(1))
    for (let i = 0; i < 4 && f.beat.kind !== 'verdict'; i++) {
      f = dayOut(f)
      while (f.beat.kind === 'closing') f = flowTick(f, 0.5)
    }
    expect(f.beat.kind).toBe('verdict')
    if (f.beat.kind !== 'verdict') return
    expect(f.beat.stamp).toBe('bridge')
    expect(f.beat.byDay).toBe(f.park.deadline)
    expect(f.beat.byDay).toBeGreaterThan(ROUNDS[0]!.days)
    const after = flowRead(f)
    expect(after.beat.kind).toBe('build')
    expect(flowReplay({ seed: after.seed, steps: after.steps }).beat).toEqual(after.beat)
  })

  // R127 (1), core's ask: a deadline short by under a tenth is a card of its own, and the next day's MET says "a day late".
  it('gives a near miss its own card, A DAY LATE, with the bridge\'s columns open; the next day is met a day late', () => {
    const late = [16, 1, 2, 3, 4, 5, 6, 7, 8].map((seed) => playFollower(seed, (f) => f.beat.kind === 'verdict' && f.beat.stamp === 'late')).find((f) => f.beat.kind === 'verdict')
    expect(late).toBeDefined()
    const f = late!
    if (f.beat.kind !== 'verdict') return
    expect(f.park.late).toBe(true)
    expect(f.beat.byDay).toBe(f.park.deadline)
    expect(maxXOf(f.park)).toBe(ROUNDS[f.park.round]!.maxX + BRIDGE.columns)
    const round = f.park.round
    const next = playFollower(f.seed, (g) => g.beat.kind === 'verdict' && g.steps.length > f.steps.length, f)
    expect(next.beat.kind).toBe('verdict')
    if (next.beat.kind !== 'verdict') return
    expect(next.beat.round).toBe(round)
    if (next.beat.stamp === 'met') expect(next.beat.late).toBe(true)
    else expect(next.beat.stamp).toBe('bridge')
  })

  // 04 8.3: the Ice Age project's Nth part staked is the cut at that click, with no verdict between.
  it('ends at the click that stakes the part the animals were waiting for', () => {
    let f = playFollower(2, (g) => g.beat.kind === 'build' && g.park.project)
    expect(f.park.project).toBe(true)
    for (let i = 0; i < ICE_AGE.parts.length && f.beat.kind === 'build'; i++) {
      const click = stakeClick(f.park)
      expect(click, `part ${i}: cash ${f.park.cashM}`).not.toBeNull()
      f = flowAct(f, click!)!
    }
    expect(f.beat.kind).toBe('end')
    expect(nightAhead(f.park)).toBe(true)
    expect(f.park.plots.length).toBe(f.park.attack!.parts)
    expect(flowReplay({ seed: f.seed, steps: f.steps }).beat.kind).toBe('end')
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
