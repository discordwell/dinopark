/**
 * The island's guests on their feet (R272): each area runs as the zoo ran (src/core/running): its guests set out one party
 * after another from the nearest beds, or from the road, walk the paths to what they came for, stand at its rail or go off in a
 * jeep or a saddle, pay for it there, look at what else is near while their legs last, and go home. What an
 * area offers them is worked out here from its reading; how they walk is the zoo's own code (running/guests.ts).
 */
import { HATCHERY, ISLE_MONTH, PEN, heartOf, type PieceKind } from '../data/areas.ts'
import { count } from '../data/genes.ts'
import { RUN_GUESTS } from '../data/running.ts'
import { H, N, W, doorOf, isPath, penEnds } from '../frontback/park.ts'
import { createRng } from '../rng.ts'
import { MONTH_TICKS } from '../running/clock.ts'
import { FALL_TICKS, enters } from '../running/guests.ts'
import { coasterById } from '../frontback/coasterRead.ts'
import { BARE, railsOf, stepsTo, type Sight } from '../running/sights.ts'
import { emptyDay, pay, type Offers, type Run } from '../running/state.ts'
import { maneatersOf } from '../running/weight.ts'
import { MANEATER } from '../data/breaks.ts'
import type { AreaReading } from './reading.ts'
import { resortDoor } from './site.ts'
import type { Area, Isle } from './state.ts'

/** The id the riding loop goes by among what guests come for: above any the player's things take, below a heart's pieces. */
export const LOOP_ID = 8000
/** And the first place along the nursery's rail. */
export const RAIL_ID = 8100
/** More who come for a glowing one on an evening of his, for each copy. [guess] */
const DUSK = 0.4

/** Where guests set out from: the halt on the road, and the door of each resort a path reaches. */
export const homesOf = (area: Area): number[] => [
  doorOf(area.site.buildings.find((b) => b.kind === 'visitorCenter')!),
  ...area.resorts.map(resortDoor).filter((d) => d >= 0 && isPath(area.site.kind[d]!)),
]
/** For every cell of path, the steps to the nearest of them and which door that is; -1 off the path. */
export function setsOut(area: Area): { readonly steps: Int16Array; readonly door: Int16Array } {
  const steps = new Int16Array(N).fill(-1), door = new Int16Array(N).fill(-1)
  for (const d of homesOf(area)) {
    // By a gondola's cable as well as on foot.
    const s = stepsTo(area.site, d)
    for (let c = 0; c < N; c++) if (s[c]! >= 0 && (steps[c]! < 0 || s[c]! < steps[c]!)) { steps[c] = s[c]!; door[c] = d }
  }
  return { steps, door }
}

/** The path cell guests board at beside a yard of the heart's (the jeeps', the riders'): the nearest to the way in; -1 with none. */
export function boardAt(area: Area, what: PieceKind, steps: Int16Array): number {
  let best = -1
  for (const p of heartOf(area).pieces) {
    if (p.what !== what) continue
    for (let y = Math.max(0, p.y - 1); y <= Math.min(H - 1, p.y + p.d); y++) for (let x = Math.max(0, p.x - 1); x <= Math.min(W - 1, p.x + p.w); x++) {
      const c = y * W + x
      if (isPath(area.site.kind[c]!) && steps[c]! >= 0 && (best < 0 || steps[c]! < steps[best]!)) best = c
    }
  }
  return best
}

/** What an area offers its guests, as the zoo's walkers read it. */
export function offersOf(a: AreaReading): Offers {
  const { site } = a.area, { steps } = setsOut(a.area)
  const sights: Sight[] = a.site.pens.flatMap((p): Sight[] => {
    const row = a.pens.find((q) => q.pen === p.pen.id)!
    return p.seen && p.stars > 0 ? [{ pen: p.pen.id, front: penEnds(p.pen).front, stars: p.stars, lack: p.lack, guests: row.guests, nth: p.nth, tower: p.pen.tower ?? null, room: RUN_GUESTS.room[p.pen.tower ?? 'plain'], rests: p.walk.rests, lit: p.walk.lit, ...railsOf(p.pen, steps), feeM: row.feeM, ...(p.pen.genes?.glow ? { dusk: DUSK * count(p.pen.genes, 'glow', 'pale') } : {}) }] : []
  })
  for (const r of a.ranges) {
    if (r.wanted <= 0 || r.front < 0) continue
    sights.push({ pen: r.range.id, front: r.front, stars: 3, lack: null, guests: r.wanted, nth: 1, tower: null, room: r.jeeps ? ISLE_MONTH.aboard : RUN_GUESTS.room.plain, ...BARE, feeM: r.feeM, name: r.jeeps ? 'the jeeps' : 'the field', ...(r.jeeps ? { aboard: true as const } : {}) })
  }
  // Up the stairs of a lookout and out of sight on to its deck; those at the rail are drawn with it (game/areas/cliffs.ts).
  for (const d of a.decks) sights.push({ pen: d.id, front: d.front, stars: 3, lack: null, guests: d.guests, nth: 1, tower: null, room: ISLE_MONTH.aboard, ...BARE, feeM: a.sky!.feeM, name: 'the pteranodons', aboard: true })
  for (const s of a.rail) sights.push({ pen: s.id, front: s.front, stars: 3, lack: null, guests: s.guests, nth: 1, tower: null, room: ISLE_MONTH.atRail, ...BARE, feeM: HATCHERY.feeM, name: 'the babies', look: s.look })
  if (a.ride && a.riders > 0 && a.rideFront >= 0) sights.push({ pen: LOOP_ID, front: a.rideFront, stars: 3, lack: null, guests: a.riders, nth: 1, tower: null, room: ISLE_MONTH.aboard, ...BARE, feeM: a.ride.feeM, name: 'the riding trail', aboard: true })
  for (const l of a.lines) if (l.guests > 0 && l.front >= 0) sights.push({ pen: l.id, front: l.front, stars: 3, lack: null, guests: l.guests, nth: 1, tower: null, room: 0, ...BARE, line: true, ...(coasterById(site, l.id) ? { loud: true as const } : {}) })
  return { sights: sights.filter((s) => isPath(site.kind[s.front]!)), homes: a.homes, fares: PEN.per, ...(a.farReads ? { far: a.farReads } : {}) }
}

/** An area's own run: nobody about yet, its site as it stands. */
export function areaRun(isle: Isle, area: Area, tick: number): Run {
  return {
    seed: createRng(isle.seed).fork(`walks:${area.id}`).int(2147483647), endsAt: null, tick, offers: null, park: area.site, flowM: 0, stage: 'rounds', move: null, parties: [], nextParty: isle.day * 1000, owed: 0, thrills: 0,
    draw: new Map(), shut: new Map(isle.shut.filter((s) => s.area === area.id).map((s) => [s.pen, s.until])), keepers: [], nextKeeper: 0, came: 0, cameAt: new Uint16Array(MONTH_TICKS), today: emptyDay(isle.day + 1), past: [], passed: new Uint16Array(N), used: new Map(),
    escape: null, met: [], unrest: new Map(), lastOut: -1, lastOver: tick, firstEscapeOn: null, talk: null, offer: null, offered: [], sales: [], fame: new Map(), campers: -1, goodbye: null, letterAt: null, sealed: null, openedOn: 1, cut: false, events: [], told: 0,
  }
}

/**
 * The guests set out, a party at a time and all through the month: of the `here` who sleep on the island for this area each goes out once
 * in it. Each pays its room as it leaves the door it slept behind. `thrills`: how many of them came for a Maneater there and nothing else; `evening`: the light has
 * gone, on a day of his own. `over`: whoever walks over from the zone beside this one sets out there (crossOver.ts), and this one has no more to do with it.
 */
export function setOut(run: Run, here: number, roomM: number, thrills = 0, evening = false, over?: (p: { readonly size: number; readonly came: number; readonly front: number; readonly wants: number; readonly legs: number }, roll: number) => boolean): void {
  if (!run.offers?.sights.length) return
  run.owed += here / MONTH_TICKS
  if (run.owed < 1) return
  const rng = createRng(run.seed).fork(`party:${run.nextParty}`)
  const sizes = RUN_GUESTS.party, size = sizes[rng.int(sizes.length)]!
  if (run.owed < size) return
  // Nobody sets out for a rail that is shut to him for the whole month (parties.ts).
  const sights = run.offers.sights.filter((s) => (run.shut.get(s.pen) ?? 0) - run.tick <= FALL_TICKS)
  if (!sights.length) { run.owed = size; return }
  run.owed -= size
  // One that shines is come for when the light has gone.
  const now = (s: Sight): number => s.guests * (evening && s.dusk ? 1 + s.dusk : 1)
  let left = rng.next() * sights.reduce((n, s) => n + now(s), 0)
  const eaters = thrills > 0 ? maneatersOf(run.park) : [], its = eaters.length && rng.next() < thrills / here ? sights.find((s) => s.pen === eaters[run.nextParty % eaters.length]) : undefined
  const came = its ?? sights.find((s) => (left -= now(s)) < 0) ?? sights.at(-1)!
  const [least, most] = RUN_GUESTS.legs
  const wants = its ? 1 : ISLE_MONTH.wants[rng.int(ISLE_MONTH.wants.length)]!, legs = least + rng.int(most - least + 1), id = run.nextParty++
  // Whoever came for a Maneater goes to it and nowhere else.
  if (!its && over?.({ size, came: came.pen, front: came.front, wants, legs }, rng.next())) return
  const p = enters(run, { id, size, home: run.offers.homes[came.front]!, came: came.pen, ...(its ? { thrill: true as const } : {}), wants, legs })
  const m = size * roomM * (its ? MANEATER.thrill.pays : 1)
  p.spentM += m
  pay(run, m, p.home, 'rooms')
}
