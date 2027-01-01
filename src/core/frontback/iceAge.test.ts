import { describe, expect, it } from 'vitest'
import { ADVISOR, DAY, FB_FENCE, FB_SPECIES, ICE_AGE, MAMMOTHS, MEND, NEAR_MISS, STAR_SHARE } from '../data/frontBack.ts'
import { firstWith } from '../testing/isleWith.ts'
import { referencePark, savedCut } from '../testing/referenceParks.ts'
import { act, type Action } from './actions.ts'
import { cutOf } from './cut.ts'
import { runDay } from './day.ts'
import { landsOn, nextPart, pickUpCuts, projectClosed, securityOf, stakeCorners, waitOf } from './iceAge.ts'
import { morningAfter, parkOpen } from './morning.ts'
import { KIND, W, doorOf, isLane, occupiedRoom, penEnds, squareCells, xOf, type FbPark } from './park.ts'
import { stepsFrom } from './ways.ts'
import { parkAtRound, playGame } from './play.ts'
import { PLAYER, advice, advise, mendClick, newMemo, sensibleClick, stakeClick, thriftyFollower, zonePlan } from './players.ts'
import { mendedReading, preview } from './hand.ts'
import { iceAge, mendOrder, palette } from './view.ts'
import { readPark } from './rules.ts'

const ok = (p: FbPark, a: Action): FbPark => {
  const out = act(p, a)
  if (!out.ok) throw new Error(`refused ${JSON.stringify(out.refusal)}`)
  return out.park
}
/** The optimiser's park on seed 1 when the IPO opens: ten pens, so the project is open. */
const ipo = (): FbPark => parkAtRound(1, 'optimiser', ICE_AGE.round)
/** One of his parks with room for the whole of the mammoths' ground: some have built it up by then. */
const roomy = (): FbPark => firstWith(2, (n) => { const p = parkAtRound(n, 'optimiser', ICE_AGE.round); return zonePlan(p).length === ICE_AGE.parts.length ? p : null })
/** Stakes parts where the advisor would until the cut comes; the parks before and at the cut. */
function stakeToCut(p: FbPark): { before: FbPark; at: FbPark } {
  for (;;) {
    const a = stakeClick(p)
    if (!a) throw new Error('no part fits')
    const next = ok(p, a)
    if (next.attack) return { before: p, at: next }
    p = next
  }
}
const withTable = <T>(patch: Partial<Record<keyof typeof ICE_AGE, unknown>>, f: () => T): T => {
  const saved = { ...ICE_AGE }
  Object.assign(ICE_AGE, patch)
  try { return f() } finally { Object.assign(ICE_AGE, saved) }
}

describe('the Ice Age project (04 8.1)', () => {
  it('opens in the IPO round once the park has six pens, and not before', () => {
    const before = parkAtRound(1, 'optimiser', ICE_AGE.round - 1)
    expect(before.project).toBe(false)
    expect(act(before, { type: 'stake', corner: 0 })).toMatchObject({ ok: false, refusal: { code: 'not-yet', round: ICE_AGE.round } })
    const p = ipo()
    expect(p.pens.length).toBeGreaterThanOrEqual(ICE_AGE.pens)
    expect(p.project).toBe(true)
    expect(nextPart(p)).toBe(ICE_AGE.parts[0])
  })

  it('stakes its parts in order as plots no way crosses and nothing stands on', () => {
    const p = ipo()
    const a = stakeClick(p)!
    const after = ok(p, a)
    expect(after.plots).toEqual([{ id: p.nextId, part: 0, corner: (a as { corner: number }).corner, side: ICE_AGE.parts[0], day: p.day + 1 }])
    expect(after.cashM).toBeCloseTo(p.cashM - ICE_AGE.stakeM)
    for (const c of squareCells(after.plots[0]!.corner, after.plots[0]!.side)!) expect(after.kind[c]).toBe(KIND.plot)
    expect(act(after, a)).toMatchObject({ ok: false, refusal: { code: 'occupied' } })
  })
})

describe('one zone (R128 (1))', () => {
  const touching = (park: FbPark, corner: number): boolean => {
    const side = nextPart(park)!
    return (squareCells(corner, side) ?? []).some((c) => [c - 1, c + 1, c - W, c + W].some((n) => n >= 0 && n < park.kind.length && Math.abs(xOf(n) - xOf(c)) <= 1 && park.kind[n] === KIND.plot))
  }

  it('takes a later part only where it shares an edge with a part staked, and refuses one apart as off the site', () => {
    const first = ok(ipo(), stakeClick(ipo())!)
    const corners = stakeCorners(first)
    expect(corners.length).toBeGreaterThan(0)
    for (const c of corners) expect(touching(first, c)).toBe(true)
    // A part the rule alone refuses: free project ground, away from the zone.
    const side = nextPart(first)!
    const apart = Array.from({ length: first.kind.length }, (_, c) => c).find((c) => !touching(first, c) && withTable({ oneZone: false }, () => act(first, { type: 'stake', corner: c }).ok))
    expect(apart).toBeDefined()
    expect(act(first, { type: 'stake', corner: apart! })).toEqual({ ok: false, refusal: { code: 'off-site' } })
    expect(iceAge(first).corners).toEqual(corners)
    expect(squareCells(corners[0]!, side)).not.toBeNull()
  })

  it('is staked by the scripted players as one place: every part joined to the first', () => {
    for (const player of ['follower', 'optimiser', 'careful'] as const) {
      const cut = playGame(1, player).park
      const plots = new Set(cut.plots.flatMap((x) => squareCells(x.corner, x.side)!))
      const seen = new Set([...plots].slice(0, 1))
      for (const c of seen) for (const n of [c - 1, c + 1, c - W, c + W]) if (plots.has(n) && Math.abs(xOf(n) - xOf(c)) <= 1) seen.add(n)
      expect(seen.size, player).toBe(plots.size)
    }
  })

  it('has the players keep the ground they mean for it: no pen or building stands on a planned part', () => {
    const p = roomy()
    const plan = zonePlan(p)
    expect(plan.length).toBe(ICE_AGE.parts.length)
    let park = p
    const memo = newMemo()
    for (let n = 0; n < 12; n++) {
      const a = PLAYER.optimiser(park, memo)
      if (!a || a.type === 'stake') break
      // The plan is the park's: a way laid across it or a sale that frees better ground moves it, so each
      // click is held to the ground planned when it is made (core ten: seed 1's T-rex lane crossed it).
      const planned = new Set(zonePlan(park).flatMap((c, i) => squareCells(c, ICE_AGE.parts[i]!)!))
      const next = ok(park, a)
      // The ways the rules lay may cross it; what the player stands is kept off it.
      for (const c of planned) if (next.kind[c] !== park.kind[c]) expect([KIND.pen, KIND.building]).not.toContain(next.kind[c])
      park = next
    }
    expect(park.pens.length).toBeGreaterThan(p.pens.length)
  })
})

describe("the advisor's pace on the project (round four, step 4)", () => {
  it('names no more than ADVISOR.partsADay parts on one day (the follower staked every part up to the cut in one breath)', () => {
    const perDay = new Map<number, number>()
    playGame(1, 'follower', (before, a) => { if (a.type === 'stake') perDay.set(before.day + 1, (perDay.get(before.day + 1) ?? 0) + 1) })
    expect(perDay.size).toBeGreaterThan(0)
    for (const n of perDay.values()) expect(n).toBeLessThanOrEqual(ADVISOR.partsADay)
  })
})

describe('the cut inside it (04 8.2 to 8.4)', () => {
  it('is the click that would place the Nth part, N = 3 plus one for each kind of security done well', () => {
    const p = ipo()
    const n = waitOf(p)
    expect(n).toBe(ICE_AGE.wait + securityOf(p).length)
    const { before, at } = stakeToCut(p)
    expect(before.plots.length).toBe(n - 1)
    expect(at.plots.length).toBe(n)
    expect(at.attack).toMatchObject({ by: 'part', round: ICE_AGE.round, day: p.day + 1, parts: n, wait: n, pens: p.pens.length, ending: null })
    // The build waits for the night; no day runs before the morning.
    expect(act(at, stakeClick(before)!)).toMatchObject({ ok: false, refusal: { code: 'over' } })
    expect(() => runDay(at)).toThrow()
  })

  it('comes later when the security is better: the animals wait', () => {
    const p = ipo()
    const plain = waitOf(p)
    // Every hunter behind a moat is one of the four.
    let moated = p
    for (const pen of p.pens) if (pen.fence !== 'moat' && /raptor|dilopho|tyranno/.test(pen.species)) moated = ok({ ...moated, cashM: 999 }, { type: 'fence', id: pen.id, fence: 'moat' })
    expect(securityOf(moated)).toContain('moats')
    expect(waitOf(moated)).toBeGreaterThan(plain)
    expect(stakeToCut(moated).at.plots.length).toBeGreaterThan(stakeToCut(p).at.plots.length)
  })

  it('is moved by its one table', () => {
    const p = ipo()
    const later = withTable({ wait: ICE_AGE.wait + 1 }, () => stakeToCut(p).at.plots.length)
    expect(later).toBe(stakeToCut(p).at.plots.length + 1)
  })

  it('comes at the first part picked up on the round\'s last day, and picking up before then changes nothing', () => {
    const p = ipo()
    expect(pickUpCuts(p)).toBe(p.day + 1 >= p.deadline)
    const early = { ...p, deadline: p.day + 3 }
    expect(ok(early, { type: 'pickUp' })).toBe(early)
    const last = { ...p, deadline: p.day + 1 }
    const cut = ok(last, { type: 'pickUp' })
    expect(cut.attack).toMatchObject({ by: 'pickUp', parts: 0, ending: null })
  })

  it('comes at the bell for a player who never picks up a part on the last day', () => {
    let p = ipo()
    for (let d = 0; d < 9 && !p.over; d++) p = runDay(p).park
    expect(p.over).toBe(true)
    expect(p.attack).toMatchObject({ by: 'bell', day: p.day, ending: null })
  })

  it('gives the night the park as it stood at that click, the staked part included', () => {
    const { at } = stakeToCut(ipo())
    const cut = cutOf(at)
    expect(cut.plots.map((x) => x.part)).toEqual(at.plots.map((x) => x.part))
    expect(cut.plots.at(-1)!.cells.length).toBe(ICE_AGE.parts[at.plots.length - 1]! ** 2)
    expect(cut.attack).toEqual(at.attack)
    expect(JSON.parse(JSON.stringify(cut))).toEqual(cut)
  })
})

describe('what the night reads once the Act is built (step 4)', () => {
  it('gives the control room, every station, the armoury and the shelter, each with its door beside its own place', () => {
    // The follower's park on seed 1 at its cut has a tyrannosaur, so an armoury (s.11).
    const at = playGame(1, 'follower').park
    expect(at.attack).not.toBeNull()
    const cut = cutOf(at)
    const kinds = cut.buildings.map((b) => b.kind)
    for (const k of ['control', 'station', 'shelter'] as const) expect(kinds).toContain(k)
    expect(cut.buildings.some((b) => b.kind === 'station' && b.armoury && b.weapons >= 3)).toBe(true)
    expect(cut.buildings.filter((b) => b.occupied).map((b) => b.kind)).toEqual(['control'])
    const W = cut.width
    for (const b of cut.buildings) {
      expect(b.cells).toHaveLength(4)
      expect(b.cells).not.toContain(b.door)
      expect(b.cells.some((c) => Math.abs((c % W) - (b.door % W)) + Math.abs(Math.floor(c / W) - Math.floor(b.door / W)) === 1)).toBe(true)
    }
  })
})

describe('the morning after (04 8.5)', () => {
  const night = (at: FbPark) => morningAfter(at, {
    ending: 'contain',
    broken: at.pens.slice(0, 3).map((p) => p.id),
    fallen: [{ name: 'Ruiz', building: at.buildings.find((b) => b.kind === 'station')!.id }, { name: 'Okafor', building: -1 }],
  })

  it('is the same park on the same day: broken pens have no stars, the lost are named at their stations', () => {
    const { at } = stakeToCut(ipo())
    const m = night(at)
    expect(m.day).toBe(at.day)
    expect(m.deadline).toBe(Math.max(at.deadline, at.day + ICE_AGE.morningDays))
    expect(m.attack).toMatchObject({ ending: 'contain' })
    const r = readPark(m)
    for (const id of m.broken) expect(r.pens.find((x) => x.pen.id === id)).toMatchObject({ broken: true, stars: 0, guests: 0 })
    expect(m.fallen).toEqual([
      { name: 'Ruiz', building: at.buildings.find((b) => b.kind === 'station')!.id },
      { name: 'Okafor', building: occupiedRoom(at).id },
    ])
    expect(cutOf(m).buildings.find((b) => b.id === occupiedRoom(at).id)!.fallen).toEqual(['Okafor'])
    // The build goes on: the project's next part can be staked, and the day runs.
    expect(act(m, { type: 'pickUp' }).ok).toBe(true)
  })

  const allBroken = (at: FbPark): FbPark => morningAfter(at, { ending: 'contain', broken: at.pens.map((p) => p.id), fallen: [] })
  const yardsOf = (p: FbPark): number => p.buildings.filter((b) => b.kind === 'lab' || b.kind === 'yard').length

  it('mends one broken pen per keeper yard at a day\'s end, the nearest first, not every pen at once (R136 (1); stranger L: "It was a wait")', () => {
    const m = allBroken(stakeToCut(ipo()).at)
    const rows = mendOrder(m)
    expect(rows.map((r) => r.pen)).toEqual(m.broken)
    // More broken pens than yards: the first day's end cannot mend them all, as it did for the stranger.
    expect(m.broken.length).toBeGreaterThan(yardsOf(m))
    const firstDay = rows.filter((r) => r.days === 1).map((r) => r.pen)
    expect(firstDay.length).toBeGreaterThan(0)
    expect(firstDay.length).toBeLessThanOrEqual(yardsOf(m))
    for (let d = 1; d <= 6; d++) expect(rows.filter((r) => r.days === d).length).toBeLessThanOrEqual(yardsOf(m))
    expect(rows.some((r) => r.days !== null && r.days > 1)).toBe(true)
    // The day's end mends exactly the pens whose turn was 1, and every other pen's turn comes a day nearer.
    const ran = runDay(m)
    expect(ran.report.mended).toEqual(firstDay)
    expect(ran.park.broken).toEqual(m.broken.filter((id) => !firstDay.includes(id)))
    const next = new Map(mendOrder(ran.park).map((r) => [r.pen, r.days]))
    for (const r of rows) if (r.days !== null && r.days > 1) expect(next.get(r.pen)).toBe(r.days - 1)
    // Nearest first: the pen nearest any yard by lane steps mends on the first day.
    const reach = (penId: number): number => {
      const pen = m.pens.find((p) => p.id === penId)!
      const yards = m.buildings.filter((b) => b.kind === 'lab' || b.kind === 'yard')
      return Math.min(...yards.map((y) => { const s = stepsFrom(m, [doorOf(y)], isLane)[penEnds(pen).back]!; return s < 0 ? Infinity : s }))
    }
    const nearest = [...m.broken].sort((a, b) => reach(a) - reach(b) || a - b)[0]!
    expect(firstDay).toContain(nearest)
  })

  it('gives a broken pen that is not seen its need and no turn, and mends it by turns once it is seen (R136 (1), 04 8.5)', () => {
    const m = allBroken(playGame(1, 'follower').park)
    const pen = readPark(m).pens.find((p) => p.broken && p.seen)!.pen
    const kind = m.kind.slice()
    kind[penEnds(pen).front] = KIND.free
    const cutOff = { ...m, kind }
    expect(mendOrder(cutOff).find((r) => r.pen === pen.id)).toMatchObject({ days: null, need: 'path' })
    expect(runDay(cutOff).park.broken).toContain(pen.id)
    expect(act(cutOff, { type: 'mend', id: pen.id })).toMatchObject({ ok: false, refusal: { code: 'lacks', lack: 'path' } })
  })

  it('mends a broken pen now for a share of what its animal and fence cost, and refuses with a reason (R136 (2))', () => {
    const m = { ...allBroken(stakeToCut(ipo()).at), cashM: 100 }
    const row = mendOrder(m).find((r) => r.need === null)!
    const pen = m.pens.find((p) => p.id === row.pen)!
    expect(row.priceM).toBeCloseTo(MEND.share * (FB_SPECIES[pen.species].priceM + FB_FENCE[pen.fence].priceM))
    const p = preview(m, { type: 'mend', id: pen.id })
    expect(p).toMatchObject({ ok: true, priceM: row.priceM })
    expect(p.ok && p.guestsDelta).toBeGreaterThan(0)
    const out = act(m, { type: 'mend', id: pen.id })
    expect(out).toMatchObject({ ok: true, priceM: row.priceM })
    const after = (out as { park: FbPark }).park
    expect(after.broken).not.toContain(pen.id)
    expect(after.cashM).toBeCloseTo(m.cashM - row.priceM)
    // The queue moves up: no row's turn comes later than it was.
    const was = new Map(mendOrder(m).map((r) => [r.pen, r.days]))
    for (const r of mendOrder(after)) if (r.days !== null) expect(r.days).toBeLessThanOrEqual(was.get(r.pen)!)
    expect(act(after, { type: 'mend', id: pen.id })).toMatchObject({ ok: false, refusal: { code: 'not-broken' } })
    expect(act(m, { type: 'mend', id: 9999 })).toMatchObject({ ok: false, refusal: { code: 'unknown' } })
    expect(act({ ...m, cashM: 0 }, { type: 'mend', id: pen.id })).toMatchObject({ ok: false, refusal: { code: 'cash' } })
  })

  it('has the advisor name a mend when the bell needs it, the pen that draws most first, and the thrifty follower never pay (R136 (3))', () => {
    const m = { ...allBroken(stakeToCut(ipo()).at), cashM: 100 }
    const a = advice(m)
    expect(a.need.kind).toBe('mend')
    const late = mendOrder(m).filter((r) => r.days !== null && r.days >= m.deadline - m.day).map((r) => r.pen)
    const draw = (id: number): number => mendedReading(m).pens.find((p) => p.pen.id === id)!.guests
    expect(late).toContain((a.need as { pen: number }).pen)
    for (const id of late) expect(draw((a.need as { pen: number }).pen)).toBeGreaterThanOrEqual(draw(id))
    expect(a.click).toEqual({ type: 'mend', id: (a.need as { pen: number }).pen })
    expect(advice(m, false).need.kind).not.toBe('mend')
    expect(thriftyFollower(m, newMemo())?.type).not.toBe('mend')
    // With nothing broken there is nothing to name.
    expect(mendClick({ ...m, broken: [] })).toBeNull()
  })

  it('puts the bell two days ahead when the cut came nearer it than that (R128 (2)), and decides a day late no sooner', () => {
    const { at } = stakeToCut(ipo())
    const last = { ...at, deadline: at.day + 1 }
    const m = morningAfter(last, { ending: 'contain', broken: last.pens.map((p) => p.id), fallen: [] })
    expect(m.deadline).toBe(at.day + ICE_AGE.morningDays)
    const day1 = runDay(m)
    expect(day1.report.verdict).toBe('running')
    // A cut in the day late of a near miss: the verdict waits for the moved bell too.
    const late = morningAfter({ ...last, late: true }, { ending: 'contain', broken: last.pens.map((p) => p.id), fallen: [] })
    expect(runDay(late).report.verdict).toBe('running')
    expect(runDay(runDay(late).park).report.verdict).not.toBe('running')
  })

  it('has the advisor count a pen that mends by itself as mended, and name no new animal while one mends (R128 (3): the follower bought a gallimimus at once on seed 1)', () => {
    const cut = playGame(1, 'follower').park
    const m = morningAfter(cut, { ending: 'contain', broken: cut.pens.map((p) => p.id), fallen: [] })
    expect(readPark(m).counted).toBe(0)
    expect(mendedReading(m).counted).toBeGreaterThan(0)
    expect(advise(m).kind).not.toBe('animal')
    expect(advise(m).kind).not.toBe('no-room')
    // A broken pen that lacks its keeper is his first need, with the yard that keeps it (found by
    // playing: read by stars, a yard never fed a broken pen, so the need had no click).
    let starved: FbPark | null = null
    for (const yard of m.buildings.filter((b) => b.kind === 'yard')) {
      for (let c = 0; c < m.kind.length && !starved; c++) {
        const o = act({ ...m, cashM: 1000 }, { type: 'move', id: yard.id, corner: c, turn: 'east' })
        // One that something feeds again: of the yard's first place on this site nothing does.
        if (o.ok && readPark(o.park).pens.some((p) => p.broken && p.lack === 'bowl') && advise({ ...o.park, cashM: 40 }).kind === 'bowl') starved = { ...o.park, cashM: 40 }
      }
    }
    const lacking = readPark(starved!).pens.filter((p) => p.broken && p.lack === 'bowl').map((p) => p.pen.id)
    const a = advice(starved!)
    expect(a.need.kind).toBe('bowl')
    expect(lacking).toContain((a.need as { pen: number }).pen)
    expect(preview(starved!, a.click!)).toMatchObject({ ok: true, feeds: expect.arrayContaining([(a.need as { pen: number }).pen]) })
  })

  it('names a broken pen with no path to its front first, with a move that gives it one (builder, round fourteen (b))', () => {
    const cut = playGame(1, 'follower').park
    const m = morningAfter(cut, { ending: 'contain', broken: cut.pens.map((p) => p.id), fallen: [] })
    // Cut one broken pen's front off the path: its sign lacks the path, and the advisor names it.
    const pen = readPark(m).pens.find((p) => p.broken && p.seen)!.pen
    const kind = m.kind.slice()
    kind[penEnds(pen).front] = KIND.free
    const cutOff = { ...m, kind, cashM: 200 }
    expect(readPark(cutOff).pens.find((p) => p.pen.id === pen.id)!.lack).toBe('path')
    const a = advice(cutOff)
    expect(a.need).toEqual({ kind: 'path', pen: pen.id })
    expect(a.click).toMatchObject({ type: 'move', id: pen.id })
    expect(readPark(ok(cutOff, a.click!)).pens.find((p) => p.pen.id === pen.id)!.seen).toBe(true)
  })

  it('stays open to build in after the night, even when the cut came at the bell (builder, round fourteen (a))', () => {
    let p = ipo()
    for (let d = 0; d < 9 && !p.over; d++) p = runDay(p).park
    expect(p.over).toBe(true)
    expect(act(p, { type: 'pickUp' })).toMatchObject({ ok: false, refusal: { code: 'over' } })
    const m = morningAfter(p, { ending: 'escape', broken: [], fallen: [] })
    expect(act(m, { type: 'pickUp' }).ok).toBe(true)
    expect(act({ ...m, attack: null }, { type: 'pickUp' })).toMatchObject({ ok: false, refusal: { code: 'over' } })
  })

  it('runs days in the open park with guests and income and no verdict, keeps its best day, and mends there by turns (R138 (1), R136 replacing R133; stranger L: "no day button, no income")', () => {
    let p = ipo()
    for (let d = 0; d < 9 && !p.over; d++) p = runDay(p).park
    expect(p.over).toBe(true)
    const open = morningAfter(p, { ending: 'contain', broken: p.pens.map((x) => x.id), fallen: [] })
    expect(parkOpen(open)).toBe(true)
    // No click mends: a rename leaves the broken list as it was (R133 is gone).
    expect(ok(open, { type: 'rename', id: open.broken[0]!, name: 'Mend' }).broken).toEqual(open.broken)
    const ran = runDay(open)
    expect(ran.report.verdict).toBe('running')
    expect(ran.report.takingsM).toBeCloseTo(readPark(open).guests * DAY.ticketM)
    expect(ran.park.cashM).toBeCloseTo(open.cashM + ran.report.takingsM - ran.report.upkeepM - ran.report.breakouts.reduce((n, b) => n + b.billM, 0))
    expect(ran.park.day).toBe(open.day + 1)
    expect(ran.park.round).toBe(open.round)
    expect(ran.park.record).toEqual(open.record)
    expect(ran.report.mended).toEqual(mendOrder(open).filter((r) => r.days === 1).map((r) => r.pen))
    expect(ran.report.mended.length).toBeGreaterThan(0)
    expect(ran.park.broken.length).toBe(open.broken.length - ran.report.mended.length)
    // The best day: the most guests of any day of the run, kept as the park mends.
    let q = ran.park
    for (let d = 0; d < 8; d++) q = runDay(q).park
    expect(q.broken).toEqual([])
    expect(q.best!.guests).toBe(readPark(q).guests)
    expect(q.best!.guests).toBeGreaterThan(ran.report.guests)
    // No day runs at a bell no night has followed.
    expect(() => runDay(p)).toThrow()
  })

  it("says what a near miss passed on and opened, on sprawling's morning as stranger L met it (1484 of 1500, \"2 more columns are ours\" that were not)", () => {
    // The park the stranger met: sprawling before core round nine made the test parks late parks.
    const cut = savedCut('sprawling')
    // Every pen mended, as the morning was before R136: the stranger's day 8 and day 9.
    let p: FbPark = { ...morningAfter(cut, { ending: 'contain', broken: [], fallen: [] }), cashM: 0.8 }
    let r = runDay(p)
    while (!r.report.late) { p = r.park; r = runDay(p) }
    expect(r.report.nearMiss).toEqual({ counted: 1484, demand: 1500, feeM: NEAR_MISS.feeM, columns: 0 })
    // "Every new pen I tried showed fewer guests": not stuck by the rules (04 9). The land by Sprout takes
    // pens that gain; only those whose lane passes Sprout's viewing spot lose, and the hand names Sprout.
    const click = sensibleClick(r.park)!
    const shown = preview(r.park, click)
    expect(shown.ok && shown.guestsDelta).toBeGreaterThan(0)
    expect(shown.ok && shown.priceM).toBeLessThanOrEqual(r.park.cashM)
    const met = runDay(r.park)
    expect(met.report).toMatchObject({ verdict: 'met', nearMiss: { counted: 1484, demand: 1500, feeM: NEAR_MISS.feeM } })
  })

  it('goes on with the Ice Age after the night, with no second cut, and lands the mammoths when every part is staked and ten days have passed since the letter (R138 (2))', () => {
    let p = roomy()
    const letter = p.letter!
    expect(letter).toBe(p.day + 1)
    for (let d = 0; d < 9 && !p.over; d++) p = runDay(p).park
    let open = { ...morningAfter(p, { ending: 'contain', broken: [], fallen: [] }), cashM: 100 }
    expect(open.attack!.by).toBe('bell')
    expect(iceAge(open).landsOn).toBeNull()
    while (nextPart(open) !== null) {
      const a = stakeClick(open)
      expect(a).not.toBeNull()
      open = ok(open, a!)
      // No cut can come twice: the attack is the bell's still.
      expect(open.attack!.by).toBe('bell')
    }
    expect(act(open, { type: 'stake', corner: 0 })).toMatchObject({ ok: false })
    const on = iceAge(open).landsOn!
    expect(on).toBe(Math.max(open.day + 1, letter + ICE_AGE.landDays - 1))
    let q = open
    while (q.day + 1 < on) {
      const r = runDay(q)
      expect(r.report.landed).toBe(false)
      q = r.park
    }
    const before = readPark(q).guests
    const r = runDay(q)
    expect(r.report.landed).toBe(true)
    const herd = r.park.herd!
    expect(herd.day).toBe(on)
    expect(iceAge(r.park)).toMatchObject({ landed: true, landsOn: null })
    // The ground is one pen's: every staked cell, owned by the herd, no other pen's.
    expect(herd.cells.length).toBe(ICE_AGE.parts.reduce((n, s) => n + s * s, 0))
    for (const c of herd.cells) expect([r.park.kind[c], r.park.owner[c]]).toEqual([KIND.pen, herd.id])
    // Its stars follow a pen's rules, and it draws by them.
    const reading = readPark(r.park)
    expect(reading.herd!.seen).toBe(herd.front >= 0)
    expect(reading.herd!.guests).toBe(Math.round(MAMMOTHS.crowd * STAR_SHARE[reading.herd!.stars]))
    expect(reading.guests).toBe(before + reading.herd!.guests)
    // Never in the palette.
    expect(palette(r.park).some((e) => JSON.stringify(e).includes('mammoth'))).toBe(false)
    // A sale that prunes ways keeps the mammoths' path and lane.
    const sold = ok(r.park, { type: 'sell', id: r.park.pens[0]!.id })
    expect(readPark(sold).herd!.seen).toBe(reading.herd!.seen)
    expect(readPark(sold).herd!.kept).toBe(reading.herd!.kept)
  })

  // Core round nine: the test parks own their night's raptors on open ground (06 section 5 item 1). Their
  // morning counts a ground as a pen: its fence broken when its animals were out, its dead gone from its head.
  it("counts a ground's broken fence and its dead as a pen's, and mends the fence by a pen's needs or now", () => {
    const { park: cut } = referencePark('compact')
    const safari = cut.grounds.find((g) => g.use === 'safari')!
    const hunt = cut.grounds.find((g) => g.use === 'hunt')!
    const m = morningAfter(cut, { ending: 'contain', broken: [safari.id, hunt.id, 999], fallen: [], dead: [{ home: safari.id, count: 5 }, { home: hunt.id, count: 20 }] })
    expect(m.broken).toEqual([safari.id, hunt.id].sort((a, b) => a - b))
    expect(m.grounds.find((g) => g.id === safari.id)!.head).toBe(safari.head - 5)
    expect(m.grounds.find((g) => g.id === hunt.id)!.head).toBe(0)
    // A save from before the dead were counted keeps every head.
    expect(morningAfter(cut, { ending: 'contain', broken: [], fallen: [] }).grounds).toEqual(cut.grounds)
    // Its mending row: no keeper reaches a test park's ground (no lane is laid to it), so the bowl shows first.
    const rows = mendOrder(m)
    expect(rows.map((r) => r.pen)).toEqual(m.broken)
    for (const r of rows) expect(r.need === 'bowl' || r.need === 'path').toBe(true)
    expect(act(m, { type: 'mend', id: safari.id })).toMatchObject({ ok: false, refusal: { code: 'lacks' } })
    const day = runDay({ ...m, attack: { ...m.attack!, ending: 'contain' } })
    expect(day.park.broken).toEqual(m.broken)
    // Fed (its keeper gate at the lab's door, the first yard), it mends now for a pen's price, or at a day's end.
    const lab = doorOf(m.buildings.find((b) => b.kind === 'lab')!)
    const fed: FbPark = { ...m, cashM: 100, grounds: m.grounds.map((g) => (g.id === safari.id ? { ...g, back: lab } : g)) }
    expect(mendOrder(fed).find((r) => r.pen === safari.id)).toEqual({ pen: safari.id, days: 1, need: null, priceM: MEND.share * (FB_SPECIES.velociraptor.priceM + FB_FENCE.wire.priceM) })
    const now = act(fed, { type: 'mend', id: safari.id })
    expect(now).toMatchObject({ ok: true, priceM: MEND.share * (FB_SPECIES.velociraptor.priceM + FB_FENCE.wire.priceM) })
    expect(now.ok && now.park.broken).toEqual([hunt.id])
    expect(runDay(fed).park.broken).toEqual([hunt.id])
  })

  it('a sold broken pen leaves the broken list, and no scripted player sells a pen only for being broken (found by playing: the optimiser sold all nine)', () => {
    const allBroken = (park: FbPark) => ({ ending: 'contain' as const, broken: park.pens.map((p) => p.id), fallen: [] })
    const sold: number[] = []
    const g = playGame(1, 'optimiser', (before, a) => { if (a.type === 'sell' && before.broken.includes(a.id)) sold.push(a.id) }, { night: allBroken })
    expect(sold).toEqual([])
    expect(g.park.broken.every((id) => g.park.pens.some((p) => p.id === id))).toBe(true)
    const m = night(stakeToCut(ipo()).at)
    const s = ok(m, { type: 'sell', id: m.broken[0]! })
    expect(s.broken).not.toContain(m.broken[0])
  })
})

describe("the mammoths' ground can always be finished (R142)", () => {
  /** The open park after the night on `seed`, with cash to stake every part (as the landing test above). */
  const openPark = (seed: number): FbPark => {
    let p = parkAtRound(seed, 'optimiser', ICE_AGE.round)
    for (let d = 0; d < 9 && !p.over; d++) p = runDay(p).park
    return { ...morningAfter(p, { ending: 'contain', broken: [], fallen: [] }), cashM: 100 }
  }
  /** A player who walls the ground in if he can: each part where it leaves the next the fewest places. */
  const wallIn = (start: FbPark): FbPark => {
    let p = start
    while (nextPart(p) !== null && stakeCorners(p).length) {
      let worst = -1, fewest = Infinity
      for (const c of stakeCorners(p)) {
        const q = ok(p, { type: 'stake', corner: c })
        const n = nextPart(q) === null ? Infinity : stakeCorners(q).length
        if (worst < 0 || n < fewest) { fewest = n; worst = c }
      }
      p = ok(p, { type: 'stake', corner: worst })
    }
    return p
  }
  /** Runs days until the mammoths land; the park they landed on. */
  const toLanding = (p: FbPark): FbPark => {
    const on = landsOn(p)!
    expect(on).not.toBeNull()
    for (;;) {
      const r = runDay(p)
      if (r.report.landed) { expect(r.park.herd!.day).toBe(on); return r.park }
      expect(p.day + 1).toBeLessThan(on)
      p = r.park
    }
  }

  // The builder's round sixteen (docs/play/builder/16-morning/21-no-room-last-part.jpg): two parts staked by
  // hand beside the ground ran it into the site's edge, and the last part had no place: "No room beside
  // the mammoths' ground", with nothing there to move. On seeds 2, 4 and 5 the same player walled it in at
  // two or three parts.
  // Seed 5 left the list in core round eleven: its optimiser bought R148's first plot and filled it, and his IPO park has
  // no room for seven parts by any order (the roomiest player stakes six), so R142 refuses nothing there. Seed 6 stands in.
  // Seed 1 left it as the ways the game lays began to go over a staff path straight and not along it (2026-12-31): the same. Seed 7 stands in.
  it.each([2, 3, 4, 6, 7])('refuses a part after which the ground could not be finished, so a player who walls it in if he can still lands seven (seed %i)', (seed) => {
    const open = openPark(seed)
    const done = wallIn(open)
    expect(done.plots.length).toBe(ICE_AGE.parts.length)
    expect(projectClosed(done)).toBe(false)
    expect(toLanding(done).herd!.cells.length).toBe(ICE_AGE.parts.reduce((n, s) => n + s * s, 0))
  })

  it("refuses with a ticket of its own, and the hand's corners are the ones it takes", () => {
    // Seed 2's open park: the first part by the west edge, where the walling player put it before R142, walls the ground in.
    const p = openPark(2)
    const standing = Array.from({ length: p.kind.length }, (_, c) => c).filter((c) => withTable({ finishTries: 0 }, () => act(p, { type: 'stake', corner: c }).ok))
    const allowed = new Set(stakeCorners(p))
    const walls = standing.filter((c) => !allowed.has(c))
    expect(walls).toContain(14 * W)
    for (const c of walls) expect(act(p, { type: 'stake', corner: c })).toEqual({ ok: false, refusal: { code: 'walls-in' } })
    for (const c of allowed) expect(act(p, { type: 'stake', corner: c }).ok).toBe(true)
  })

  it('closes a ground walled in all the same (an old save) with the parts staked: one mammoth a part, landing on its day, drawing its share', () => {
    // The search off (finishTries 0) is the rule as it was before R142: the same player walls seed 2 in.
    const walled = withTable({ finishTries: 0 }, () => wallIn(openPark(2)))
    const k = walled.plots.length
    expect(k).toBeLessThan(ICE_AGE.parts.length)
    expect(stakeCorners(walled)).toEqual([])
    expect(projectClosed(walled)).toBe(true)
    expect(iceAge(walled)).toMatchObject({ closed: true, landsOn: Math.max(walled.day + 1, walled.letter! + ICE_AGE.landDays - 1) })
    const landed = toLanding(walled)
    expect(landed.herd!.cells.length).toBe(walled.plots.reduce((n, p) => n + p.side * p.side, 0))
    const herd = readPark(landed).herd!
    expect(herd.guests).toBe(Math.round(MAMMOTHS.crowd * (k / ICE_AGE.parts.length) * STAR_SHARE[herd.stars]))
    expect(iceAge(landed)).toMatchObject({ landed: true, landsOn: null })
  })

  it('changes nothing before the cut: a project with no place left before the night stays open, the cut still to come', () => {
    const p = ipo()
    expect(p.attack).toBeNull()
    expect(projectClosed({ ...p, plots: [{ id: -1, part: 0, corner: 0, side: 3, day: p.day }], kind: p.kind.map(() => KIND.building) as unknown as Uint8Array })).toBe(false)
  })
})
