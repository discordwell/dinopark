/**
 * Orders whose own check says yes and which are refused all the same (day-4, D120: a bright "Build it $46.2M" that only made a noise, because the
 * hand and the card asked whether the track fits, and nobody asked whether its glass comes too near under a cable that hangs there already).
 *
 *   node tools/play/orders.ts zoo <ways of wise/zoo.ts> [seeds=3] [first=201] [rides=25]
 *   node tools/play/orders.ts isle <ways of wise/isle.ts> [seeds=2] [first=201] [rides=25] [days=12]
 *
 * On scripted zoos and islands at several hours it draws rides as the hand does, each piece one the hand would take, gondolas and coasters, with glass
 * and without, changes the rides that stand as their cards do, and reads every animal's card; money aside. A row for each kind of order: how many its own
 * check took, and how many of those the rules refused, with their codes. Every number in the last column should be 0.
 */
import { tryAct } from '../../src/core/areas/acts.ts'
import { lent } from '../../src/core/areas/site.ts'
import { act, type Action, type Outcome } from '../../src/core/frontback/actions.ts'
import { stood, trackFault } from '../../src/core/frontback/coasterAct.ts'
import { nextPieces, wayHome, type Half } from '../../src/core/frontback/coasterWay.ts'
import { lineFault, stationSpots } from '../../src/core/frontback/lineAct.ts'
import { towersToward } from '../../src/core/frontback/lineWay.ts'
import { cellOf, sideOf, xOf, yOf, type FbPark, type LinePost, type TrackNode } from '../../src/core/frontback/park.ts'
import { glassTo, mouthsTo } from '../../src/core/frontback/tunnelWay.ts'
import { createRng, type Rng } from '../../src/core/rng.ts'
import { DAY_TICKS, OPEN_TICKS, ofDay } from '../../src/core/running/clock.ts'
import { cashOf } from '../../src/core/running/state.ts'
import { lifted, liftedTo, trackStuck } from '../../src/core/view/coasterView.ts'
import { stuckAt, towerTurned, withoutPost } from '../../src/core/view/lineView.ts'
import { ISLE_WAYS, playWise } from './wise/isle.ts'
import { WAYS, playWay } from './wise/zoo.ts'

interface Row { yes: number; no: number; readonly codes: Map<string, number>; first?: string }
const rows = new Map<string, Row>()
function count(kind: string, own: boolean, out: () => Outcome | ReturnType<typeof tryAct>, order: Action): void {
  if (!own) return
  const r = rows.get(kind) ?? { yes: 0, no: 0, codes: new Map<string, number>() }, o = out()
  rows.set(kind, r)
  r.yes++
  if (o.ok) return
  // What it is already is no order.
  if (o.refusal.code === 'same') { r.yes--; return }
  r.no++
  const code = `${o.refusal.code}${'why' in o.refusal ? `:${o.refusal.why}` : ''}`
  r.codes.set(code, (r.codes.get(code) ?? 0) + 1)
  r.first ??= JSON.stringify(order).slice(0, 300)
}

const middle = (p: FbPark['pens'][number]): { readonly x: number; readonly y: number } => ({ x: xOf(p.corner) + sideOf(p) / 2, y: yOf(p.corner) + sideOf(p) / 2 })
/** What the hands draw on this ground and its cards send, `rides` of each; `ask`: the rules' own answer. */
function orders(park: FbPark, rng: Rng, rides: number, ask: (a: Action) => Outcome | ReturnType<typeof tryAct>): void {
  const spots = stationSpots(park), any = <T>(of: readonly T[]): T => of[rng.int(of.length)]!
  if (spots.length > 1 && park.round >= 1) for (let k = 0; k < rides; k++) {
    const a = any(spots).post, b = any(spots).post, glass = k % 2 === 1 && park.pens.length > 0
    let posts: LinePost[] = [a]
    if (glass) { const through = mouthsTo(park, a, middle(any(park.pens)), false, -1, posts); if ('code' in through) continue; posts = [...posts, ...through.add] }
    const on = towersToward(park, posts.at(-1)!, b, rng.next() < 0.3, -1, posts)
    if (!on) continue
    posts = [...posts, ...on, b]
    const lay: Action = { type: 'line', do: 'lay', id: null, posts, ring: false }, name = glass ? 'gondola, with glass' : 'gondola'
    count(`${name}: its last station`, lineFault(park, posts, false) === null, () => ask(lay), lay)
    count(`${name}: the card of one only drawn`, stuckAt(park, { posts, ring: false }) === null, () => ask(lay), lay)
  }
  if (spots.length && park.round >= 1) for (let k = 0; k < rides; k++) {
    const { corner, turn, door } = any(spots).post, station = { corner, turn, door, flip: rng.next() < 0.5 }, on = stood(park, station), glass = k % 2 === 1 && park.pens.length > 0
    if ('code' in on) continue
    let h: Half = { station, before: [], after: [], of: on.id }
    const go = (add: readonly TrackNode[] | null): boolean => { if (add?.length) h = { ...h, before: [...h.before, ...add] }; return !!add?.length }
    for (let i = 0, top = 2 + rng.int(7); i < 3 + rng.int(4); i++) { const next = nextPieces(on.park, h, top).filter((n) => !n.closes); if (!next.length || !go([any(next).to])) break }
    if (glass) { const through = glassTo(on.park, h, middle(any(park.pens))); if ('code' in through || !go(through)) continue }
    for (let i = 0; i < rng.int(3); i++) { const next = nextPieces(on.park, h, 2 + rng.int(5)).filter((n) => !n.closes); if (!next.length || !go([any(next).to])) break }
    const home = wayHome(on.park, h)
    if (!home) continue
    const track = [...h.before, ...home], lay: Action = { type: 'coaster', do: 'lay', id: null, station, track }, name = glass ? 'coaster, with glass' : 'coaster'
    count(`${name}: brought home`, trackFault(on.park, station, track, on.id).fault === null, () => ask(lay), lay)
    count(`${name}: the card of one only drawn`, trackStuck(park, station, track) === null, () => ask(lay), lay)
  }
  // Those the rules would refuse, as the cards of standing rides send them.
  for (const l of park.lines ?? []) for (const [i, p] of l.posts.entries()) {
    if (p.what === 'mast') {
      const turned = towerTurned(l, i, !p.high)
      count('gondola card: a tower low or high', lineFault(park, turned.posts, l.ring, l.id) === null, () => ask(turned), turned)
      const c = cellOf(xOf(p.cell) + rng.int(5) - 2, yOf(p.cell) + rng.int(5) - 2)
      if (c >= 0) { const to: Action = { ...turned, posts: l.posts.map((q, n) => (n === i ? { ...p, cell: c } : q)) }; count('gondola: a tower dragged', lineFault(park, to.posts, l.ring, l.id) === null, () => ask(to), to) }
    }
    if (p.what !== 'station') { const out: Action = { type: 'line', do: 'lay', id: l.id, ring: l.ring, posts: withoutPost(park, l, i) }; count('gondola card: a tower or the glass out', lineFault(park, out.posts, l.ring, l.id) === null, () => ask(out), out) }
  }
  for (const c of park.coasters ?? []) for (let i = 0; i < c.track.length; i++) for (const by of [1, -1]) {
    const lay = liftedTo(c, i, by)
    if (lay) count('coaster card: a piece higher or lower', lifted(park, c, i, by).track !== null, () => ask(lay), lay)
  }
}

const [, , where = 'zoo', ways = where === 'zoo' ? 'wise' : 'wise', seeds = '3', first = '201', rides = '25', days = '12'] = process.argv
let hours = 0
for (const way of ways.split(',')) for (let s = Number(first); s < Number(first) + Number(seeds); s++) {
  const rng = createRng(s).fork('orders'), at = (tick: number): boolean => ofDay(tick) < OPEN_TICKS && ofDay(tick) % Math.floor(DAY_TICKS / 2) === 40
  if (where === 'zoo') playWay(s, way, WAYS[way]!, (run) => { if (!at(run.tick) || run.escape) return; hours++; const park: FbPark = { ...run.park, cashM: cashOf(run) + 1e6 }; orders(park, rng, Number(rides), (a) => act(park, a)) })
  else playWise(s, way, ISLE_WAYS[way]!, Number(days), (r) => {
    if (!at(r.tick) || r.escape || r.cut) return
    hours++
    const isle = { ...r.isle, cashM: 1e6 }
    for (const area of isle.areas) orders({ ...lent(area, isle.day), cashM: 1e6 }, rng, Math.ceil(Number(rides) / 3), (action) => tryAct(isle, { do: 'site', area: area.id, action }))
  })
}
console.log(`${where}, ${ways}, ${seeds} seeds from ${first}, ${hours} hours`)
for (const [kind, r] of [...rows].sort()) console.log(`${kind.padEnd(52)} its own check took ${String(r.yes).padStart(6)}   refused all the same ${String(r.no).padStart(5)}   ${[...r.codes].map(([c, n]) => `${c} ${n}`).join(', ')}`)
for (const [kind, r] of rows) if (r.first && process.argv.includes('--first')) console.log(kind, r.first)
