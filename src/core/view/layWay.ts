/**
 * The walk and the tunnel he lays himself (the owner, 2026-12-30): what a click or a pull of "Path" and "Tunnel" would lay, for what, and what it does; and what "Remove" would take up of them. The zoo and
 * the island share it (game/running/gardenHand.ts). A click lays the cheapest way to where he points, a tunnel to a pen he points at; a pull goes on from there square by square.
 */
import { act, cachedField, type Action, type Laid, type Outcome } from '../frontback/actions.ts'
import { reading } from '../frontback/hand.ts'
import { LAY } from '../data/frontBack.ts'
import { SPOT } from '../data/scenery.ts'
import { bridgesOf } from '../frontback/bridge.ts'
import { SW, cornerSpot } from '../frontback/pieces.ts'
import { KIND, W, doorSquare, isLane, isPath, penById, penEnds, type FbPark } from '../frontback/park.ts'
import { pulledWay } from '../frontback/pulledWay.ts'
import { BESIDE, isBelow, mouthsOf, routeTo } from '../frontback/ways.ts'
import { feeds, foodOver } from '../running/keepers.ts'
import { small } from './gardenView.ts'
import { LAYS_NAME, TAKE_UP } from './gardenWords.ts'
import { noSays } from './noWords.ts'
import { NO_WHY, handNo, partNo } from './refusals.ts'
import type { HandLine } from './runView.ts'
import { HAND_SAYS, LAY_SAYS, WAY_NAMES, namesOf } from './runWords.ts'

export type Lays = 'path' | 'tunnel'
export const isLays = (held: string | null): held is Lays => held === 'path' || held === 'tunnel'
export interface LayPlan {
  readonly action: Action
  readonly out: Outcome
  /** The squares that would be laid, or taken up. */
  readonly cells: readonly number[]
  readonly lines: readonly HandLine[]
}
const line = (icon: HandLine['icon'], text: string, bad = false): HandLine => ({ icon, text, bad })
const no = (park: FbPark, action: Action, out: Extract<Outcome, { readonly ok: false }>): HandLine =>
  line(null, partNo(park, out.refusal) ?? handNo(out.refusal.code) ?? noSays(park, action, out.refusal, { cashM: park.cashM, monthM: null }), true)

/** What an act of these does besides its price: whom it feeds, or leaves unfed, and round whom one can walk then. */
function doesTo(park: FbPark, after: FbPark): HandLine[] {
  const was = new Map(reading(park).pens.map((p) => [p.pen.id, p])), now = reading(after).pens, of = (is: (p: (typeof now)[number], had: (typeof now)[number]) => boolean) => now.filter((p) => { const had = was.get(p.pen.id); return had !== undefined && is(p, had) })
  const round = of((p, had) => p.allRound && !had.allRound), fed = of((p, had) => p.kept && !had.kept), left = of((p, had) => !p.kept && had.kept), names = (ps: typeof now): string => namesOf(ps.map((p) => p.pen.name))
  return [
    ...(left.length ? [line('bowl', LAY_SAYS.unfed(names(left)), true)] : []),
    ...(fed.length ? [line('bowl', HAND_SAYS.feeds(names(fed)))] : []),
    ...(round.length ? [line('walk', LAY_SAYS.round(names(round), Math.round(round.reduce((n, p) => n + p.guests - was.get(p.pen.id)!.guests, 0))))] : []),
  ]
}

const planned = (park: FbPark, what: Lays, action: Action, out: Outcome, cells: readonly number[]): LayPlan => ({ action, out, cells, lines: out.ok ? [line('money', `${LAYS_NAME[what]} ${small(out.priceM)}`), ...bridges(park, out.park, what, cells), ...doesTo(park, out.park)] : [no(park, action, out)] })
/** What it costs to go over a staff path, and by a bridge only where one will stand: before a pen's platform or at a door there is no room for any, and the walk lies flat. */
const bridges = (park: FbPark, after: FbPark, what: Lays, cells: readonly number[]): HandLine[] => {
  const over = what === 'path' ? cells.filter((c) => park.kind[c] === KIND.lane) : [], stands = bridgesOf(after), up = over.filter((c) => stands.has(c)).length, flat = over.length - up
  return [...(up ? [line(null, LAY_SAYS.bridge(small(up * LAY.underpass)))] : []), ...(flat ? [line(null, LAY_SAYS.over(small(flat * LAY.underpass)))] : [])]
}
/** A pull that lays nothing, red as far as it goes, and why. */
const nothing = (park: FbPark, pulled: readonly number[], why: string): LayPlan => { const action: Action = { type: 'walk', put: [], take: [] }; return { action, out: act(park, action), cells: [...new Set(pulled)].filter((c) => c >= 0), lines: [line(null, why, true)] } }
/** The tunnel to a pen that stands; null where it has one already. */
export function tunnelFor(park: FbPark, pen: number): LayPlan | null {
  const action: Action = { type: 'tunnel', id: pen }, out = act(park, action)
  return out.ok || out.refusal.code !== 'same' ? planned(park, 'tunnel', action, out, out.ok ? out.laid.tunnel ?? [] : []) : null
}
/** The pen he means with a square: the one it is of, or the one that goes hungry behind whose keepers' gate it lies. A tunnel that ends at the gate feeds nobody (jobs-4, 2026-12-30: $3.3M). */
const penMeant = (park: FbPark, c: number): number | undefined => penById(park, park.owner[c]!)?.id ?? reading(park).pens.find((p) => !p.kept && !p.pen.tunnel && penEnds(p.pen).back === c)?.pen.id
/** `pulled`: the squares he has pulled over, the first to the last; one alone is where he points. Null where he points at what lies there already; a pull that lays nothing says why. */
export function layPlan(park: FbPark, what: Lays, pulled: readonly number[]): LayPlan | null {
  const first = pulled[0]
  if (first === undefined || first < 0) return null
  const plan = (action: Action, out: Outcome, cells: readonly number[]): LayPlan => planned(park, what, action, out, cells)
  if (what === 'tunnel' && pulled.length === 1) {
    const pen = penMeant(park, first)
    if (pen !== undefined) return tunnelFor(park, pen)
  }
  const mouths = what === 'tunnel' ? new Set(mouthsOf(park)) : null, there = (c: number): boolean => (mouths ? isBelow(park, c) || mouths.has(c) : isPath(park.kind[c]!))
  const way = there(first) ? null : routeTo(cachedField(park, what), first), line = [...(way ? [way.root, ...[...way.cells].reverse()] : [first]), ...pulled.slice(1)]
  const over = (c: number): boolean => what === 'path' && isLane(park.kind[c]!) && !there(c)
  // It ends before what is in its way, as long as some of it can be laid, and on no staff path: a bridge leads to its other side, or to the walk that is there.
  let lies = [...new Set(what === 'path' && (way || there(first)) ? pulledWay(park, line) : line)]
  const walked = lies.every(there)
  for (let refused: LayPlan | null = null; ;) {
    lies = lies.slice(0, lies.findLastIndex((c) => !over(c)) + 1)
    const put = lies.filter((c) => !there(c))
    if (!put.length) return refused ?? (what === 'path' && (pulled.length > 1 || !there(first)) ? nothing(park, pulled, walked ? LAY_SAYS.lies : pulled.every(over) ? LAY_SAYS.along : NO_WHY.path) : null)
    const action: Action = { type: what === 'path' ? 'walk' : 'dig', put, take: [] }, out = act(park, action), at = out.ok || !('cell' in out.refusal) ? -1 : lies.indexOf(out.refusal.cell as number)
    refused = plan(action, out, put)
    if (at < 0 || put[0] === lies[at]) return refused
    lies = lies.slice(0, at)
  }
}

/** What a square of the keepers' own is called, for whoever points at it with nothing in his hand: a mouth of the tunnels or the door one comes up at, a staff path, or a bridge over one; null for any other. (jobs-4, 2026-12-30: a click on either, and no word.) */
/** And whom food comes to by it; `below`: the tunnels are shown, and the one under a staff path is named after that. */
export function wayNamed(park: FbPark, c: number, below = false): readonly string[] | null {
  const is = c < 0 ? null : wayIs(park, c), under = below && isBelow(park, c) && is !== WAY_NAMES.tunnel, { back, below: dug } = foodOver(park)
  const row = (name: string, by: typeof back): string[] => [name, HAND_SAYS.feeds(namesOf((by.get(c) ?? []).map((id) => penById(park, id)!.name)) || 'nobody')]
  const all = [...(is === null ? [] : row(is, is === WAY_NAMES.tunnel ? dug : back)), ...(under ? row(WAY_NAMES.tunnel, dug) : [])]
  return all.length ? all : null
}
/** Whom a yard feeds, by name; null for one that feeds nobody yet. */
export function yardFeeds(park: FbPark, yard: number): string | null {
  const pens = feeds(park).get(yard)
  return pens ? HAND_SAYS.feeds(namesOf(pens.map((id) => penById(park, id)!.name))) : null
}
function wayIs(park: FbPark, c: number): string | null {
  const pen = park.pens.find((p) => p.tunnel && doorSquare(p) === c)
  if ((pen && isBelow(park, c)) || (mouthsOf(park).includes(c) && [0, 1, 2, 3].some((s) => isBelow(park, BESIDE[4 * c + s]!)))) return WAY_NAMES.tunnel
  return bridgesOf(park).has(c) ? LAY_SAYS.bridge() : isLane(park.kind[c]!) ? WAY_NAMES.back : null
}

/** Whether something of what he can take up lies on a square: a walk he laid, or a tunnel under it. */
const his = (park: FbPark, c: number): Lays | null => (park.byHand?.walk.includes(c) || park.walks?.includes(c) ? 'path' : isBelow(park, c) && !mouthsOf(park).includes(c) ? 'tunnel' : null)
/** `over`: the squares he has pulled over with "Remove". What lies on the first of them says whether it is walk or tunnel. */
export function liftPlan(park: FbPark, over: readonly number[]): LayPlan | null {
  const what = over.reduce<Lays | null>((w, c) => w ?? his(park, c), null), take = over.filter((c) => his(park, c) === what)
  if (what === null) return null
  const action: Action = { type: what === 'path' ? 'walk' : 'dig', put: [], take }, out = act(park, action)
  const says = what === 'tunnel' ? `${WAY_NAMES.tunnel}: ` : ''
  return { action, out, cells: take, lines: out.ok ? [line('money', `${says}${out.priceM < 0 ? `+${small(-out.priceM)}` : TAKE_UP}`), ...doesTo(park, out.park)] : [no(park, action, out)] }
}

/** The colour of a back area while the tunnels are shown: a way of the keepers' as they are, and another than theirs. */
export const BACK_INK = '#ff8a3d'
const bands = new WeakMap<Uint8Array, readonly number[]>()
/** The spots (pieces.ts) of a band along every staff path on the ground, joined from square to square: "Show tunnels" lit the tunnels alone, and the yard's card says "by staff path or tunnel" (player c of 2026-12-30). */
export function backBand({ kind }: Pick<FbPark, 'kind'>): readonly number[] {
  let out = bands.get(kind)
  if (out) return out
  const spots: number[] = [], last = SPOT.aCell - 1
  kind.forEach((k, c) => {
    if (!isLane(k)) return
    const on = [0, 1, 2, 3].map((s) => { const n = BESIDE[4 * c + s]!; return n >= 0 && isLane(kind[n]!) ? n - c : 0 }), to = (by: number): boolean => on.includes(by)
    for (let j = 0; j <= last; j++) for (let i = 0; i <= last; i++) {
      const mid = (n: number): boolean => n > 0 && n < last
      if ((mid(i) && mid(j)) || (mid(j) && ((i === 0 && to(-1)) || (i === last && to(1)))) || (mid(i) && ((j === 0 && to(-W)) || (j === last && to(W))))) spots.push(cornerSpot(c) + i + j * SW)
    }
  })
  bands.set(kind, (out = spots))
  return out
}
/** What of the price of a house is for the ways that come with it; null where none do. */
export function waysIn({ pathM, laneM, tunnelM = 0, roundM = 0 }: Laid): string | null {
  const all = ([[pathM + roundM, 'a path'], [laneM, 'a staff path'], [tunnelM, 'tunnels']] as const).filter(([m]) => m >= 0.05)
  return all.length ? HAND_SAYS.includes(all.reduce((m, x) => m + x[0], 0), all.map((x) => x[1]).join(' and ')) : null
}
