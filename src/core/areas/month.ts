/**
 * The clock (R254). `passDay` is the one function that moves the island's time: a day's guests, money and breakouts,
 * and at a month's end the herds, the hunters, the letters. The days that run by themselves are being built for the zoo
 * on their own branch (home/running-days); its clock calls this once a day in place of the screen's (clock in
 * src/game/areas/areasGame.ts), and nothing else here knows how long a day is.
 */
import { BREAKOUT, CLOCK, HEARTS, LATE, LETTERS, RANGE, type HeartId } from '../data/areas.ts'
import { DAY, FB_SPECIES } from '../data/frontBack.ts'
import { HUNTER } from '../data/island.ts'
import { breakoutChance } from '../frontback/day.ts'
import { reading as readSite } from '../frontback/hand.ts'
import { buildingsOf, doorOf } from '../frontback/park.ts'
import { teamSteps } from '../frontback/rules.ts'
import { createRng } from '../rng.ts'
import { namesWorn } from './acts.ts'
import { broodDay } from './hatchery.ts'
import { herdMonth, rangeLand, suggestedKeep, touching } from './range.ts'
import { readIsle, takesAt, type IsleReading } from './reading.ts'
import { groundOf } from './site.ts'
import { areaOf, withArea, type Area, type Happened, type Isle, type LetterOutcome, type Range } from './state.ts'
import { wishNow } from './wishes.ts'

export interface Passed { readonly isle: Isle; readonly happened: readonly Happened[] }

export const monthOf = (day: number): number => Math.floor(day / CLOCK.days)

/** One day of the island's life. */
export function passDay(isle: Isle): Passed {
  const happened: Happened[] = []
  const r = readIsle(isle)
  const day = isle.day + 1
  const gap = r.guests - isle.guests
  const guests = Math.abs(gap) < 0.4 ? r.guests : isle.guests + gap * CLOCK.fill
  const takesM = takesAt(r, isle.guests) / CLOCK.days, costsM = r.costsM / CLOCK.days
  let next: Isle = { ...isle, day, guests, cashM: isle.cashM + takesM - costsM, sofar: { takesM: isle.sofar.takesM + takesM, costsM: isle.sofar.costsM + costsM } }
  next = breakouts(next, happened)
  next = broods(next, r, happened)
  if (day % CLOCK.days === 0) next = monthEnd(next, happened)
  next = letters(next, happened)
  next = wishes(next, happened)
  return { isle: next, happened }
}

/** What follows from an act at once: a letter met, a wish done. The screen runs it after each click. */
export function afterAct(isle: Isle): Passed {
  const happened: Happened[] = []
  const next = wishes(isle, happened)
  return { isle: next, happened }
}

/** A pen's animal out: the zoo's chance a day, the zoo's bill for the steps the nearest team walks. */
function breakouts(isle: Isle, happened: Happened[]): Isle {
  let billM = 0
  for (const area of isle.areas) {
    const site = area.site
    if (!site.pens.length) continue
    const read = readSite(site)
    for (const p of read.pens) {
      const chance = (breakoutChance(site, p.pen.id, p.kept) * BREAKOUT.months) / CLOCK.days
      if (createRng(isle.seed).fork(`out:${area.id}:${p.pen.id}:${isle.day}`).next() >= chance) continue
      const stations = buildingsOf(site, 'station')
      const from = (stations.length ? stations : buildingsOf(site, 'lab')).map(doorOf)
      const s = teamSteps(site, from, p.pen)
      const steps = s < 0 ? DAY.unreachableSteps : s
      const bill = Math.min(DAY.billMaxM, DAY.billBaseM + DAY.billPerStepM * steps * DAY.stunStepShare) * (FB_SPECIES[p.pen.species].large ? 2 : 1)
      billM += bill
      happened.push({ kind: 'out', area: area.id, pen: p.pen.id, name: p.pen.name, species: p.pen.species, steps, billM: bill })
    }
  }
  return billM > 0 ? { ...isle, cashM: isle.cashM - billM, sofar: { ...isle.sofar, costsM: isle.sofar.costsM + billM } } : isle
}

/** Eggs laid and warmed, the young a day older. */
function broods(isle: Isle, r: IsleReading, happened: Happened[]): Isle {
  let next = isle
  for (const a of r.areas) if (a.brood) next = withArea(next, broodDay(a.area, a.brood, isle.seed, namesWorn(next), happened))
  return next
}

function monthEnd(isle: Isle, happened: Happened[]): Isle {
  let next = isle
  let paidM = 0
  for (const area of isle.areas) {
    if (!area.ranges.length) continue
    const [stepped, paid] = ranges(area, happened)
    paidM += paid
    next = withArea(next, stepped)
  }
  const takesM = next.sofar.takesM + paidM, costsM = next.sofar.costsM
  const month = monthOf(isle.day) - 1
  happened.push({ kind: 'month', month, netM: takesM - costsM })
  return { ...next, cashM: next.cashM + paidM, months: [...next.months, { month, takesM, costsM }].slice(-24), sofar: { takesM: 0, costsM: 0 } }
}

/** The ranges of an area through a month: they breed and eat, the hunters shoot, what is over a keep goes next door or is sold. */
function ranges(area: Area, happened: Happened[]): [Area, number] {
  let paidM = 0
  const rows = new Map(area.ranges.map((r) => [r.id, { ...r }]))
  const set = (id: number, change: Partial<Range>): void => { rows.set(id, { ...rows.get(id)!, ...change }) }
  for (const r of area.ranges) {
    if (!r.prey && !r.pack) continue
    const land = rangeLand(area, groundOf(area, r.id)!.cells)
    const m = herdMonth(r.prey, r.pack, land)
    if (m.born + m.young > 0) happened.push({ kind: 'born', area: area.id, range: r.id, n: m.born + m.young })
    if (m.starved > 0) happened.push({ kind: 'starved', area: area.id, range: r.id, n: m.starved, of: r.pack!.kind })
    set(r.id, { prey: r.prey && m.prey > 0 ? { kind: r.prey.kind, n: m.prey } : null, pack: r.pack && m.hunters > 0 ? { kind: r.pack.kind, n: m.hunters } : null })
  }
  const landOf = (id: number) => rangeLand(area, groundOf(area, id)!.cells)
  const keepOf = (r: Range): number => r.keep ?? Infinity
  // A breeding range sends what is over its keep into the hunted one beside it, before the guns go out.
  for (const r of [...rows.values()]) {
    if (!r.pack || r.hunted || r.pack.n <= keepOf(r)) continue
    const to = [...rows.values()].find((q) => q.id !== r.id && (!q.pack || q.pack.kind === r.pack!.kind) && q.hunted && touching(groundOf(area, r.id)!, groundOf(area, q.id)!))
    const n = r.pack.n - keepOf(r)
    if (to) {
      set(to.id, { pack: { kind: r.pack.kind, n: (to.pack?.n ?? 0) + n } })
      happened.push({ kind: 'moved', area: area.id, range: r.id, to: to.id, n })
    } else {
      const m = n * HUNTER[r.pack.kind].eggM * 0.5
      paidM += m
      happened.push({ kind: 'sold', area: area.id, range: r.id, n, paidM: m })
    }
    set(r.id, { pack: keepOf(r) > 0 ? { kind: r.pack.kind, n: keepOf(r) } : null })
  }
  for (const r of [...rows.values()]) {
    if (!r.hunted) continue
    // Hunters shoot down to the keep; with none set, to the card's suggestion.
    const keep = r.keep ?? suggestedKeep(landOf(r.id), r.prey?.kind)
    if (!r.pack || r.pack.n <= keep) continue
    const shot = Math.min(RANGE.huntersMost, r.pack.n - keep)
    const m = shot * HUNTER[r.pack.kind].killM * RANGE.killShare
    paidM += m
    set(r.id, { pack: r.pack.n > shot ? { kind: r.pack.kind, n: r.pack.n - shot } : null })
    happened.push({ kind: 'shot', area: area.id, range: r.id, n: shot, paidM: m })
  }
  return [{ ...area, ranges: area.ranges.map((r) => rows.get(r.id)!) }, paidM]
}
/** The letters (R254): met as the guests in beds reach the ask, late once, then missed; the next opens at once. */
function letters(isle: Isle, happened: Happened[]): Isle {
  const l = LETTERS[isle.letter.open]
  if (!l) return isle
  const met = Math.round(isle.guests) >= l.ask
  if (!met && isle.day < isle.letter.by) return isle
  if (!met && !isle.letter.late) {
    happened.push({ kind: 'letter', id: l.id, how: 'more', paidM: 0 })
    return { ...isle, letter: { ...isle.letter, late: true, by: isle.letter.by + LATE.months * CLOCK.days } }
  }
  const how: LetterOutcome['how'] = met ? (isle.letter.late ? 'late' : 'met') : 'missed'
  const paidM = how === 'met' ? l.paysM : how === 'late' ? l.paysM * LATE.share : 0
  happened.push({ kind: 'letter', id: l.id, how, paidM })
  const next = LETTERS[isle.letter.open + 1]
  return {
    ...isle, cashM: isle.cashM + paidM,
    letter: { open: isle.letter.open + 1, late: false, by: isle.day + (next?.months ?? 0) * CLOCK.days, decided: [...isle.letter.decided, { id: l.id, month: monthOf(isle.day), how }] },
  }
}

/** Each heart's wish, once what it asks for stands: paid, and the next one asked. */
function wishes(isle: Isle, happened: Happened[]): Isle {
  let next = isle
  for (const heart of HEARTS as readonly HeartId[]) {
    if (!areaOf(isle, heart)) continue
    // Every wish that already stands is paid at once, in the order they are asked.
    for (let w = wishNow(next, heart); w?.done; w = wishNow(next, heart)) {
      happened.push({ kind: 'wish', heart, id: w.id, paidM: w.paysM })
      next = { ...next, cashM: next.cashM + w.paysM, wishes: { ...next.wishes, [heart]: (next.wishes[heart] ?? 0) + 1 } }
    }
  }
  return next
}
