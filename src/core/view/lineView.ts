/**
 * The gondola as its hand and its card read it (R288), pure: what a click would add with the pointer where it is, what
 * that is worth and why, and the test ride's one sentence. The rules are frontback/line.ts's and lineAct.ts's; the words
 * are lineWords.ts's; the screen is src/game/running/lineHand.ts.
 */
import { LINE, LINE_CABINS, type CabinKind } from '../data/gondola.ts'
import { act, type Refusal } from '../frontback/actions.ts'
import { drawsOf } from '../running/sights.ts'
import { asDrawn, lineById, postAt, readLine, ropeAt, ropeOf, thingsOf, type LineReading, type Mark, type SightMark, type WorksMark } from '../frontback/line.ts'
import { cableFault, cableSquares, doorPathM, linePrice, postCells, postFault, reaches, squaresInReach, stationNear, stationSpots } from '../frontback/lineAct.ts'
import { towersToward } from '../frontback/lineWay.ts'
import { H, W, cellOf, isPath, penById, xOf, yOf, type FbLine, type FbPark, type LinePost } from '../frontback/park.ts'
import { LINE_HAND, LINE_REFUSED, MARK_SAYS, RIDE_SAYS, SIGHT_CALLED, WORKS_CALLED } from './lineWords.ts'
import { namesOf } from './runWords.ts'

/** What the player holds of a line he is drawing: the posts he has clicked, and what the next click puts down on open ground. */
export interface Hold {
  readonly posts: readonly LinePost[]
  readonly next: 'low' | 'high' | 'station'
}
export const NOTHING_HELD: Hold = { posts: [], next: 'low' }

/** What a click would add: the hand's own post last, the towers it needs on the way before it. */
export interface Aim {
  readonly add: readonly LinePost[]
  /** The line would be whole: at a last station, or round to its first. */
  readonly closes: 'station' | 'ring' | null
  readonly fault: Refusal | null
  /** What the fault is about: the post in hand is a station. */
  readonly station: boolean
}

/** Squares off the pointer a tower may stand and still be the one pointed at. */
const SNAP = 3.2
const litKept = new WeakMap<FbPark, Map<string, readonly number[]>>()
/** The squares the next tower can stand on, for the plan to light; none before the first station. */
export function litFor(park: FbPark, hold: Hold): readonly number[] {
  const last = hold.posts.at(-1)
  let of = litKept.get(park)
  if (!of) litKept.set(park, (of = new Map()))
  const key = `${hold.next}:${JSON.stringify(hold.posts)}`
  let out = of.get(key)
  // Before the first of them, and with a station chosen: the ground a station fits on.
  if (!out && (!last || hold.next === 'station')) of.set(key, (out = [...new Set(stationSpots(park, -1, hold.posts).flatMap((s) => postCells(s.post)))]))
  if (!out) of.set(key, (out = squaresInReach(park, last!, hold.next === 'high', -1, hold.posts)))
  return out
}

const nearest = (cells: readonly number[], at: { readonly x: number; readonly y: number }): { cell: number; d: number } | null => {
  let best: { cell: number; d: number } | null = null
  for (const cell of cells) {
    const dx = xOf(cell) + 0.5 - at.x, dy = yOf(cell) + 0.5 - at.y, d = Math.sqrt(dx * dx + dy * dy)
    if (!best || d < best.d) best = { cell, d }
  }
  return best
}

/** What a click at `at` (squares on the plan) would do. */
export function aimAt(park: FbPark, hold: Hold, at: { readonly x: number; readonly y: number }): Aim | null {
  const under = cellOf(Math.floor(at.x), Math.floor(at.y))
  if (under < 0) return null
  const { posts, next } = hold, last = posts.at(-1), first = posts[0]
  if (last && first?.what === 'station' && posts.length >= 3 && (postCells(first).includes(under) || under === first.door)) {
    const way = towersToward(park, last, first, next === 'high', -1, posts)
    return { add: way ?? [], closes: 'ring', fault: way ? null : { code: 'span', cell: under }, station: true }
  }
  if (!last || next === 'station' || isPath(park.kind[under]!)) {
    const s = stationNear(park, at, -1, posts)
    if (!s) return { add: [], closes: null, fault: { code: 'occupied', cell: under }, station: true }
    if (!last || s.fault) return { add: [s.post], closes: null, fault: s.fault, station: true }
    const way = towersToward(park, last, s.post, next === 'high', -1, posts)
    return { add: [...(way ?? []), s.post], closes: 'station', fault: way ? null : { code: 'span', cell: under }, station: true }
  }
  const high = next === 'high'
  const stands = (cell: number): LinePost => ({ what: 'mast', cell, high })
  let cell = under
  const fault = postFault(park, stands(under), -1, posts)
  if (fault) {
    // On a pen, a lane, a house: the square nearest to it, one in reach before one that is not.
    const lit = nearest(litFor(park, hold), at), free = lit && lit.d <= SNAP ? lit : nearest(freeSquares(park, posts), at)
    if (!free || free.d > SNAP) return { add: [stands(under)], closes: null, fault, station: false }
    cell = free.cell
  }
  const post = stands(cell)
  if (reaches(last, post)) return { add: [post], closes: null, fault: cableFault(park, last, post), station: false }
  // Farther than one cable: the towers on the way lay themselves, as a path does.
  const way = towersToward(park, last, post, high, -1, posts)
  return { add: [...(way ?? []), post], closes: null, fault: way ? null : { code: 'span', cell: under }, station: false }
}
const freeKept = new WeakMap<FbPark, Map<string, readonly number[]>>()
/** Every square a tower could stand on, reach aside. */
function freeSquares(park: FbPark, posts: readonly LinePost[]): readonly number[] {
  let of = freeKept.get(park)
  if (!of) freeKept.set(park, (of = new Map()))
  const key = JSON.stringify(posts)
  let out = of.get(key)
  if (!out) of.set(key, (out = Array.from({ length: W * H }, (_, c) => c).filter((c) => !postFault(park, { what: 'mast', cell: c, high: false }, -1, posts))))
  return out
}

// ------------------------------------------------------------------ what it is worth

/** What a line drawn so far would cost: its posts, its cable, and the paths to its stations. */
export function drawnPriceM(park: FbPark, posts: readonly LinePost[], ring: boolean): number {
  return linePrice(park, posts, ring, null).priceM + posts.reduce((n, p) => n + doorPathM(park, p), 0)
}

/** Guests a day the park would draw more with the line standing open, those it carries to a pen too far off among them. */
export function lineGain(park: FbPark, posts: readonly LinePost[], ring: boolean): number {
  const out = act({ ...park, cashM: 1e6 }, { type: 'line', do: 'lay', id: null, posts, ring, set: { open: true } })
  return out.ok ? Math.round(drawsOf(out.park) - drawsOf(park)) : 0
}

export const sightName = (park: FbPark, m: Pick<SightMark, 'thing'>): string => (m.thing.kind === 'animal' ? penById(park, m.thing.pen!)?.name ?? '' : SIGHT_CALLED[m.thing.kind])

export interface HandRow { readonly icon: 'view' | 'eye' | 'money' | null; readonly text: string; readonly bad: boolean }
/** The lines under the hand: the price, what this click would show, what it would spoil; or why it cannot be. */
export function lineSays(park: FbPark, hold: Hold, aim: Aim, reading: LineReading | null, before: LineReading | null, gain: number): HandRow[] {
  const row = (icon: HandRow['icon'], text: string, bad = false): HandRow => ({ icon, text, bad })
  if (aim.fault) {
    const { code } = aim.fault
    return [row(null, aim.station && code === 'occupied' ? 'No room for a station here.' : LINE_REFUSED[code] ?? '', true)]
  }
  const posts = [...hold.posts, ...aim.add], priceM = drawnPriceM(park, posts, aim.closes === 'ring')
  const out: HandRow[] = []
  if (aim.closes === 'ring') out.push(row(null, LINE_HAND.ring))
  if (aim.closes && reading) out.push(row('money', priceM <= park.cashM + 1e-9 ? LINE_HAND.inAll(priceM, gain) : LINE_HAND.short(priceM, park.cashM), false))
  else out.push(row('money', LINE_HAND.soFar(priceM)))
  const more = aim.add.length - (aim.closes === 'ring' ? 0 : 1)
  if (more > 0) out.push(row(null, LINE_HAND.far(more)))
  if (reading) {
    const had = new Set((before?.marks ?? []).flatMap((m) => (m.mark === 'sight' ? [m.thing.key] : [])))
    const fresh = reading.marks.filter((m): m is SightMark => m.mark === 'sight' && !had.has(m.thing.key))
    if (fresh.length) out.push(row('view', LINE_HAND.sees(namesOf(fresh.map((m) => sightName(park, m))))))
    const wasWorks = before?.marks.filter((m) => m.mark === 'works').length ?? 0
    const works = reading.marks.filter((m): m is WorksMark => m.mark === 'works')
    if (works.length > wasWorks) out.push(row('eye', LINE_HAND.spoilt(namesOf([...new Set(works.slice(wasWorks).map((m) => WORKS_CALLED[m.what]))])), true))
    const from = before?.long ?? 0
    const hides = reading.hidden.filter((h) => h.at > from - 1 && !(before?.hidden ?? []).some((b) => b.pen === h.pen))
    if (hides.length) out.push(row('eye', LINE_HAND.hides(namesOf(hides.map((h) => penById(park, h.pen)?.name ?? ''))), true))
  }
  return out
}

/** The line's own reading while it is only drawn; null until it has two posts. */
export function readDrawn(park: FbPark, posts: readonly LinePost[], ring: boolean, cabin?: CabinKind, cabins?: number): LineReading | null {
  if (posts.length < 2) return null
  const d = asDrawn(posts, ring)
  return readLine(park, { ...d, cabin: cabin ?? d.cabin, cabins: cabins ?? LINE_CABINS.first })
}

// ------------------------------------------------------------------ the test ride

type Shape = Pick<FbLine, 'posts' | 'ring'>
/** Towers passed by `s` squares along the line. */
export function towersBefore(park: FbPark, line: Shape, s: number): number {
  const rope = ropeOf(park, line)
  return rope.spans.filter((q) => q.s <= s + 1e-6 && line.posts[q.from]!.what === 'mast').length
}
/** The name of the animal nearest the cable at `s`, where one is near. */
function nearBy(park: FbPark, line: Shape, s: number): string {
  const p = ropeAt(ropeOf(park, line), s)
  let best = '', bestD = 4
  for (const t of thingsOf(park)) {
    if (t.kind !== 'animal') continue
    const [x0, y0, x1, y1] = t.boxes[0]!, dx = Math.max(x0 - p.x, 0, p.x - x1), dy = Math.max(y0 - p.y, 0, p.y - y1), d = Math.sqrt(dx * dx + dy * dy)
    if (d < bestD) { bestD = d; best = penById(park, t.pen!)?.name ?? '' }
  }
  return best
}

const goodAt = (park: FbPark, line: Shape, m: SightMark): string =>
  m.thing.kind === 'water' ? RIDE_SAYS.water(nearBy(park, line, m.at)) : !m.close ? RIDE_SAYS.above(sightName(park, m)) : m.over ? RIDE_SAYS.over(sightName(park, m)) : RIDE_SAYS.past(sightName(park, m))
const badAt = (park: FbPark, line: Shape, m: Extract<Mark, { mark: 'works' | 'dull' }>): string => {
  const what = m.mark === 'dull' ? RIDE_SAYS.dull : WORKS_CALLED[m.what], n = towersBefore(park, line, m.mark === 'dull' ? m.from : m.at)
  return n > 0 ? RIDE_SAYS.after(what, n) : RIDE_SAYS.leaving(what)
}
/** "Best: low over Rook. Worst: the keeper yard after the third tower." */
export function rideSentence(park: FbPark, line: Shape, r: LineReading): string {
  if (!r.best) return RIDE_SAYS.nothing
  const best = goodAt(park, line, r.best), ends = r.marks.some((m) => m.mark === 'finale')
  return `${RIDE_SAYS.best(ends ? RIDE_SAYS.end(best) : best)} ${r.worst ? RIDE_SAYS.worst(badAt(park, line, r.worst)) : RIDE_SAYS.clean}`
}

/** What a mark of the strip says when it is pointed at. */
export function markSays(park: FbPark, m: Mark): string {
  switch (m.mark) {
    case 'sight': return `${MARK_SAYS.sight(sightName(park, m), m.worth)}${m.sold ? ` (${MARK_SAYS.sold})` : m.nth > 1 ? ` (${MARK_SAYS.again})` : ''}`
    case 'works': return MARK_SAYS.works(WORKS_CALLED[m.what], m.worth)
    case 'dull': return MARK_SAYS.dull(m.to - m.from, m.worth)
    case 'finale': return MARK_SAYS.finale(m.thing.kind === 'animal' ? penById(park, m.thing.pen!)?.name ?? '' : SIGHT_CALLED[m.thing.kind], m.worth)
  }
}

// ------------------------------------------------------------------ a post taken up

export interface Grabbed { readonly posts: readonly LinePost[]; readonly i: number }
/** The line with post `i` set down at `at` instead, or a new tower put into the span after post `i` (`fresh`). Null where it cannot be. */
export function movedPost(park: FbPark, line: Shape, own: number, i: number, at: { readonly x: number; readonly y: number }, fresh: boolean): { readonly posts: readonly LinePost[]; readonly fault: Refusal | null; readonly i: number } | null {
  const cell = cellOf(Math.floor(at.x), Math.floor(at.y))
  if (cell < 0) return null
  const was = line.posts[i]!
  const rest = line.posts.filter((_, k) => fresh || k !== i)
  let post: LinePost
  if (!fresh && was.what === 'station') {
    const s = stationNear(park, at, own, rest)
    if (!s) return null
    post = s.post
  } else {
    const high = fresh ? (line.posts.find((p) => p.what === 'mast') as Extract<LinePost, { what: 'mast' }> | undefined)?.high ?? false : (was as Extract<LinePost, { what: 'mast' }>).high
    post = { what: 'mast', cell, high }
  }
  const posts = fresh ? [...line.posts.slice(0, i + 1), post, ...line.posts.slice(i + 1)] : line.posts.map((p, k) => (k === i ? post : p))
  const at_ = fresh ? i + 1 : i, n = posts.length
  let fault = postFault(park, post, own, rest)
  for (const j of [at_ - 1, at_]) {
    const a = line.ring ? (j + n) % n : j, b = line.ring ? (a + 1) % n : a + 1
    if (fault || a < 0 || b >= n) continue
    if (!reaches(posts[a]!, posts[b]!)) fault = { code: 'span', cell }
    else fault = cableFault(park, posts[a]!, posts[b]!)
  }
  return { posts, fault, i: at_ }
}

/** A standing line by its id with its reading as it stands. */
export const lineRead = (park: FbPark, id: number): { readonly line: FbLine; readonly reading: LineReading } | null => {
  const line = lineById(park, id)
  return line ? { line, reading: readLine(park, line) } : null
}
export { cableSquares, postAt }
export const REACH = LINE.reach
