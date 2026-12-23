/**
 * The coaster as its hand and its card read it (R324), pure: which piece a click would lay with the pointer where it is, what
 * the animals beside it will do and what that is worth, and the test ride's one sentence. The rules are frontback/coaster*.ts's;
 * the words are coasterWords.ts's; the screen is src/game/running/coasterHand.ts.
 */
import { COASTER } from '../data/coaster.ts'
import { act, type Action, type Refusal } from '../frontback/actions.ts'
import type { Answer } from '../frontback/answers.ts'
import { endsOfStation, pointAt, runFor, sameEnd, type TrackRun } from '../frontback/coaster.ts'
import { coasterPrice, needsAt, overOf, setDown, stationCells, stood, stepsOf, trackFault, type SetDown, type Stood } from '../frontback/coasterAct.ts'
import { readCoaster, stirs, type CoasterReading, type ThrillAt } from '../frontback/coasterRead.ts'
import { comesHome, goalOf, headOf, nextPieces, wayHome, wayTo, wholeOf, type Half, type Next } from '../frontback/coasterWay.ts'
import { reading } from '../frontback/hand.ts'
import { stationNear, stationSpots } from '../frontback/lineAct.ts'
import { KIND, buildingById, cellOf, isPath, penById, xOf, yOf, type CoasterStation, type Drawing, type FbCoaster, type FbPark, type TrackNode, type Turn } from '../frontback/park.ts'
import { postCells } from '../frontback/lineAct.ts'
import type { Mark } from '../frontback/rideSight.ts'
import { drawsOf, gateOf, reachShare, stepsTo } from '../running/sights.ts'
import { COASTER_HAND, COASTER_REFUSED, COASTER_SAYS, DOES_SAY, THRILL_SAYS, WILL_NOT, WILL_SAY } from './coasterWords.ts'
import { markSays, sightName, type HandRow, type LineDoes } from './lineView.ts'
import { coasterUpkeepM } from '../frontback/rides.ts'
import { LINE_HAND, WORKS_CALLED } from './lineWords.ts'
import { LONG_WALK, namesOf } from './runWords.ts'

/** What the player holds of a coaster he is laying. */
export interface CoasterHold {
  /** Null until its station is set. */
  readonly station: CoasterStation | null
  /** Which way the train of the next station leaves. */
  readonly flip: boolean
  readonly before: readonly TrackNode[]
  /** What the track is to come to, when that is not the station: the far half of a standing one, or of a drawing. */
  readonly after: readonly TrackNode[]
  /** The height he wishes the track at, in steps. */
  readonly wish: number
  /** The standing one a piece of which is out. */
  readonly of?: FbCoaster
  /** The drawing it was set down from, or is about to be; and the side its station is to face, once the player has turned it. */
  readonly paper?: Drawing
  readonly face?: Turn
}
export const NO_COASTER: CoasterHold = { station: null, flip: false, before: [], after: [], wish: 6 }

/** The park as the hand lays on it: with the new station on it and the path to its door. */
export function groundOf(park: FbPark, hold: Pick<CoasterHold, 'station' | 'of'>): Stood | null {
  if (hold.of) return { park, id: hold.of.id, path: [], pathM: 0 }
  if (!hold.station) return null
  const on = stood(park, hold.station)
  return 'code' in on ? null : on
}
export const halfOf = (hold: CoasterHold, on: Stood): Half => ({ station: hold.station!, before: hold.before, after: hold.after, of: on.id })

export interface CoasterAim {
  /** The station a click would set; null when there is one. */
  readonly station: CoasterStation | null
  readonly add: readonly TrackNode[]
  /** The track would be whole. */
  readonly closes: boolean
  readonly fault: Refusal | null
  /** A drawing where it would lie: as far as it fits from the station on, the rest of it, and what does not fit. */
  readonly laid?: SetDown
}

/** Squares off the pointer the end of a piece may lie and still be the one pointed at; and how far off the hand looks for a way of several. */
const SNAP = 1.15, FAR = 14
const nextKept = new WeakMap<readonly TrackNode[], { readonly key: string; readonly park: FbPark; readonly next: readonly Next[] }>()
/** The pieces that can be laid on now, remembered while the pointer moves over them. */
export function nextFor(hold: CoasterHold, on: Stood): readonly Next[] {
  const key = `${hold.wish}:${hold.after.length}:${hold.station!.corner}`, kept = nextKept.get(hold.before)
  if (kept && kept.key === key && kept.park === on.park) return kept.next
  const next = nextPieces(on.park, halfOf(hold, on), hold.wish)
  nextKept.set(hold.before, { key, park: on.park, next })
  return next
}

/** What a click at `at` (squares on the plan) would lay. */
export function aimCoaster(park: FbPark, hold: CoasterHold, at: { readonly x: number; readonly y: number }): CoasterAim | null {
  const under = cellOf(Math.floor(at.x), Math.floor(at.y))
  if (under < 0) return null
  if (!hold.station) {
    const s = stationNear(park, at, -1, [], hold.face ?? null)
    if (!s || s.post.what !== 'station') return { station: null, add: [], closes: false, fault: { code: 'occupied', cell: under } }
    const { corner, turn, door } = s.post, station: CoasterStation = { corner, turn, door, flip: hold.paper?.flip ?? hold.flip }, on = s.fault ? s.fault : stood(park, station), fault = s.fault ?? ('code' in on ? on : comesHome(park, station) ? null : { code: 'half-track' as const })
    if (!hold.paper || fault) return { station, add: [], closes: false, fault }
    const laid = setDown(park, hold.paper, station)
    return { station, add: laid.before, closes: laid.after.length === 0, fault: null, laid }
  }
  const on = groundOf(park, hold)
  if (!on) return null
  const half = halfOf(hold, on), goal = goalOf(half), next = nextFor(hold, on), away = (n: TrackNode): number => { const dx = xOf(n.cell) + 0.5 - at.x, dy = yOf(n.cell) + 0.5 - at.y; return Math.sqrt(dx * dx + dy * dy) }
  // On what it is to come to: home, by as many pieces as that takes.
  const atGoal = hold.after.length ? away(goal) < 0.75 : stationCells(hold.station).includes(under)
  if (atGoal && (hold.before.length > 1 || hold.after.length)) {
    const one = next.find((n) => n.closes), way = one ? [one.to] : wayHome(on.park, half)
    return { station: null, add: way ?? [], closes: way !== null, fault: way ? null : { code: 'half-track' } }
  }
  let best: Next | null = null, d = Infinity
  for (const n of next) { const x = away(n.to); if (x < d - 1e-9) { d = x; best = n } }
  if (best && d <= SNAP) return { station: null, add: [best.to], closes: best.closes, fault: null }
  // Farther than one piece goes: the pieces to there, as a path lays itself.
  const head = headOf(half)
  if (away(head) > 1.6 && away(head) <= FAR) {
    const way = wayTo(on.park, half, under, hold.wish)
    if (way?.length) return { station: null, add: way, closes: sameEnd(way.at(-1)!, goal), fault: null }
  }
  if (best) return { station: null, add: [best.to], closes: best.closes, fault: null }
  return { station: null, add: [], closes: false, fault: { code: 'post', cell: head.cell } }
}

/** The squares to light: where a station fits, or where the next piece can end. */
export function litForCoaster(park: FbPark, hold: CoasterHold): readonly number[] {
  if (!hold.station) return [...new Set(stationSpots(park).flatMap((s) => postCells(s.post)))]
  const on = groundOf(park, hold)
  return on ? nextFor(hold, on).map((n) => n.to.cell) : []
}

// ------------------------------------------------------------------ what it is worth

/** The one being laid as it reads so far; null until a piece of it lies. `track`: what is laid and what is in hand. */
export function readLaid(hold: CoasterHold, on: Stood, track: readonly TrackNode[]): CoasterReading | null {
  return hold.station && track.length ? readCoaster(on.park, { station: hold.station, track, ...(hold.of ? { trains: hold.of.trains } : {}) }) : null
}
/** What it costs so far, or whole, with the path to its door. */
export function laidPriceM(park: FbPark, hold: CoasterHold, on: Stood, track: readonly TrackNode[]): number {
  if (!hold.station) return 0
  const run = runFor({ station: hold.station, track })
  return run ? coasterPrice(park, hold.station, track, run, hold.of ?? null, hold.paper).priceM + on.pathM : 0
}
/** What the whole of it does to the park once it is open. */
export function coasterDoes(park: FbPark, lay: Extract<Action, { type: 'coaster'; do: 'lay' }>): LineDoes {
  const out = act({ ...park, cashM: 1e6 }, lay)
  if (!out.ok) return { guests: 0, loses: [] }
  const was = new Map(reading(park).pens.map((r) => [r.pen.id, r.stars]))
  return { guests: Math.round(drawsOf(out.park) - drawsOf(park)), loses: reading(out.park).pens.filter((r) => r.stars < (was.get(r.pen.id) ?? 0)).map((r) => r.pen.name) }
}

const kmh = (v: number): number => Math.round((v * 3.6) / 5) * 5
/** What stands under a piece that keeps it up. */
function overWhat(park: FbPark, run: TrackRun, from: number, own: number): string {
  let top = 0, what = ''
  for (const o of overOf(run.points.slice(from))) {
    const need = needsAt(park, o.cell, own)
    if ('code' in need || need.m <= top) continue
    top = need.m
    const k = park.kind[o.cell]!, pen = penById(park, park.owner[o.cell]!), house = buildingById(park, park.owner[o.cell]!)
    what = pen ? pen.name : house ? WORKS_CALLED[house.kind] : isPath(k) ? 'the walk' : k === KIND.lane ? WORKS_CALLED.lane : 'the rocks'
  }
  return what
}

const row = (icon: HandRow['icon'], text: string, bad = false): HandRow => ({ icon, text, bad })
/** The lines under the hand: how high and how fast there, who will answer and what for, what it costs; or why it cannot be. */
export function coasterSays(park: FbPark, hold: CoasterHold, aim: CoasterAim, on: Stood | null, now: CoasterReading | null, before: CoasterReading | null, does: LineDoes, cashM: number): HandRow[] {
  if (aim.fault) {
    const { code } = aim.fault
    if (hold.station && !aim.add.length && code === 'post') return [row(null, COASTER_HAND.stuck, true)]
    if (!hold.station && code === 'half-track') return [row(null, COASTER_HAND.shutIn, true)]
    return [row(null, !hold.station && code === 'occupied' ? 'No room for a station here.' : COASTER_REFUSED[code] ?? '', true)]
  }
  if (!hold.station || !on) {
    const st = aim.station && stood(park, aim.station), wayM = st && !('code' in st) ? st.pathM : 0
    if (hold.paper && aim.station && aim.laid && st && !('code' in st)) {
      const { before, after, wrong } = aim.laid, run = runFor({ station: aim.station, track: before })
      const priceM = run ? coasterPrice(park, aim.station, before, run, null, hold.paper).priceM + st.pathM : 0
      if (!after.length) return [row(null, COASTER_HAND.fits), row('money', priceM <= cashM + 1e-9 ? COASTER_HAND.inAll(priceM, does.guests) : COASTER_HAND.short(priceM, cashM))]
      return [row(null, COASTER_HAND.misfit(Math.max(1, wrong.length)), true), row('money', COASTER_HAND.soFar(priceM))]
    }
    // In the zoo people walk there from the gate and home again.
    const from = st && !('code' in st) && st.park.buildings.some((b) => b.kind === 'visitorCenter') ? reachShare(stepsTo(st.park, gateOf(st.park))[aim.station!.door]!) : 1
    return [row(null, COASTER_HAND.first), ...(from < 0.9 ? [row(null, LONG_WALK(1 - from), true)] : []), row('money', COASTER_HAND.soFar(COASTER.priceM.station + wayM)), ...(wayM >= 0.25 ? [row(null, LINE_HAND.path(wayM))] : [])]
  }
  const out: HandRow[] = [], run = now?.run, end = run?.points.at(aim.closes ? -5 : -1), n = hold.before.length
  if (!run || !end || !now) return out
  if (aim.closes) out.push(row(null, hold.after.length ? COASTER_HAND.joins : COASTER_HAND.home))
  else out.push(row(null, `${COASTER_HAND.high(Math.round(end.h), kmh(end.v))}${aim.add.length > 1 ? `. ${COASTER_HAND.far(aim.add.length)}` : ''}`))
  // Who answers, the most of it first.
  const was = new Map((before?.answers ?? []).map((a) => [a.pen, a]))
  const news = now.answers.map((a) => ({ a, by: a.worth - (was.get(a.pen)?.worth ?? 0) })).filter((x) => x.by >= 0.05).sort((x, y) => y.by - x.by)
  for (const { a, by } of news.slice(0, 2)) out.push(row('paw', WILL_SAY[a.does](a.name, by)))
  const fresh = news.filter(({ a }) => !was.has(a.pen) && stirs(a) >= 0.3)
  if (fresh.length) out.push(row(null, COASTER_HAND.stirs(namesOf(fresh.slice(0, 2).map(({ a }) => a.name))), true))
  if (!news.length) {
    const shy = now.quiet.find((q) => !(before?.quiet ?? []).some((b) => b.pen === q.pen) && !now.answers.some((a) => a.pen === q.pen))
    if (shy) out.push(row(null, WILL_NOT[shy.why](shy.name), true))
  }
  const rough = now.thrills.find((t) => t.why === 'rough' && (t.piece ?? 0) >= n && (t.piece ?? 0) < n + aim.add.length)
  if (rough) out.push(row(null, COASTER_HAND.rough(rough.worth), true))
  const chainM = run.pieces.slice(n, n + aim.add.length).reduce((m, q) => m + (q.chain ? q.long * COASTER.priceM.chain : 0), 0)
  if (chainM > 0.05) out.push(row(null, COASTER_HAND.chain(chainM)))
  const first = run.pieces[n]
  if (first && aim.add.length === 1 && !aim.closes && first.to.up > Math.max(hold.wish, first.from.up - stepsOf(first.long).fall)) {
    const what = overWhat(on.park, run, first.a, on.id)
    if (what) out.push(row(null, COASTER_HAND.lifted(what)))
  }
  const track = wholeOf(halfOf(hold, on), aim.add) ?? [...hold.before, ...aim.add], priceM = laidPriceM(park, hold, on, track)
  if (hold.of) { if (aim.closes) out.push(row('money', priceM <= cashM + 1e-9 ? COASTER_HAND.change(priceM) : COASTER_HAND.tooDear(priceM, cashM), priceM > cashM + 1e-9)) } else if (aim.closes) out.push(row('money', priceM <= cashM + 1e-9 ? COASTER_HAND.inAll(priceM, does.guests) : COASTER_HAND.short(priceM, cashM)))
  else out.push(row('money', COASTER_HAND.soFar(priceM)))
  if (aim.closes && !hold.of) out.push(row(null, LINE_HAND.runs(coasterUpkeepM(1))))
  if (does.loses.length) out.push(row('eye', LINE_HAND.loses(namesOf(does.loses)), true))
  return out
}

// ------------------------------------------------------------------ the ride: its strip, its sentence

/** A mark of the strip: something it shows, spoils or gives, where it is on the ride. */
export interface RideNote {
  readonly at: number
  readonly from: number
  readonly to: number
  readonly kind: 'sight' | 'works' | 'dull' | 'answer' | 'thrill' | 'rough'
  readonly worth: number
  /** Of the Thrill, not of the View. */
  readonly thrill: boolean
  readonly says: string
  /** What pops up as the train passes: a name, or a word. */
  readonly pops: string
  readonly answer?: Answer
  readonly mark?: Mark
  readonly piece?: number
}
const over = (park: FbPark, run: TrackRun, s: number): string => {
  const p = pointAt(run, s), c = cellOf(Math.floor(p.x), Math.floor(p.y))
  if (c < 0) return ''
  return penById(park, park.owner[c]!)?.name ?? (park.terrain[c] === 'water' ? 'the water' : isPath(park.kind[c]!) ? 'the walk' : '')
}
function thrillNote(park: FbPark, r: CoasterReading, t: ThrillAt): RideNote {
  const base = { at: t.at, from: t.at, to: t.at, worth: t.worth, thrill: true }
  switch (t.why) {
    case 'answer': {
      const a = t.answer!, { name } = a
      return { ...base, from: a.from, to: a.to, kind: 'answer', says: `${DOES_SAY[a.does](name, a.to - a.from)}: +${a.worth.toFixed(1)}${a.nth > 1 ? ' (the second of a kind counts half)' : ''}`, pops: name, answer: a }
    }
    case 'fall': { const what = over(park, r.run, t.at); return { ...base, kind: 'thrill', says: THRILL_SAYS.fall(t.m ?? 0, t.worth), pops: what ? `${t.m} m, over ${what}` : `${t.m} m down` } }
    case 'speed': return { ...base, kind: 'thrill', says: THRILL_SAYS.speed(t.m ?? 0, t.worth), pops: `${t.m} km/h` }
    case 'lift': return { ...base, kind: 'thrill', says: THRILL_SAYS.lift(t.worth), pops: 'Out of the seat' }
    case 'press': return { ...base, kind: 'thrill', says: THRILL_SAYS.press(t.worth), pops: 'Round the bend' }
    case 'rough': return { ...base, kind: 'rough', says: THRILL_SAYS.rough(t.worth), pops: 'Too fast', ...(t.piece === undefined ? {} : { piece: t.piece }) }
  }
}
/** Everything the strip shows, in the order the train comes to it. */
export function rideNotes(park: FbPark, r: CoasterReading): readonly RideNote[] {
  const shown = r.marks.flatMap((m): RideNote[] => {
    if (m.mark === 'finale') return []
    const says = markSays(park, m), at = { at: m.at, worth: m.worth, thrill: false, says, mark: m }
    return m.mark === 'sight' ? [{ ...at, from: m.at, to: m.at, kind: 'sight', pops: sightName(park, m) }] : [{ ...at, from: m.from, to: m.to, kind: m.mark, pops: m.mark === 'works' ? WORKS_CALLED[m.what] : '' }]
  })
  // The tenth of a flock counts next to nothing: it is seen, not told.
  return [...shown, ...r.thrills.filter((t) => Math.abs(t.worth) >= 0.05).map((t) => thrillNote(park, r, t))].sort((a, b) => a.at - b.at)
}

/** Squares without a thing that thrills from which the sentence speaks of it. */
const LONG_QUIET = 11
/** "Best: Karen racing the train for four squares. Worst: a tight curve after the water, taken too fast." */
export function coasterSentence(park: FbPark, r: CoasterReading): string {
  const { top } = r
  if (!top) return COASTER_SAYS.nothing
  const said = (t: ThrillAt): string => {
    const a = t.answer
    if (a) return DOES_SAY[a.does](a.name, a.to - a.from)
    return t.why === 'fall' ? COASTER_SAYS.fall(t.m ?? 0, over(park, r.run, t.at)) : t.why === 'speed' ? COASTER_SAYS.speed(t.m ?? 0) : t.why === 'lift' ? COASTER_SAYS.lift : COASTER_SAYS.press
  }
  const before = (s: number): string => {
    const a = r.answers.filter((x) => x.to < s).at(-1), name = a && s - a.to < 9 ? a.name : undefined
    return name ? COASTER_SAYS.after(name) : ''
  }
  const rough = r.thrills.find((t) => t.why === 'rough')
  const good = r.thrills.filter((t) => t.worth >= 0.2).map((t) => [t.answer?.from ?? t.at, t.answer?.to ?? t.at] as const)
  let gap = 0, last = 0
  for (const [a, b] of [...good, [r.long, r.long] as const]) { gap = Math.max(gap, a - last); last = Math.max(last, b) }
  const works = r.worst?.mark === 'works' ? r.worst : null
  const worst = rough ? COASTER_SAYS.rough(before(rough.at)) : gap >= LONG_QUIET ? COASTER_SAYS.long(Math.round(gap)) : works ? COASTER_SAYS.works(WORKS_CALLED[works.what]) : null
  return `${COASTER_SAYS.best(said(top))} ${worst ? COASTER_SAYS.worst(worst) : COASTER_SAYS.clean}`
}

/** Where the camera takes its picture when nobody has moved it: at the best of the ride, a little into it. */
export function cameraAt(r: CoasterReading, set?: number): number {
  if (set !== undefined && set <= r.long) return set
  const a = r.top?.answer
  return a ? (a.from + a.to) / 2 : r.top?.at ?? 0
}

/** Whether a node of a standing track can stand `by` steps higher, and what that costs; null where it cannot. */
export function lifted(park: FbPark, c: FbCoaster, i: number, by: number): { readonly track: readonly TrackNode[]; readonly priceM: number } | null {
  const was = c.track[i]
  if (!was || i === c.track.length - 1) return null
  const track = c.track.map((n, k) => (k === i ? { ...n, up: n.up + by } : n)), { fault, run } = trackFault(park, c.station, track, c.id)
  return fault || !run ? null : { track, priceM: coasterPrice(park, c.station, track, run, c).priceM }
}
export { endsOfStation }
