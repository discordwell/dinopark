/** The evening of the town's last day as the page has it (R382): its way, its people, its hours, and its card. */
import { beforeAll, describe, expect, it } from 'vitest'
import { LAST_DAY } from '../../core/data/running.ts'
import { runFor, trainAt } from '../../core/frontback/coaster.ts'
import { coasterById } from '../../core/frontback/coasterRead.ts'
import { penById, penEnds, type FbPark } from '../../core/frontback/park.ts'
import { DAY_TICKS, months } from '../../core/running/clock.ts'
import { ridesOpen } from '../../core/running/evening.ts'
import { playRunning } from '../../core/running/play.ts'
import { firstWith } from '../../core/testing/isleWith.ts'
import { enter, tickRun } from '../../core/running/step.ts'
import type { Run } from '../../core/running/state.ts'
import { lastDayPicks, lastDayView } from '../../core/view/lastDayView.ts'
import { cellCentre } from '../builder/fbScene.ts'
import { standsOpen } from './eveningCrowd.ts'
import { lastDayHtml } from './lastDayCard.ts'
import { HALF } from './walkLine.ts'
import { coatInk } from '../../assets/looks/brochure/coats.ts'
import { asItIs } from './eveningCard.ts'
import { goesWith, seenNow } from './walkPage.ts'
import { washOf } from './dusk.ts'
import { beatsOf, countOf, phraseOf, LAST_CHORD, PHRASES, type Phrase } from '../../core/data/eveningTune.ts'
import { musicOf } from './eveningMusic.ts'
import { EVENING, LAST_TRAIN, LOOKS_TO, MOUTH, eveningPace, finaleAt, isSeen, layOf, lightHour, lineFocus, lineUp, noseAt, pictureAt, ridesTick, whereNow } from './walkTime.ts'

/** A scripted zoo of a year is 20 to 50 seconds of processor, as it was in 297; on a machine with many jobs that is ten minutes by the clock (2026-12-29: red three times for nothing else). */
const PATIENCE = 900_000
let run: Run
beforeAll(() => {
  // Till the zoo is told to close, and no further: in the year after that he says goodbye to the town himself.
  run = firstWith(6, (seed) => {
    const run = playRunning(seed, 'careful', { days: 16, coasters: 'good', lines: 'good', answers: 'closed' }).run
    while (run.move && run.stage === 'closing' && run.move.month < LAST_DAY.from) tickRun(run)
    return run.stage === 'closing' && run.park.coasters?.length && run.park.pens.length > 4 ? run : null
  }, 24, 'a coaster and five animals as its last day may be asked for')
  run.park = { ...run.park, cashM: 200 }
  const { pens } = run.park
  if (!enter(run, { tick: run.tick, kind: 'lastDay', walk: pens.slice(0, 5).map((p, i) => ({ pen: p.id, float: i % 2 === 0 })), sky: [pens[0]!.id], ride: ridesOpen(run.park)[0]!.id, face: pens[1]!.id, ahead: 0 })) throw new Error('no last day')
}, PATIENCE)
const at = (t: number): Run => ({ ...run, tick: Math.floor(run.tick / DAY_TICKS) * DAY_TICKS + t })

describe('its way', () => {
  it('swings out round every platform it goes past, and nobody of the town stands on it or on a platform', () => {
    const lay = layOf(run.park, run.lastDay!)!, decks = lay.past.map((id) => cellCentre(penEnds(penById(run.park, id)!).front))
    for (const c of decks) expect(Math.min(...lay.line.dots.map((d) => Math.hypot(d.x - c.x, d.z - c.z)))).toBeGreaterThan(6)
    expect(lay.town.length).toBeGreaterThan(700)
    for (const p of lay.town) {
      expect(lay.line.off(p.x, p.z)).toBeGreaterThan(HALF)
      expect(standsOpen(run.park as FbPark, p.x, p.z)).toBe(true)
    }
  })
  it('has no lamp and nobody of the town in the face of the last of them, once it has turned to them', () => {
    const lay = layOf(run.park, run.lastDay!)!, c = lay.line.at(lay.stand), head = { x: c.x + Math.sin(LOOKS_TO) * 16, z: c.z + Math.cos(LOOKS_TO) * 16 }
    for (const p of [...lay.town, ...lay.lamps]) expect(Math.hypot(p.x - head.x, p.z - head.z)).toBeGreaterThan(3.3)
  })
  // Seen on the page, 2026-12-26: a zoo's best minute was behind the roof of a gondola's station.
  it('has the last of them stop where nothing high stands before it', () => {
    for (const seed of [11, 7]) {
      const { park } = playRunning(seed, 'optimiser', { days: 11, coasters: 'good', lines: 'good' }).run, lay = layOf(park, { on: 1000 + seed })!
      const could = lay.line.dots.some((d, i) => i * 1.5 > lay.line.long * 0.35 && i * 1.5 < lay.line.long - 40 && isSeen(park, lay.line, d))
      expect([seed, isSeen(park, lay.line, lay.line.at(lay.stand))]).toEqual([seed, could])
    }
  }, PATIENCE)
  it('has them one behind the other with room between, and the last of them alone', () => {
    const line = lineUp(run.park, run.lastDay!)
    line.slice(1).forEach((w, i) => { const before = line[i]!; expect(w.behind - w.fore - (before.behind + before.aft)).toBeGreaterThanOrEqual(i === line.length - 2 ? 30 : 12) })
    const lay = layOf(run.park, run.lastDay!)!
    expect(noseAt(lay, line, EVENING.sets).nose).toBe(0)
    expect(noseAt(lay, line, EVENING.stands).nose - line.at(-1)!.behind).toBeCloseTo(lay.stand, 6)
  })
})

describe('how it is looked at', () => {
  // Filmed 2026-12-26: the view was so far off that an animal was a tenth of the picture, and most of the way lay behind a coaster's station.
  it('comes with the first of them, waits where the way is seen while they go by, and goes with the last, never back and never faster than they', () => {
    const lay = layOf(run.park, run.lastDay!)!, of = lineUp(run.park, run.lastDay!), n = 2000, long = (EVENING.stands - EVENING.sets) / eveningPace(at(EVENING.sets))!
    let was = lineFocus(lay, of, EVENING.sets)
    expect(isSeen(run.park, lay.line, lay.line.at(lay.stage))).toBe(true)
    for (let i = 1; i <= n; i++) {
      const now = lineFocus(lay, of, EVENING.sets + (i * (EVENING.stands - EVENING.sets)) / n), speed = ((now.s - was.s) * n) / long
      expect(speed).toBeGreaterThan(-0.5)
      expect(speed).toBeLessThan(14)
      expect(now.half).toBeLessThanOrEqual(38)
      was = now
    }
    expect(was.s).toBeCloseTo(lay.stand, 0)
    expect(of.at(-1)!.long / (2 * was.half * (16 / 9))).toBeGreaterThan(0.2)
  })
  it('sees each of them go by for a good while, whole', () => {
    const lay = layOf(run.park, run.lastDay!)!, of = lineUp(run.park, run.lastDay!), long = (EVENING.stands - EVENING.sets) / eveningPace(at(EVENING.sets))!, n = 1000, seen = of.map(() => 0)
    for (let i = 0; i < n; i++) {
      const t = EVENING.sets + (i * (EVENING.stands - EVENING.sets)) / n, f = lineFocus(lay, of, t), c = lay.line.at(f.s), { nose } = noseAt(lay, of, t)
      of.forEach((w, k) => { const s = nose - w.behind, p = lay.line.at(s), right = (p.x - c.x - p.z + c.z) * Math.SQRT1_2, down = ((p.x - c.x + p.z - c.z) * Math.SQRT1_2) / 2; if (s > MOUTH && s < lay.line.long - MOUTH && Math.abs(right) < f.half * 1.5 && Math.abs(down) < f.half * 0.85 && isSeen(run.park, lay.line, p)) seen[k]! += long / n })
    }
    for (const s of seen) expect(s).toBeGreaterThan(7)
  })
})

// day-5, 2026-12-26, who followed one of his to the end: "Not seen: the 'last ride' I paid $4M for; following Moth I never noticed it, nobody told me when it went."
describe('whoever goes along with one of them', () => {
  const walkers = [{ pen: 1, is: 'in' }, { pen: 2, is: 'goes' }, { pen: 3, is: 'stands' }] as const
  it('stays with it while it walks and stands, and is given the rest of the evening', () => {
    expect([goesWith(2, walkers, null), goesWith(3, walkers, null), goesWith(3, walkers, 'stands')]).toEqual([2, 3, 3])
    expect(goesWith(1, walkers, null)).toBe('line')
    for (const begins of ['sky', 'ride', 'all'] as const) expect(goesWith(3, walkers, begins)).toBe('line')
  })
  it('looks at the evening until the one he has chosen is out of the tent', () => {
    const all = [...walkers, { pen: 4, is: 'waits' }] as const
    expect(seenNow(4, all)).toBeUndefined()
    expect(seenNow(2, all)?.pen).toBe(2)
    expect(goesWith(4, all, null)).toBe(4)
    expect(seenNow('line', all)).toBeUndefined()
  })
  it('is left where he has put the view himself', () => { expect(goesWith(null, walkers, 'ride')).toBeNull() })
})

describe('its hours', () => {
  it('goes slower while they walk, a minute or so, and then the sky and the last ride; and at no other hour', () => {
    for (const t of [months(1 / 3), EVENING.sets - 1, EVENING.over]) expect(eveningPace(at(t))).toBeNull()
    const walk = (EVENING.stands - EVENING.sets) / eveningPace(at(EVENING.sets))!, after = (EVENING.over - EVENING.stands) / eveningPace(at(EVENING.stands))!
    expect(walk).toBeGreaterThanOrEqual(45)
    expect(walk).toBeLessThanOrEqual(105)
    expect(after).toBeGreaterThan(20)
    expect(after).toBeLessThan(75)
    const parts = Array.from({ length: 60 }, (_, i) => finaleAt(run.park, run.lastDay!, EVENING.stands + ((i + 0.5) * (EVENING.over - EVENING.stands)) / 60)!.part)
    expect(parts.filter((p, i) => p !== parts[i - 1])).toEqual(['stands', 'sky', 'ride', 'all'])
  })
  it('is an evening without a walk where he has sold all of them since', () => {
    const sold: Run = { ...at(EVENING.sets + 20), park: { ...run.park, pens: run.park.pens.filter((p) => !run.lastDay!.walk.some((w) => w.pen === p.id)) } }
    expect(lineUp(sold.park, run.lastDay!)).toEqual([])
    expect(eveningPace(sold)).toBeNull()
    expect(ridesTick(sold, 0)).toBe(sold.tick)
  })
  it('has the trains run by a clock of their own, forward', () => {
    let was = -Infinity
    for (let t = EVENING.sets; t < EVENING.over; t += 0.5) { const now = ridesTick(at(Math.floor(t)), t % 1); expect(now).toBeGreaterThanOrEqual(was); was = now }
    const third = at(months(1 / 3))
    expect(ridesTick(third, 0.25)).toBe(third.tick + 0.25)
  })
  // Filmed 2026-12-26: they walked in the light of noon for forty seconds, and the rockets opened over ground as bright as they were.
  // Filmed 2026-12-26: the view went with the first train that ran, which was home half way round, and then with another somewhere else.
  it('follows one train on the last ride, from its stand once round and home', () => {
    for (const c of run.park.coasters!) {
      const own: Run = { ...run, lastDay: { ...run.lastDay!, ride: c.id } }, track = runFor(coasterById(own.park, c.id)!)!
      const goes = Array.from({ length: 400 }, (_, i) => EVENING.stands + ((i + 0.5) * (EVENING.over - EVENING.stands)) / 400).filter((t) => finaleAt(own.park, own.lastDay!, t)?.part === 'ride')
      expect(goes.length).toBeGreaterThan(20)
      const stands = goes.map((t) => trainAt(track, c.trains, LAST_TRAIN, ridesTick({ ...own, tick: at(Math.floor(t)).tick }, t % 1)).stands)
      expect(stands.filter((s) => s).length / stands.length).toBeLessThan(0.2)
      // Out of the station once, and not a second time.
      expect(stands.filter((s, i) => i > 0 && stands[i - 1] && !s).length).toBeLessThanOrEqual(1)
    }
  })
  it('is gold as they set out, without a jump, and dark enough for rockets as they go up; night only when it is over', () => {
    let was = lightHour(at(EVENING.fetched - 1), 0)
    for (let t: number = EVENING.fetched; t < EVENING.over; t++) { const now = lightHour(at(t), 0); expect(now).toBeGreaterThanOrEqual(was); expect(now - was).toBeLessThan(0.3); was = now }
    expect(washOf(lightHour(at(EVENING.sets), 0))[2]).toBeLessThan(0.75)
    const sky = Array.from({ length: 300 }, (_, i) => EVENING.stands + (i * (EVENING.over - EVENING.stands)) / 300).find((t) => finaleAt(run.park, run.lastDay!, t)?.part === 'sky')!
    expect(Math.max(...washOf(lightHour(at(Math.floor(sky)), (sky % 1) + 1)).slice(0, 2))).toBeLessThan(0.7)
    expect(lightHour(at(EVENING.over - 1), 0)).toBeLessThan(21.5)
    const later = lightHour(at(EVENING.over + 20), 0)
    expect(later > 23 || later < 3).toBe(true)
  })
})

// Heard on the tape of 2026-12-26: a tune of five seconds nine times over, and from the first rocket on nothing.
describe('its waltz', () => {
  /** Every phrase of the evening: when it begins by the page's seconds, how long it is, and what it is. */
  const played = (speed: number) => {
    const out: { t: number; seconds: number; phrase: Phrase; part: string; chord: number }[] = []
    let key = '', t = 0
    for (let k = EVENING.sets + 0.001; k < EVENING.over; ) {
      const now = at(Math.floor(k)), where = whereNow(now, k % 1)!, m = musicOf(where, speed, pictureAt(run.lastDay!))
      if (m.key !== key) { const { phrase } = phraseOf(m.count); key = m.key; expect(m.into).toBeLessThan(0.05); out.push({ t, seconds: beatsOf(phrase) * m.beat, phrase, part: where.part, chord: phrase === 'ends' || phrase === 'endsSoon' ? LAST_CHORD[phrase] * m.beat : 0 }) }
      k += (eveningPace(now)! * speed) / 100
      t += 1 / 100
    }
    return out
  }
  it.each([1, 2])('goes from the first of them to the photograph without a gap and with none cut off, at %i times the speed', (speed) => {
    const all = played(speed)
    all.slice(1).forEach((p, i) => expect(Math.abs(p.t - all[i]!.t - all[i]!.seconds)).toBeLessThan(0.12))
    expect(all.at(-1)!.chord).toBeCloseTo(pictureAt(run.lastDay!) / speed, 6)
    // No phrase twice in a row, but for the one the box plays alone.
    all.slice(1).forEach((p, i) => { if (p.part === all[i]!.part) expect(p.phrase === all[i]!.phrase && p.part !== 'stands').toBe(false) })
  })
  it('has bars that are full, and says in a number which phrase and how full', () => {
    for (const [p, { bars, tune }] of Object.entries(PHRASES)) { expect([p, tune.reduce((n, [, b]) => n + b, 0)]).toEqual([p, bars.length * 3]); for (const full of [0, 1, 2, 3] as const) expect(phraseOf(countOf(p as Phrase, full))).toEqual({ phrase: p, full }) }
  })
})

describe('its card', () => {
  const card = () => lastDayView(run, {})!
  it('shows who goes in their order, and every click is what it says', () => {
    const v = card(), html = lastDayHtml(v)
    expect(v.named).not.toBeNull()
    expect(v.same).toBe(true)
    expect(v.asked.walk.map((w) => w.pen)).toEqual(run.lastDay!.walk.map((w) => w.pen))
    const [a, b] = v.asked.walk
    expect(lastDayPicks(v, 'up', String(b!.pen)).walk.map((w) => w.pen).slice(0, 2)).toEqual([b!.pen, a!.pen])
    expect(lastDayPicks(v, 'who', String(a!.pen)).walk.map((w) => w.pen)).not.toContain(a!.pen)
    expect(lastDayPicks(v, 'how', String(a!.pen)).walk[0]!.float).toBe(!a!.float)
    const dearer = lastDayView(run, lastDayPicks(v, 'how', String(b!.pen)))!
    expect(dearer.moreM).toBeGreaterThan(0)
    expect(lastDayHtml(dearer)).toMatch(/data-action="go"[^>]*>[^<]*\$\d/)
    expect(html).not.toMatch(/undefined|NaN/)
  })
  // day-5, 2026-12-26: "The poster draws Moth violet and red though I made him white."
  it('draws the last of them on its poster in the coat it has', () => {
    const pen = run.lastDay!.walk.at(-1)!.pen, painted: Run = { ...run, park: { ...run.park, pens: run.park.pens.map((p) => (p.id === pen ? { ...p, coat: 'ash' } : p)) } }
    expect(lastDayHtml(lastDayView(painted, {})!)).toContain(coatInk.ash)
    expect(asItIs({ species: 'stegosaurus', coat: 'ash' })).not.toBe(asItIs({ species: 'stegosaurus' }))
  })
  it('leaves nothing grey without its reason', () => {
    for (const m of lastDayHtml(card()).matchAll(/<button[^>]*aria-disabled[^>]*>/g)) expect(m[0]).toMatch(/data-no="[A-Z][^"]+"|data-needs="/)
  })
})
