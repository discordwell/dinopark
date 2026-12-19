import { STAR_ROUND } from '../frontback/rules.ts'
import { describe, expect, it } from 'vitest'
import { advice, sensibleClick, stakeClick } from '../frontback/players.ts'
import { sirensOf } from '../frontback/day.ts'
import { CUT_AFTER_ROUND, flowAct, flowAnswer, flowMorning, flowRead, flowReplay, flowRunDay, flowStart, flowTick, parkOnScreen, parkOpen, type Flow } from './fbFlow.ts'
import type { Seed } from '../../contract/ids.ts'
import type { NightReport } from '../frontback/morning.ts'
import { nightOf, nightReportOf } from '../frontback/night.ts'
import { fbFrame, FB_IDLE } from './fbView.ts'
import { BRIDGE, ICE_AGE, NEAR_MISS, ROUNDS } from '../data/frontBack.ts'
import { FIRST_STAR } from './fbWords.ts'
import { nightAhead } from '../frontback/iceAge.ts'
import { iceAge, mendOrder } from '../frontback/view.ts'
import { W, maxXOf } from '../frontback/park.ts'
import { followerMove, playFollower } from '../testing/fbPlay.ts'
import { MET_LATE, nearMissNeeds } from './fbWords.ts'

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
    // Stranger Y: the strip asked the round's number (440) on the day late, where the day's own (396) counts.
    expect(fbFrame(f.park, FB_IDLE).bar.demand).toBe(nearMissNeeds(ROUNDS[f.park.round]!.guests))
    expect(f.beat.byDay).toBe(f.park.deadline)
    // Beyond the land owned, a plot bought included (core eighteen: at TOWER.view [5, 7] the first late follower, seed 1, has bought one).
    expect(maxXOf(f.park)).toBe(Math.min(W - 1, maxXOf({ ...f.park, late: false }) + BRIDGE.columns))
    expect(maxXOf({ ...f.park, late: false })).toBeGreaterThanOrEqual(ROUNDS[f.park.round]!.maxX)
    const round = f.park.round
    const next = playFollower(f.seed, (g) => g.beat.kind === 'verdict' && g.steps.length > f.steps.length, f)
    expect(next.beat.kind).toBe('verdict')
    if (next.beat.kind !== 'verdict') return
    expect(next.beat.round).toBe(round)
    if (next.beat.stamp === 'met') {
      expect(next.beat.late).toBe(true)
      // The MET card's stamp reads the day's own near miss (round sixteen: it read the demand and the table).
      expect(next.beat.nearMiss).toMatchObject({ demand: next.beat.demand, feeM: NEAR_MISS.feeM })
      expect(MET_LATE(next.beat.nearMiss!)).toBe(`needed ${nearMissNeeds(next.beat.demand)}, you paid $${NEAR_MISS.feeM}M`)
    } else expect(next.beat.stamp).toBe('bridge')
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

/** A night as today's night reports it on `f`'s park: its loose animals, and the first member who waited at a station lost. */
function nightOn(f: Flow): NightReport {
  const cut = nightOf(f.park, f.seed as Seed)
  if (cut.act.act !== 'breach') throw new Error('no breach')
  const { level, park } = cut.act
  const lost = park.detail.find((m) => level.stations.some((s) => s.waiting.includes(m.id))) ?? park.detail[0]!
  return nightReportOf(f.park, level, {
    ending: 'contain', valuationM: 0, sold: false, sharePercent: 0, hits: [], reloads: 0, breachSeconds: 0, causedShare: 1,
    fates: park.detail.map((m) => ({ member: m.id, name: m.name, fate: m.id === lost.id ? 'died' as const : 'survived' as const })),
  })
}

describe('the morning after (round fourteen)', () => {
  // The follower's park at the cut, a night's report, the morning, and on to the bell.
  it('hands the park back after the night: the same day\'s build, then days to the bell, the last card, and the park left open', () => {
    // The follower, staking the project's parts as the core's players do once it opens, to the click that is the cut.
    let cut = playFollower(2, (g) => g.beat.kind === 'build' && g.park.project)
    for (let i = 0; i < ICE_AGE.parts.length && cut.beat.kind === 'build'; i++) cut = flowAct(cut, stakeClick(cut.park)!)!
    expect(cut.beat.kind).toBe('end')
    expect(cut.park.attack?.by).toBe('part')
    const report = nightOn(cut)
    expect(report.broken.length).toBeGreaterThan(0)
    const morning = flowMorning(cut, report)!
    expect(morning.beat.kind).toBe('build')
    expect(morning.park.day).toBe(cut.park.day)
    expect(morning.park.broken).toEqual([...report.broken].sort((a, b) => a - b))
    expect(morning.park.fallen.map((x) => x.name)).toEqual(report.fallen.map((x) => x.name))
    expect(morning.park.deadline).toBeGreaterThanOrEqual(Math.max(cut.park.deadline, cut.park.day + ICE_AGE.morningDays))
    expect(morning.park.plots).toEqual(cut.park.plots)
    // A reload on the morning opens the morning: the report is a step of the run.
    expect(morning.steps.at(-1)).toEqual({ kind: 'night', report })
    const again = flowReplay({ seed: morning.seed, steps: morning.steps })
    expect(again.beat).toEqual(morning.beat)
    expect(again.park).toEqual(morning.park)
    // Only at the cut: not twice, and not on a flow still building.
    expect(flowMorning(morning, report)).toBeNull()
    // On to the bell as the follower plays, every day the same rules.
    let f = playFollower(2, (g) => g.beat.kind === 'verdict' && g.beat.round === CUT_AFTER_ROUND && !(g.beat.stamp === 'bridge' || g.beat.stamp === 'late'), morning)
    expect(f.beat.kind).toBe('verdict')
    expect(f.park.over).toBe(true)
    expect(f.park.broken).toEqual([])
    f = flowRead(f)
    expect(f.beat.kind).toBe('last')
    f = flowRead(f)
    expect(f.beat.kind).toBe('build')
    expect(parkOpen(f.park)).toBe(true)
    // The open park takes clicks and keeps its bell rung; R138 (1): its days run on, with no number to meet.
    // Core round thirteen: the follower who buys the plot fills it, every part staked and no pen fitting anywhere, and
    // the advisor says only 'open' with no click; a sale of the first pen then stands for the player's click.
    const open = { ...f.park, over: false }
    const click = advice(open).click ?? stakeClick(open) ?? sensibleClick(open) ?? { type: 'sell' as const, id: open.pens[0]!.id }
    expect(click).not.toBeNull()
    const built = flowAct(f, click!)
    expect(built).not.toBeNull()
    expect(built!.park.over).toBe(true)
    const day = dayOut(built!)
    expect(day.park.day).toBe(built!.park.day + 1)
    expect(day.park.over).toBe(true)
    expect(['build', 'landed']).toContain(day.beat.kind)
    expect(day.said?.text).toMatch(/^Day \d+: \d+ guests\./)
    expect(flowReplay({ seed: built!.seed, steps: built!.steps }).park).toEqual(built!.park)
  })

  // R136 (1), stranger L: "All eight pens are whole at once ... I caused none of it", and nothing said which.
  // The yards mend in turn; the day's line names each pen mended at its end, and those still broken are not named.
  it('names on the day\'s line the pens the yards mended at its end', () => {
    let cut = playFollower(2, (g) => g.beat.kind === 'build' && g.park.project)
    for (let i = 0; i < ICE_AGE.parts.length && cut.beat.kind === 'build'; i++) cut = flowAct(cut, stakeClick(cut.park)!)!
    const morning = flowMorning(cut, nightOn(cut))!
    const ran = dayOut(morning)
    const mended = morning.park.broken.filter((id) => !ran.park.broken.includes(id))
    expect(mended.length).toBeGreaterThan(0)
    const name = (id: number) => morning.park.pens.find((p) => p.id === id)!.name
    expect(ran.said?.text).toContain(`Mended: ${mended.map(name).join(', ')}.`)
    for (const id of ran.park.broken) expect(ran.said?.text.split('Mended:')[1] ?? '').not.toContain(name(id))
  })

  // Round twenty-one, stranger U (docs/play/first-half-u, frame 359): mending a pen now said "Cinder is fed ★★" on
  // one pen and "view is clear" on another, the star words, as if a need were met. A pen mended is said mended.
  it('says a pen mended now is mended, with its stars, not that it is fed or its view is clear', () => {
    let cut = playFollower(2, (g) => g.beat.kind === 'build' && g.park.project)
    for (let i = 0; i < ICE_AGE.parts.length && cut.beat.kind === 'build'; i++) cut = flowAct(cut, stakeClick(cut.park)!)!
    const morning = flowMorning(cut, nightOn(cut))!
    const rich = { ...morning, park: { ...morning.park, cashM: 1000 } }
    const row = mendOrder(rich.park).find((r) => r.need === null)
    expect(row).toBeDefined()
    const mended = flowAct(rich, { type: 'mend', id: row!.pen })!
    const pen = mended.park.pens.find((p) => p.id === row!.pen)!
    expect(mended.said?.text).toMatch(new RegExp(`^${pen.name} is mended ★+$`))
    expect(mended.said?.text).not.toMatch(/fed|view|seen/)
  })

  // R138 (2): after the last card the Ice Age goes on: its parts staked as before the cut, and when all are
  // staked and the letter's days are up, the mammoths land at a day's end, with one card that says so.
  it('stakes the rest of the Ice Age in the open park and lands the mammoths with their card', () => {
    let f = playFollower(2, (g) => g.beat.kind === 'build' && g.park.project)
    for (let i = 0; i < ICE_AGE.parts.length && f.beat.kind === 'build'; i++) f = flowAct(f, stakeClick(f.park)!)!
    f = flowMorning(f, nightOn(f))!
    f = playFollower(2, (g) => g.beat.kind === 'last', f)
    f = flowRead(f)
    expect(parkOpen(f.park)).toBe(true)
    let landed: Flow | null = null
    for (let i = 0; i < 80 && !landed; i++) {
      const p = iceAge(f.park)
      const staked = p.next !== null && p.corners.length > 0 && f.park.cashM >= ICE_AGE.stakeM ? flowAct(f, { type: 'stake', corner: p.corners[0]! }) : null
      if (staked) { f = staked; continue }
      f = dayOut(f)
      for (let k = 0; k < 100 && f.beat.kind === 'closing'; k++) f = flowTick(f, 0.25)
      if (f.beat.kind === 'landed') landed = f
    }
    expect(landed).not.toBeNull()
    expect(landed!.park.herd).not.toBeNull()
    expect(landed!.beat).toEqual({ kind: 'landed', then: { kind: 'build' } })
    expect(flowRead(landed!).beat.kind).toBe('build')
    expect(flowReplay({ seed: landed!.seed, steps: landed!.steps }).park.herd).toEqual(landed!.park.herd)
  })

  it('after a cut at the bell, the morning is the last card', () => {
    // The follower that never stakes is cut at the bell (04 8.4): its IPO verdict, read, is the cut.
    const f = playFollower(16)
    expect(f.park.over).toBe(true)
    expect(f.park.attack?.by).toBe('bell')
    const morning = flowMorning(f, nightOn(f))!
    expect(morning.beat.kind).toBe('last')
    expect(flowRead(morning).beat.kind).toBe('build')
  })
})

// The words lane's item 5 (stranger I: "not sure what the 1 star means"): a new pen never earned its first star in words.
describe('the park’s first pen', () => {
  it('is said with its star and what earns the other two; the second pen is not', () => {
    let f = flowRead(flowStart(1))
    const click = advice(f.park).click!
    f = flowAct(f, click)!
    expect(f.said?.text).toBe(FIRST_STAR(f.park.pens[0]!.name, 0))
    const next = advice(f.park).click
    const g = next && next.type === 'pen' ? flowAct(f, next) : null
    if (g) expect(g.said?.text ?? '').not.toContain('Fed and a clear view')
  })
  // Stranger Y hunted two rounds for a clear view the stars did not count yet.
  it('promises no star before the round that counts it', () => {
    expect(FIRST_STAR('Bramble', 0)).toBe('Bramble is seen ★. The next two letters bring stars for fed and a clear view.')
    expect(FIRST_STAR('Bramble', STAR_ROUND.kept)).toContain('Fed earns the second')
    expect(FIRST_STAR('Bramble', STAR_ROUND.kept)).not.toContain('Fed and a clear view earn')
    expect(FIRST_STAR('Bramble', STAR_ROUND.unspoilt)).toContain('Fed and a clear view earn the other two')
  })
})

// Stranger N (029): "What a day earned is never shown. Money jumped from $6.0M to $39.4M behind the card."
describe('a day’s line', () => {
  it('says what the day did to the money', () => {
    const f = playFollower(1, (x) => (x.said?.text ?? '').startsWith('Day 1'))
    expect(f.said?.text).toMatch(/The day (made|cost) \$\d+\.\dM\./)
  })
})

// Stranger R: the underwriters gave no stamp on day 12 with 1604 of 1500; the earlier parties stamped MET the first
// day their number was met, and he waited two empty days for the bell.
describe("the IPO's number met before its bell", () => {
  it('is stamped MET that day, once, and the card put away goes back to the build; the bell decides as before', () => {
    let found = 0
    for (let seed = 1; seed <= 12 && found < 2; seed++) {
      const at = playFollower(seed, (f) => f.beat.kind === 'verdict' && f.beat.early === true)
      if (at.beat.kind !== 'verdict' || !at.beat.early) continue
      found++
      const v = at.beat
      expect(v.round).toBe(CUT_AFTER_ROUND)
      expect(v.stamp).toBe('met')
      expect(v.counted).toBeGreaterThanOrEqual(v.demand)
      expect(at.park.day).toBeLessThan(at.park.deadline)
      expect(at.park.round).toBe(CUT_AFTER_ROUND)
      const back = flowRead(at)
      expect(back.beat.kind).toBe('build')
      // Played on to the cut: no second early stamp, and the run replays to the same place.
      const end = playFollower(seed, (f) => f.beat.kind === 'end' || (f.beat.kind === 'verdict' && f.beat.early === true), back)
      expect(end.beat.kind).toBe('end')
      expect(flowReplay({ seed, steps: end.steps }).beat.kind).toBe(end.beat.kind)
    }
    expect(found).toBeGreaterThan(0)
  })
})

// Core seventeen: on seeds 7 and 18 the follower's park stood shut through the Tourist Board's round, $72M to
// $140M in the bank, the advisor naming s.7 with no click: no free ground within reach of the path no station
// covered, and he named neither the pen to move aside nor the one to sell. Nor did he refuse the pen whose path
// made the breach when the cash left could not meet it.
describe('the advisor and the Act', () => {
  it('never names a section without the click that meets it, on a follower\'s whole game', () => {
    for (const seed of [4, 7, 18]) {
      let f = flowStart(seed as Seed)
      for (let k = 0; k < 100_000; k++) {
        if (f.beat.kind === 'build') {
          const a = advice(f.park)
          if (a.need.kind === 'section') expect({ seed, day: f.park.day, click: a.click }).toEqual(expect.objectContaining({ click: expect.anything() }))
        }
        const n = followerMove(f)
        if (!n) break
        f = n
      }
      expect(f.beat.kind).toBe('end')
    }
  }, 60_000)
})
