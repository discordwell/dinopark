/** What is kept from one asking to the next, and what is passed over because it cannot be had, says what the rules say where they are worked out plainly (D217). */
import { beforeAll, expect, it } from 'vitest'
import { FB_SPECIES, STARS } from '../data/frontBack.ts'
import { LOOKS } from '../data/scenery.ts'
import { playRunning } from '../running/play.ts'
import { furnished } from '../testing/ownZoo.ts'
import { act, beyondPurse, cachedField, type Action, type Laid } from './actions.ts'
import { reading } from './hand.ts'
import { eyesAt, worksSeen } from './hides.ts'
import { DEARER, HIS, SHY_M } from './laneOff.ts'
import { KIND, N, TURNS, cheb, draftOf, isLane, isPath, penEnds, sideOf, squareCells, type FbPark, type FbPen, type Turn } from './park.ts'
import { plantedOn, settled, unfit } from './pieces.ts'
import { keeperSteps, worksMask } from './rules.ts'
import { fieldOf, layRoute, routeTo, wayTo, type Way } from './ways.ts'

let zoos: readonly FbPark[]
beforeAll(() => {
  const crowded = playRunning(59, 'follower', { days: 15, answers: 'closed' }).run.park, rides = playRunning(12, 'optimiser', { days: 9, lines: 'good', coasters: 'good' }).run.park
  zoos = [crowded, furnished(crowded), furnished(rides)]
}, 120_000)

type Pen = Extract<Action, { type: 'pen' }>
/** Every so many-th pen of two sizes that the park has room for. */
const pensOn = (park: FbPark, every: number): Pen[] =>
  Array.from({ length: N * 8 }, (_, i): Pen => ({ type: 'pen', species: i % 2 ? 'stegosaurus' : 'gallimimus', corner: i >> 3, turn: TURNS[(i >> 1) & 3]!, fence: 'wire' })).filter((a) => act({ ...park, cashM: 1e6 }, a).ok).filter((_, i) => i % every === 0)

/** The works a platform sees, each look traced. */
const traced = (park: FbPark, front: number, turn: Turn, works = worksMask(park)): number[] =>
  Array.from({ length: N }, (_, c) => c).filter((c) => front >= 0 && works[c] && cheb(c, front) <= STARS.unspoiltCells && worksSeen(park, eyesAt(front, turn), c) > LOOKS.glimpse).sort((a, b) => cheb(a, front) - cheb(b, front) || a - b)

/** The ways of a pen, by the rule of laneOff.ts as it reads: every front asked for every lane, and the way round looked for whether there is one or not. */
function plainWays(park: FbPark, a: Pen): Pick<Laid, 'path' | 'lane'> {
  const pen: FbPen = { id: park.nextId, species: a.species, corner: a.corner, turn: a.turn, fence: a.fence, name: '' }, draft = draftOf(park), own = squareCells(a.corner, sideOf(pen))!, { front, back } = penEnds(pen)
  for (const c of own) { draft.kind[c] = KIND.pen; draft.owner[c] = pen.id }
  const first = (mode: 'path' | 'lane', target: number): Way => {
    const near = routeTo(draft, mode, cachedField(park, mode), target)
    return near && !near.cells.some((c) => own.includes(c) || draft.kind[c] !== park.kind[c]) ? near : routeTo(draft, mode, fieldOf(draft, mode), target)!
  }
  const path = first('path', front)
  layRoute(draft, 'path', path)
  const straight = first('lane', back), pens = [...park.pens, pen], fronts = pens.map((p) => ({ front: penEnds(p).front, turn: p.turn })).filter((f) => f.front >= 0)
  const withLane = (cells: readonly number[]): FbPark => { const kind = draft.kind.slice(); for (const c of cells) kind[c] = kind[c] === KIND.free ? KIND.lane : isPath(kind[c]!) ? KIND.under : kind[c]!; return { ...draft, pens, kind } }
  const fed = (cells: readonly number[]): number => { const steps = keeperSteps(withLane(cells)); return pens.filter((p) => { const n = steps[penEnds(p).back] ?? -1; return n >= 0 && n <= FB_SPECIES[p.species].reach }).length }
  const his = plantedOn(park), cuts = (cells: readonly number[]): number => cells.filter((c) => his.has(c) && draft.kind[c] === KIND.free).length, maskOf = (cells: Iterable<number>): Uint8Array => { const m = new Uint8Array(N); for (const c of cells) m[c] = 1; return m }
  let plain = straight
  if (cuts(straight.cells)) {
    const round = wayTo(draft, 'lane', back, { cells: maskOf(his), m: HIS.shyM })
    if (round && cuts(round.cells) < cuts(straight.cells) && round.priceM <= straight.priceM + HIS.dearerM && fed(round.cells) >= fed(straight.cells)) plain = round
  }
  const clear = fronts.filter((f) => !traced(withLane([]), f.front, f.turn).length), lost = (cells: readonly number[]): number => { const now = withLane(cells); return clear.filter((f) => traced(now, f.front, f.turn).length).length }
  let best = plain, least = lost(plain.cells)
  if (least && plain.cells.length) {
    const round = clear.map((f) => ({ ...f, cells: Array.from({ length: N }, (_, c) => c).filter((c) => cheb(c, f.front) <= STARS.unspoiltCells && (draft.kind[c] === KIND.free || (isPath(draft.kind[c]!) && !isLane(draft.kind[c]!)))) }))
    const all = withLane(round.flatMap((f) => f.cells)), shy = maskOf(round.flatMap((f) => traced(all, f.front, f.turn, maskOf(f.cells)))), most = Math.max(plain.priceM * DEARER.share, plain.priceM + DEARER.m), plainFed = fed(plain.cells)
    for (const m of SHY_M) {
      const way = wayTo(draft, 'lane', back, { cells: shy, m })
      if (!way || way.priceM > most + 1e-9) continue
      const n = lost(way.cells)
      if (n < least && cuts(way.cells) <= cuts(plain.cells) && fed(way.cells) >= plainFed) { best = way; least = n }
    }
  }
  return { path: path.cells, lane: best.cells }
}

it('lays the lanes the rule lays', () => {
  let round = 0
  for (const park of zoos) for (const a of pensOn(park, 5)) {
    const out = act({ ...park, cashM: 1e6 }, a), plain = plainWays(park, a)
    if (!out.ok) throw new Error('it stood a moment ago')
    expect({ path: out.laid.path, lane: out.laid.lane }, JSON.stringify(a)).toEqual(plain)
    if (plain.lane.join() !== (routeTo(park, 'lane', cachedField(park, 'lane'), penEnds({ ...a, id: 0, name: '' }).back)?.cells ?? []).join()) round++
  }
  // Some of them go round something.
  expect(round).toBeGreaterThan(5)
}, 120_000)

it('sees from every platform what a look from it meets, whatever was tried before; and what is left of a garden has its ground', () => {
  for (const park of zoos) for (const a of pensOn(park, 9)) {
    const out = act({ ...park, cashM: 1e6 }, a)
    if (!out.ok) throw new Error('it stood a moment ago')
    for (const p of reading(out.park).pens) expect(p.spoiledBy, JSON.stringify(a)).toEqual(traced(out.park, penEnds(p.pen).front, p.pen.turn))
    expect(settled(out.park).decor).toBe(out.park.decor)
    const left = new Set(out.park.decor)
    for (const p of park.decor ?? []) if (!left.has(p)) expect(unfit(out.park, p)).not.toBeNull()
  }
}, 120_000)

it('passes over no click that the purse is good for', () => {
  let over = 0
  for (const park of zoos) for (const cashM of [0, 3, 6.5, 9, 12, 17]) {
    const now = { ...park, cashM }, asked: Action[] = pensOn(park, 11).flatMap((a): Action[] => [a, { ...a, species: 'dilophosaurus' }, { type: 'building', kind: 'yard', corner: a.corner, turn: a.turn }, { type: 'move', id: park.pens[a.corner % park.pens.length]!.id, corner: a.corner, turn: a.turn }])
    for (const a of asked) {
      if (!beyondPurse(now, a)) continue
      over++
      expect(act(now, a).ok, `$${cashM}M ${JSON.stringify(a)}`).toBe(false)
    }
  }
  expect(over).toBeGreaterThan(200)
}, 120_000)
