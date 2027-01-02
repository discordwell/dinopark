/**
 * The gondola in the player's hand (R288): drawn click by click from a station to a station, its towers dragged where he
 * wants them, ridden once by an empty cabin before anybody else, opened, dressed and changed again. What a click would do
 * is asked of src/core/view/lineView.ts and is what the click then does; until the last click it is only chalk and costs
 * nothing, so it can be drawn long before there is money for it, put down, and gone on with.
 */
import { lineInk } from '../../assets/looks/brochure/gondola/index.ts'
import { CABIN_KINDS, CABIN_ROUND, LINE, LINE_CABINS, LINE_DRAW, type CabinKind } from '../../core/data/gondola.ts'
import { CELL_WORLD_METRES as M } from '../../core/data/scale.ts'
import { cabinsFirst, cabinsMost, divesOf, elsewhere, goesOut, postersOf, headM, lineById, postAt, readLine, readLines, ropeAt, ropeOf, type LineReading } from '../../core/frontback/line.ts'
import type { Mark } from '../../core/frontback/rideSight.ts'
import { LEAST_LINE_M, lineCells, linePrice, postCells, soldM, stationNearest, type LineSet } from '../../core/frontback/lineAct.ts'
import { cellOf, openTo, xOf, yOf, type FbLine, type FbPark, type LinePost } from '../../core/frontback/park.ts'
import { SEAT_WORDS } from '../../core/view/seatWords.ts'
import { NOTHING_HELD, aimAt, bringTo, drawnPriceM, leastDrawnM, lineDoes, lineGain, lineSays, litFor, litForGlass, markSays, pulledTo, readDrawn, rideSentence, settingsFor, sightName, stationsFor, stuckAt, swapDoes, thrillMade, towerTurned, withAim, withoutPost, type Aim, type HandRow, type Hold, type LineDoes, type Setting } from '../../core/view/lineView.ts'
import { act, type Action } from '../../core/frontback/actions.ts'
import { noSays } from '../../core/view/noWords.ts'
import { NO_ROOM_FOR, createRoomWatch } from '../../core/view/roomFor.ts'
import { LINE_CARD, LINE_HAND, LINE_TILES, SWAP, POST_SAYS, THEME_LINE, THEME_NAME, WORKS_CALLED } from '../../core/view/lineWords.ts'
import { createGondolaScene, type DrawnLine } from '../builder/gondolaScene.ts'
import { esc, money } from '../builder/panels.ts'
import type { ShelfTile } from '../builder/shelves.ts'
import type { OneRideHand, OneRideHost } from './rideHand.ts'
import { createRideMarks, type RideBoard, type RideMark } from './rideMarks.ts'
import { placeBy, towerIn } from '../../core/frontback/tunnelWay.ts'
import { createGoldEdge, redOf } from './goldEdge.ts'
import { FITS_EDGE } from '../builder/edgeMark.ts'
import { inGlass } from '../../core/frontback/tunnel.ts'
import { glassCard } from '../../core/view/tunnelView.ts'
import { TUNNEL_HAND } from '../../core/view/tunnelWords.ts'
import { GLASS_ANSWERS } from '../../core/data/tunnel.ts'
import { cabinAt, roundFor, type Round } from '../../core/frontback/cabins.ts'
import { CABIN_GOES, cabinNow, endsAt } from './cabinNow.ts'
import { blindsDown, tunnelsBy } from '../../core/frontback/tunnel.ts'
import type { GlassNow, Passer } from './atGlass.ts'
import { createLineCard, soFar, type LineCardView } from './lineCard.ts'

const CSS = `
.fb-line-next{display:grid;grid-template-columns:1fr 1fr 1fr;gap:4px;margin-top:2px}
.fb-line-next button[data-next=glass]{grid-column:1/-1}
.fb-line-next button{padding:4px 2px;font-size:12px;line-height:1.15}
.fb-line-next button small{display:block;font-weight:600;color:#45616a}
/* A key's letter: a small grey Q was read as a 0 (d 73 of the fourth jobs, 2026-12-30). */
.fb-line-next button kbd{display:block;width:max-content;margin:2px auto 0;padding:0 5px;font:700 14px/1.25 var(--b-type);border:1.5px solid currentColor;border-radius:var(--b-round-key)}
.fb-line-say{font-size:12px;line-height:1.3;color:#45616a;margin-top:2px}
`
const TILE_ICON = '<svg viewBox="0 0 36 36" aria-hidden="true"><path d="M2 9L34 5" stroke="#123849" stroke-width="2"/><path d="M18 7v6" stroke="#123849" stroke-width="2.4"/><rect x="8" y="12" width="20" height="17" rx="5" fill="#ed4034" stroke="#123849" stroke-width="2.2"/><path d="M10 15h16v6H10z" fill="#fff5d5" stroke="#123849" stroke-width="1.6"/><path d="M18 15v6" stroke="#123849" stroke-width="1.6"/></svg>'
const iconOf = (l: FbLine): string => TILE_ICON.replace('#ed4034', lineInk[l.ink.cabins])

const NOTHING_DONE: LineDoes = { guests: 0, loses: [] }
/** Squares a second the test cabin rides, at least and at most, so that a ride takes about so many seconds; and metres of half height its window shows. */
const RIDE = { squares: [0.9, 1.7], seconds: 19, half: 28 }
/** Half the view's height, in metres, from which the stations' boards can be read. */
const BOARDS_WITHIN = 240
/** Half the view's height, metres, within which a cabin is heard as it dives (R361), and seconds between two of them. */
const HEARD_WITHIN = 170, DIVES_APART = 2.5
/** Milliseconds of a frame in which a way in for the glass is looked for. */
const LEAD_MS = 5
/** Pixels off a tower or a cable a press still takes it: the tower from farther off, so that a press meant for one never sets a second beside it (day-6, D250). `station`: a station is so much larger. */
const GRAB = { post: 21, cable: 7, station: 0.7 }

interface Draft extends Hold {
  /** Whole, and waiting for the money. */
  readonly closed: 'station' | 'ring' | null
}
interface Drag { readonly line: number | null; readonly i: number; readonly fresh: boolean; readonly high: boolean; readonly posts: readonly LinePost[]; /** Its place among `posts`. */ readonly at: number; readonly settings: readonly Setting[]; /** Where the pointer was when this was worked out. */ readonly key: string }

/**
 * What stays drawn as the hand lets go: a line half drawn waits for him, one that ends at a station is whole again, one gone on with is as it stands, and one
 * station by itself is no line and is gone (breeds-1: its chalk stood at a gate for the rest of the game).
 */
export const leftDrawn = <D extends Draft>(draft: D, aside: D): D =>
  (draft.of ? aside : draft.posts.length < 2 ? { ...draft, ...NOTHING_HELD, closed: null } : draft.closed === null && draft.posts.at(-1)!.what === 'station' ? { ...draft, closed: 'station' } : draft)
/** A drawing taken up again, all of it: its last station had gone as he did, and with one right click more the rest of a short one (day-6, 2026-12-26, D250). A round one is open again behind its last tower. */
export const takenUp = <D extends Draft>(draft: D): D => (draft.closed ? { ...draft, closed: null } : draft)
/** The last piece back: a mouth goes with the glass before it. */
export const lessOne = <D extends Draft>(draft: D): D => ({ ...draft, posts: draft.posts.slice(0, draft.posts.at(-1)!.what === 'mouth' ? -2 : -1), closed: null })

export interface LineHand extends OneRideHand {
  /** A gondola's station into the hand, as from its tile; one that is there stays. */
  lays(): void
  /** The homes its lines go through in glass, and what goes through them now. */
  glass(): readonly GlassNow[]
}
export function createLineHand(host: OneRideHost): LineHand {
  const style = document.createElement('style')
  style.textContent = CSS
  host.overlay.append(style)
  const over = createRideMarks(host, (id) => (id === 'plan' ? planPressed() : tool.open(id)))
  const scene = createGondolaScene()

  let draft: Draft = { ...NOTHING_HELD, closed: null }
  /** What was drawn before a standing line was gone on with: there again after. */
  let aside: Draft = draft
  /** The drawing as it was before each thing that was done to it, the last last: for the key that takes back. */
  let earlier: Draft[] = []
  const changes = (): void => { earlier = [...earlier.slice(-39), draft] }
  const leave = (): void => { inHand = false; if (draft.of || draft.posts.length < 2) earlier = []; const next = leftDrawn(draft, aside); if (next !== draft) { draft = next; aimKey = '' } }
  let inHand = false
  /** Other cabins, chosen in the list of the open card. */
  let swap: CabinKind | null = null, swapKept: { readonly park: FbPark; readonly line: FbLine; readonly kind: CabinKind; readonly says: string } | null = null
  const swapSays = (park: FbPark, line: FbLine, kind: CabinKind): string => {
    if (swapKept?.park !== park || swapKept.line !== line || swapKept.kind !== kind) swapKept = { park, line, kind, says: SWAP.says(swapDoes(park, line, kind, host.per ?? 1, ...(host.does ? [null] as const : []))) }
    return swapKept.says
  }
  let card: number | 'drawn' | null = null
  /** A line's card has just come up: the line is brought out from under it. */
  let bring = false
  /** He has dragged a post or gone on with a line: the card need not say how. */
  let knows = false
  /** The post last picked on the open line. */
  let picked: number | null = null
  let drag: Drag | null = null
  /** Where the pointer took hold of it, on the ground behind it, and where it stood then. */
  let hold: Parameters<typeof pulledTo>[0] | null = null
  /** What a press where the pointer is would take up. */
  let under: { readonly i: number; readonly fresh: boolean } | null = null
  /** The line as it was when a post of it was taken up, and whether the pointer has gone anywhere since. */
  let dragFrom: readonly LinePost[] = [], moved = false
  let test: { line: number | null; s: number; seen: number } | null = null
  /** What the rides before said, by line. */
  const last = new Map<number | 'drawn', { view: number; thrill: number; riders: number }>()
  const before = new Map<number | 'drawn', { view: number; thrill: number; riders: number }>()
  let aim: Aim | null = null, aimKey = ''

  const lines = (): readonly FbLine[] => host.park().lines ?? []
  /** Those from zone to zone that stand here as well: opened, changed and named here as this ground's own; they are drawn all together (areas/farScene.ts). */
  const farHere = (): readonly FbLine[] => (host.park().farLines ?? []).filter((l) => l.posts.some((p) => !elsewhere(p)))
  const standing = (): readonly FbLine[] => { const far = farHere(); return far.length ? [...lines(), ...far] : lines() }
  const byId = (id: number): FbLine | undefined => standing().find((l) => l.id === id)
  /** Where it is marked on this ground: at the first station it has here. */
  const markedAt = (l: FbLine): LinePost => l.posts.find((p) => p.what === 'station' && !elsewhere(p)) ?? l.posts[0]!
  const openLine = (): FbLine | null => (typeof card === 'number' ? byId(card) ?? null : null)
  /** The line the card and the marks are about as it stands this moment, a drag included. */
  const shape = (): { posts: readonly LinePost[]; ring: boolean; line: FbLine | null } | null => {
    const line = openLine()
    if (drag) return { posts: drag.posts, ring: line ? line.ring : draft.closed === 'ring', line }
    if (line) return { posts: line.posts, ring: line.ring, line }
    if (inHand && aim && !aim.fault) return { posts: withAim(draft.posts, aim), ring: aim.closes === 'ring', line: null }
    return draft.posts.length ? { posts: draft.posts, ring: draft.closed === 'ring', line: null } : null
  }
  const readKept = new WeakMap<FbPark, Map<string, LineReading | null>>()
  const read = (posts: readonly LinePost[], ring: boolean, line: FbLine | null): LineReading | null => {
    const park = host.park()
    let of = readKept.get(park)
    if (!of) readKept.set(park, (of = new Map()))
    const key = `${line?.id ?? draft.of?.id}:${line?.cabin}:${line?.cabins}:${line?.fareM}:${line?.theme}:${ring}:${JSON.stringify(posts)}`
    let r = of.get(key)
    if (r === undefined) of.set(key, (r = readDrawn(park, posts, ring, line ?? draft.of)))
    return r
  }

  const at = (): { x: number; y: number } | null => { const p = host.point(); return p ? { x: p.x / M, y: p.z / M } : null }
  /** What the hand would do now, worked out again only when the pointer has come to another square or the draft has changed. */
  const aimNow = (): Aim | null => {
    const p = at()
    if (!inHand || !p || !host.pointer().plan) { aim = null; aimKey = ''; return null }
    const key = `${Math.floor(p.x * 2)},${Math.floor(p.y * 2)}:${draft.next}:${JSON.stringify(draft.posts)}`
    if (key !== aimKey || parkOf !== host.park()) { aimKey = key; parkOf = host.park(); aimedAt = p; aim = ledAt(parkOf, p) }
    return aim
  }
  /** With glass that does not get in from the last post: the tower from which it does (tunnelWay.ts towerIn), in gold, and a press there sets that one. Looked for while the page draws, and there till the line is another. */
  let lead: { readonly park: FbPark; readonly posts: readonly LinePost[]; readonly cells: ReadonlySet<number>; readonly cell: number; readonly steps: ReturnType<typeof towerIn>; found?: LinePost | null } | null = null
  const leadNow = (): LinePost | null => (lead && draft.next === 'glass' && lead.park === host.park() && lead.posts === draft.posts ? lead.found ?? null : null)
  const ledAt = (park: FbPark, p: { readonly x: number; readonly y: number }): Aim | null => {
    const to = aimAt(park, draft, p), gold = leadNow()
    if (!gold || !to?.fault) return to
    const q = postAt(gold)
    return Math.abs(q.x - p.x) < 1 && Math.abs(q.y - p.y) < 1 ? aimAt(park, { ...draft, next: 'low' }, q) : { ...to, would: gold }
  }
  const seeksLead = (a: Aim | null): void => {
    const park = host.park(), p = at(), place = a?.fault?.code === 'glass' && a.fault.why === 'reach' && p ? placeBy(park, p) : null, cell = p ? cellOf(Math.floor(p.x), Math.floor(p.y)) : -1
    if (place && p && !(lead?.park === park && lead.posts === draft.posts && lead.cells === place.cells && (lead.cell === cell || lead.found !== null))) lead = { park, posts: draft.posts, cells: place.cells, cell, steps: towerIn(park, draft.posts, p, draft.of?.id ?? -1) }
    if (!lead || lead.found !== undefined || draft.next !== 'glass') return
    for (const end = performance.now() + LEAD_MS; lead.found === undefined && performance.now() < end; ) { const s = lead.steps.next(); if (s.done) { lead.found = s.value; aimKey = '' } }
  }
  let parkOf: FbPark | null = null
  let aimedAt: { x: number; y: number } | null = null
  /** Where nothing stands as he points, the nearest that would: a tower, or with a station in the hand its ground. */
  const goldNow = (a: Aim | null): LinePost | null => (a?.off ? a.would ?? null : !a?.fault || !aimedAt ? null : a.would ?? (a.station && !a.onPath ? stationNearest(host.park(), aimedAt, draft.of?.id ?? -1, draft.posts, stationsFor(host.park(), draft))?.post ?? null : null))

  /** What is drawn as the act that lays it: a new line, or the standing one that is gone on with. */
  const layOf = (posts: readonly LinePost[], ring: boolean): Extract<Action, { type: 'line'; do: 'lay' }> => ({ type: 'line', do: 'lay', id: draft.of && draft.of.id >= 0 ? draft.of.id : null, ...(draft.of?.home ? { home: draft.of.home } : {}), posts, ring })
  /** The whole line bought, with what is in the purse; or kept drawn until there is enough. */
  const build = (): void => {
    if (!draft.closed) return
    const { posts, closed, of } = draft
    const had = new Set(standing().map((l) => l.id)), next = host.park().nextId
    if (!host.act(layOf(posts, closed === 'ring'))) {
      // What was added to a standing line stays in the hand, all of it but the post that ended it: it had been left lying as "Your drawing" and was wiped by the click to see it (day-4, 2026-12-26).
      if (of) { draft = { ...draft, closed: null, posts: closed === 'ring' ? posts : posts.slice(0, -1) }; inHand = true; aimKey = '' } else card = 'drawn'
      return
    }
    host.play('ui.cash')
    const id = of && byId(of.id) ? of.id : standing().find((l) => !had.has(l.id))?.id ?? next
    if (!of) draft = { ...NOTHING_HELD, closed: null }
    earlier = []
    leave()
    card = id
    bring = true
    picked = null
    host.opened()
    ride()
  }
  const ride = (): void => {
    const s = shape()
    if (!s || s.posts.length < 2) return
    const key = card ?? 'drawn', r = read(s.posts, s.ring, s.line)
    if (last.has(key)) before.set(key, last.get(key)!)
    if (r) last.set(key, { view: r.view, thrill: r.thrill, riders: r.riders })
    test = { line: s.line?.id ?? null, s: 0, seen: 0 }
    host.play('ui.click')
  }
  const setLine = (set: LineSet): boolean => typeof card === 'number' && host.act({ type: 'line', do: 'set', id: card, set })

  /** The post or the cable under the pointer, of the line that is open or being drawn. */
  const grabbed = (): { i: number; fresh: boolean; /** Of the cable: over which place. */ at?: { x: number; y: number } } | null => {
    const s = shape(), p = host.pointer()
    if (!s || !p.plan) return null
    const own = inHand ? draft.posts : s.posts, park = host.park()
    let best: { i: number; d: number } | null = null
    own.forEach((post, i) => {
      const q = postAt(post), foot = host.screenOf(q.x * M, q.y * M, 0), head = host.screenOf(q.x * M, q.y * M, headM(park, post))
      if (!foot || !head) return
      const t = Math.max(0, Math.min(1, (p.y - foot.y) / (head.y - foot.y || 1)))
      const d = Math.hypot(p.x - (foot.x + (head.x - foot.x) * t), p.y - (foot.y + (head.y - foot.y) * t)) * (post.what === 'station' ? GRAB.station : 1)
      if (d < GRAB.post && (!best || d < best.d)) best = { i, d }
    })
    if (best) return { i: (best as { i: number }).i, fresh: false }
    if (inHand) return null
    const rope = ropeOf(park, s)
    for (let k = 0; k <= rope.long * 3; k++) {
      const q = ropeAt(rope, k / 3), on = host.screenOf(q.x * M, q.y * M, q.h)
      if (on && !rope.spans[q.span]!.glass && Math.hypot(on.x - p.x, on.y - p.y) < GRAB.cable) return { i: rope.spans[q.span]!.from, fresh: true, at: { x: q.x, y: q.y } }
    }
    return null
  }

  let doesKept: { of: FbPark; key: string; does: LineDoes } | null = null
  const does = (park: FbPark, posts: readonly LinePost[], ring: boolean): LineDoes => {
    const key = `${ring}${JSON.stringify(posts)}`
    if (doesKept?.of !== park || doesKept.key !== key) doesKept = { of: park, key, does: host.does?.({ ...layOf(posts, ring), set: { open: true } }) ?? lineDoes(park, posts, ring, draft.of) }
    return doesKept.does
  }

  // ---------------------------------------------------------------- the marks over the park

  /** Where a mark stands: over the thing seen, on the works that show. */
  const placeOf = (park: FbPark, m: Mark): { x: number; z: number; y: number } | null => {
    if (m.mark === 'works') return m.spot ? { x: m.spot.x * M, z: m.spot.y * M, y: 4 } : { x: (xOf(m.cell) + 0.5) * M, z: (yOf(m.cell) + 0.5) * M, y: 4 }
    if (m.mark !== 'sight') return null
    const s = shape()
    if (!s) return null
    if (m.thing.pen === null) {
      const p = ropeAt(ropeOf(park, s), m.at)
      let best = m.thing.boxes[0]!, d = Infinity
      for (const b of m.thing.boxes) { const dx = (b[0] + b[2]) / 2 - p.x, dy = (b[1] + b[3]) / 2 - p.y; if (dx * dx + dy * dy < d) { d = dx * dx + dy * dy; best = b } }
      return { x: ((best[0] + best[2]) / 2) * M, z: ((best[1] + best[3]) / 2) * M, y: 3 }
    }
    const b = m.thing.boxes[0]!
    return { x: ((b[0] + b[2]) / 2) * M, z: ((b[1] + b[3]) / 2) * M, y: 16 }
  }
  const marksNow = (): RideMark[] => {
    const s = shape(), park = host.park(), r = s && (card !== null || inHand || drag) ? read(s.posts, s.ring, s.line) : null
    return (r?.marks ?? []).flatMap((m) => {
      if ((m.mark !== 'sight' && m.mark !== 'works') || (test && m.at > test.s)) return []
      const at = placeOf(park, m)
      return at ? [{ key: m.mark === 'sight' ? m.thing.key : `works:${m.what}:${m.cell}`, at, picture: m.mark === 'sight' ? 'eye' as const : 'crossed' as const, worth: m.worth, says: markSays(park, m) }] : []
    })
  }
  /** Each open line's name and the best View it ever had, over its first station; a click on it opens its card. */
  /** What lies here drawn and is in nobody's hand, as the coaster's (coasterHand.ts): whole its card opens, half laid the hand goes on with it. */
  const planned = (): boolean => !inHand && !draft.of && draft.posts.length > 1
  const openPlan = (): void => {
    if (!draft.closed) return takeUp()
    if (card !== 'drawn') { putAway(); card = 'drawn'; bring = true; host.opened(); host.play('ui.click', 0.7) }
  }
  const planM = (): number => drawnPriceM(host.park(), draft.posts, draft.closed === 'ring')
  const planPressed = (): void => {
    const no = draft.closed && (stuck()?.says ?? does(host.park(), draft.posts, draft.closed === 'ring').no)
    if (draft.closed && !no && planM() <= host.cashM() + 1e-9) return build()
    const whole = draft.closed
    openPlan()
    if (whole) host.no(no || LINE_HAND.short(planM(), host.cashM()))
  }
  const planBoard = (): RideBoard[] => {
    if (!planned()) return []
    const p = postAt(draft.posts[0]!)
    return [{ id: 'plan', at: { x: p.x * M, z: p.y * M, y: 25 }, name: draft.closed ? LINE_TILES.drawn : LINE_TILES.go, best: draft.closed ? money(planM()) : '' }]
  }
  const boardsNow = (half: number): RideBoard[] => (inHand || test || half > BOARDS_WITHIN ? [] : [...planBoard(), ...standing().filter((l) => l.open).map((l) => {
    const p = postAt(markedAt(l))
    return { id: l.id, at: { x: p.x * M, z: p.y * M, y: postersOf(host.park(), l).length ? 37 : 25 }, name: l.name, best: Math.max(l.best, read(l.posts, l.ring, l)?.view ?? 0) }
  })])

  // ---------------------------------------------------------------- what is clicked

  const place = (): void => {
    const a = aimNow()
    if (!a || a.fault || a.off) return host.play('ui.refuse')
    const posts = withAim(draft.posts, a), pressed = at(), tower = a.add.at(-1), priceM = drawnPriceM(host.park(), posts, a.closes === 'ring', draft.of), paid = priceM <= host.cashM() + 1e-9
    // What is added to a standing line waits in the hand for the money, not on the ground.
    if (a.closes && draft.of && (!paid || does(host.park(), posts, a.closes === 'ring').no)) return host.play('ui.refuse')
    changes()
    const { pressed: _, ...held } = draft
    draft = { ...held, ...(pressed && tower?.what === 'mast' ? { pressed: { ...pressed, post: tower } } : {}), posts, closed: a.closes, next: a.closes || draft.next === 'station' || (draft.next === 'glass' && a.add.some((p) => p.what === 'mouth')) ? 'low' : draft.next }
    aimKey = ''
    if (a.closes || a.station) host.play('build.station')
    host.play('line.tower', 1, { count: posts.length })
    if (!a.closes) { const [end] = postCells(posts.at(-1)!); return end === undefined ? undefined : host.clears(end) }
    inHand = false
    // What is added to a standing line is built by the click that ends it, as the hand has said. A new one lies whole on the
    // ground, still only drawn, until "Build it" on its card: with the money there it had been paid the moment its last station
    // was set, and without it had asked (zoo-2, $13.7M).
    if (draft.of) return build()
    card = 'drawn'
    bring = true
    host.opened()
  }
  /** The card put away, for whatever reason. The line is open from then on: nobody forgets one behind a shut gate. */
  const putAway = (): void => {
    const line = openLine()
    card = null
    test = null
    picked = null
    swap = null
    if (line && !line.open && host.act({ type: 'line', do: 'set', id: line.id, set: { open: true } })) host.play('line.open')
  }
  const takeUp = (): void => {
    putAway()
    inHand = true
    draft = takenUp(draft)
    aimKey = ''
    host.opened()
    host.trays()
    host.play('ui.pick')
  }
  /** A standing line gone on with from an end of it. */
  const goOn = (line: FbLine, from: number): void => {
    knows = true
    if (!draft.of) aside = draft
    earlier = []
    draft = { posts: from === 0 ? [...line.posts].reverse() : line.posts, next: 'low', closed: null, of: line }
    aimKey = ''
    inHand = true
    card = null
    picked = null
    host.opened()
    host.trays()
    host.play('ui.pick')
  }
  const NEXT = ['low', 'high', 'station', 'glass'] as const
  /** Through whoever lives where he points, in glass (R351); pressed again, a tower as before. */
  const glazes = (): void => {
    if (!inHand || !draft.posts.length || goesOut(draft.posts)) return
    draft = { ...draft, next: draft.next === 'glass' ? 'low' : 'glass' }
    aimKey = ''
    host.play('ui.click', 0.6)
  }
  const onKey = (e: KeyboardEvent): void => { if (e.code === 'KeyG' && !e.repeat && !(e.target instanceof HTMLInputElement)) glazes() }
  window.addEventListener('keydown', onKey)
  /** A post taken up: every place it could stand worked out once, for the plan to light and the post to go to. */
  const take = (line: FbLine | null, i: number, fresh: boolean, high: boolean): void => {
    const ring = line ? line.ring : draft.closed === 'ring'
    drag = { line: line?.id ?? null, i, fresh, high, posts: dragFrom, at: i, key: '', settings: settingsFor(host.park(), { posts: dragFrom, ring }, line?.id ?? draft.of?.id ?? -1, i, fresh, high) }
  }
  /** It goes to the place nearest the pointer. */
  const set = (at_: { x: number; y: number }): void => {
    const p = hold ? pulledTo(hold, at_) : at_, key = `${Math.floor(p.x * 2)},${Math.floor(p.y * 2)}`
    if (!drag || drag.key === key) return
    const line = drag.line === null ? null : byId(drag.line) ?? null
    const to = bringTo(host.park(), { posts: dragFrom, ring: line ? line.ring : draft.closed === 'ring' }, drag.line ?? draft.of?.id ?? -1, drag.i, drag.fresh, drag.high, drag.settings, p)
    if (to && JSON.stringify(to.posts) !== JSON.stringify(drag.posts)) moved = true
    drag = { ...drag, key, ...(to ?? {}) }
  }
  const lineCard = createLineCard(host.overlay, {
    rename: (name) => void setLine({ name }),
    act(action, data) {
      const line = openLine(), s = shape(), r = s && read(s.posts, s.ring, s.line)
      switch (action) {
        case 'x':
          putAway()
          break
        case 'ride': return ride()
        case 'skip': test = null; break
        case 'seat': if (line) host.sits?.(line.id); break
        case 'open': if (setLine({ open: true })) host.play('line.open'); break
        case 'build': return build()
        case 'mark': {
          const m = r?.marks[Number(data.i)], p = m && placeOf(host.park(), m)
          if (p) host.look(p.x, p.z)
          break
        }
        case 'fare': if (r) setLine({ fareM: Math.max(0, r.fareM + Number(data.by) * LINE_DRAW.fareStepM) }); break
        case 'cabins': if (line) setLine({ cabins: line.cabins + Number(data.by) }); break
        case 'ink': setLine({ ink: { [data.part!]: data.ink } }); break
        case 'swap': if (swap && setLine({ cabin: swap })) host.play('line.open'); swap = null; break
        case 'keep': swap = null; host.play('ui.click', 0.6); break
        case 'set':
          // Chosen, they are told before they are paid for (D115).
          if (data.set === 'cabin') { swap = line && data.value !== line.cabin ? data.value as CabinKind : null; host.play('ui.click', 0.6); break }
          if (setLine({ [data.set!]: data.value }) && data.set === 'tune' && line) { const p = postAt(markedAt(line)); host.playTune(data.value as FbLine['tune'], { x: p.x * M, z: p.y * M }, 1) }
          break
        case 'theme': if (line && r?.themes[0]) setLine(line.theme ? { theme: null } : { theme: r.themes[0], ...(line.named ? {} : { name: THEME_LINE[r.themes[0]] }) }); break
        case 'back': if (host.act({ type: 'line', do: 'back' })) { if (!openLine()) card = null; test = null; picked = null } break
        case 'sell': if (line && host.act({ type: 'sell', id: line.id, back: true })) { card = null; test = null; host.play('ui.cash') } break
        case 'height': {
          const post = line && picked !== null ? line.posts[picked] : undefined, high = data.high === '1'
          // The height it has already is no no.
          if (line && post?.what === 'mast' && post.high !== high) host.act(towerTurned(line, picked!, high))
          break
        }
        case 'onward': if (line && picked !== null) goOn(line, picked); break
        case 'down': if (line && picked !== null && host.act({ type: 'line', do: 'lay', id: line.id, ring: line.ring, posts: withoutPost(host.park(), line, picked) })) picked = null; break
        case 'blinds': if (setLine({ blinds: data.down === '1' })) host.play('ui.click', 0.7); break
      }
    },
  })
  /** The numbers to tell the change from: the last ride's while the line is changed after it, else those of the ride before. */
  const since = (key: number | 'drawn', r: LineReading): { view: number; thrill: number; riders: number } | null => {
    const rode = last.get(key)
    return rode && (Math.abs(rode.view - r.view) > 0.04 || Math.abs(rode.thrill - r.thrill) > 0.04 || rode.riders !== r.riders) ? rode : before.get(key) ?? null
  }
  const kinds = (): readonly CabinKind[] => CABIN_KINDS.filter((k) => openTo(host.park()) >= CABIN_ROUND[k])

  /** What is wrong with the whole line that is only drawn, asked anew when it or the zoo has changed. */
  let judged: { readonly park: FbPark; readonly posts: readonly LinePost[]; readonly is: ReturnType<typeof stuckAt> } | null = null
  const stuck = (): ReturnType<typeof stuckAt> => {
    if (!draft.closed || draft.of) return null
    const park = host.park(), { posts } = draft
    if (judged?.park !== park || judged.posts !== posts) judged = { park, posts, is: stuckAt(park, { posts, ring: draft.closed === 'ring' }) }
    return judged.is
  }
  /** Why the tower that is picked cannot be low, or high, or gone; null for each that can. Asked anew when the zoo or the pick has changed. */
  let towerKept: { readonly park: FbPark; readonly line: FbLine; readonly i: number; readonly no: NonNullable<LineCardView['tower']>['no'] } | null = null
  const towerNo = (park: FbPark, line: FbLine, i: number): NonNullable<LineCardView['tower']>['no'] => {
    if (towerKept?.park === park && towerKept.line === line && towerKept.i === i) return towerKept.no
    // For want of money the button says so by its price.
    const rich = { ...park, cashM: 1e6 }, why = (a: Action): string | null => { const out = act(rich, a); return out.ok || out.refusal.code === 'same' ? null : noSays(park, a, out.refusal, { cashM: host.cashM(), monthM: null }) }
    towerKept = { park, line, i, no: { low: why(towerTurned(line, i, false)), high: why(towerTurned(line, i, true)), out: why({ type: 'line', do: 'lay', id: line.id, ring: line.ring, posts: withoutPost(park, line, i) }) } }
    return towerKept.no
  }
  const cardView = (): LineCardView | null => {
    const s = shape()
    // While it is drawn the card shows what it is worth so far; whole or standing, everything.
    if (!s || (card === null && !(drag && !inHand))) return null
    const r = read(s.posts, s.ring, s.line)
    if (!r) return null
    const park = host.park(), key = card ?? 'drawn', { line } = s, riding = test ? test.s : null
    const at_ = line && picked !== null ? line.posts[picked] : undefined, tower = at_ && at_.what !== 'station' ? at_ : null
    const theme = r.themes[0]
    return {
      id: line ? line.id : 'drawn', name: line ? line.name : null, ...(line && !goesOut(line.posts) && host.seat?.() ? { seat: SEAT_WORDS.cabin } : {}), line, reading: r, per: host.per ?? 1, sentence: rideSentence(park, s, r), made: thrillMade(park, r, line?.cabin), says: r.marks.map((m) => markSays(park, m)), riding: riding !== null, at: riding, told: riding === null && !inHand,
      before: since(key, r), crowd: LINE_CARD.crowd, here: line?.open ? host.here?.(line.id) ?? null : null,
      gain: line?.open && !host.does ? lineGain(park, line) : null,
      build: line || !draft.closed ? null : { priceM: drawnPriceM(park, s.posts, s.ring), paid: drawnPriceM(park, s.posts, s.ring) <= host.cashM() + 1e-9, guests: does(park, s.posts, s.ring).guests, cuts: does(park, s.posts, s.ring).cuts ?? null, takes: does(park, s.posts, s.ring).takes ?? null, says: (does(park, s.posts, s.ring).says ?? []).map((q) => q.text), stuck: stuck()?.says ?? does(park, s.posts, s.ring).no ?? null },
      backM: park.lineBack && line && park.lineBack.id === line.id && (!line.open || backUntil > clock) ? park.lineBack.priceM : null,
      sellM: !line || (!line.open && park.lineBack?.id === line.id && park.lineBack.was === null) ? null : soldM(line), out: goesOut(s.posts), cabinsMost: line ? cabinsMost(line, r.long) : 0, cabinM: line && line.cabins >= cabinsFirst(r.long) ? LINE_CABINS.priceM : 0, kinds: kinds(), kindM: (k) => (line?.cabins ?? 0) * LINE_CABINS.kindM[k], swap: line && swap && swap !== line.cabin ? { kind: swap, says: swapSays(park, line, swap) } : null,
      theme: line?.open && theme ? { tag: theme, label: line.theme ? LINE_CARD.themed(THEME_NAME[line.theme], themeBrings(park, line, line.theme)) : LINE_CARD.theme(line.named ? null : THEME_LINE[theme], THEME_NAME[theme], themeBrings(park, line, theme)), on: line.theme !== undefined } : null,
      cashM: host.cashM(), hint: !knows, onward: line !== null && !line.ring && riding === null && picked !== null && (picked === 0 || picked === line.posts.length - 1), tower: tower ? { n: picked!, high: tower.what === 'mouth' ? null : tower.high, raiseM: LINE.priceM.high - LINE.priceM.low, no: towerNo(park, line!, picked!) } : null, glass: line ? glassCard(park, line, r, false) : null,
    }
  }
  /** Guests a day a theme adds, here. */
  const themeBrings = (park: FbPark, line: FbLine, theme: NonNullable<FbLine['theme']>): number => {
    const { theme: _, ...bare } = line
    return Math.round((readLine(park, { ...bare, theme }).guests - readLine(park, bare).guests) / (host.per ?? 1))
  }
  /** What the line drawn so far is worth, the post in hand with it. */
  const farNow = (): string => {
    const s = shape(), r = s && s.posts.length > 1 ? read(s.posts, s.ring, null) : null
    return r ? soFar(r, r.marks.map((m) => markSays(host.park(), m)), LINE_CARD.crowd, thrillMade(host.park(), r, draft.of?.cabin)) : ''
  }
  /** What was last done can be taken back for so many seconds. */
  let halfNow = 0, clock = 0, backUntil = 0, tickWas = -1, backOf: unknown = null
  const BACK_SECONDS = 12

  let ridden = 0, diveAt = -9
  /** The cabin he sits in himself (R405), and which is at an end of its line next, asked anew each tick. */
  let mine: { readonly ride: number; readonly k: number } | null = null
  let nextOf: { readonly round: Round; readonly cabins: number; readonly now: number; readonly is: { readonly k: number; readonly at: number; readonly post: number } | null } | null = null
  const cabinWas = new Map<string, { readonly s: number; readonly way: 1 | -1 }>()
  /** Its row says so where no station of it finds room, before he saves for it (D112). */
  const rooms = createRoomWatch(() => performance.now()), noStation = (park: FbPark): string | null => { const no = rooms.of(park, { ride: true }); rooms.step(); return no && NO_ROOM_FOR.row(no) }
  const edge = createGoldEdge(host, { colour: '#ffb928', icon: FITS_EDGE })
  const tool: LineHand = {
    glass() {
      const park = host.park()
      return lines().filter((l) => l.glass && l.id !== drag?.line && l.id !== draft.of?.id).flatMap((l) => {
        const round = roundFor(park, l), by: Passer[] = l.open ? Array.from({ length: l.cabins }, (_, k) => ({ k, c: cabinAt(round, l, k, ridden) })).filter(({ c }) => c.stand === null).map(({ k, c }) => ({ key: `${l.id}:${k}:${c.leg}`, s: c.s, v: CABIN_GOES, way: c.way })) : []
        if (test?.line === l.id) by.push({ key: 'test', s: test.s, v: 1.4, way: 1, test: true })
        return tunnelsBy(park, l.id).filter((t) => t.place.kind === 'pen' && t.place.lives).map((tunnel): GlassNow => ({ tunnel, does: GLASS_ANSWERS[tunnel.place.lives!].does, worn: readLines(park).get(l.id)?.answers.find((a) => a.pen === tunnel.place.id)?.glass ?? 0, blinds: blindsDown(park, l), cable: true, by }))
      })
    },
    els: [lineCard.el],
    has: (id) => byId(id) !== undefined,
    held: () => drag?.line ?? draft.of?.id ?? null,
    drawnOn: () => (draft.of ? [] : lineCells(draft)),
    tests: () => test !== null,
    // A ride's marks; and what a press there would take up, before it is pressed.
    saysAt(x, y) {
      const sign = over.saysAt(x, y), s = card === null || inHand || drag || test ? null : shape(), g = sign === null && s ? grabbed() : null, post = g && s!.posts[g.i]
      under = post && post.what !== 'mouth' && !(g!.fresh ? inGlass(s!.posts, g!.i) : elsewhere(post)) ? g : null
      return sign ?? (under && post ? (under.fresh ? LINE_HAND.takesCable(LINE.priceM[post.what === 'mast' && post.high ? 'high' : 'low']) : LINE_HAND.takes(post.what === 'station')) : null)
    },
    tunes: () => standing().filter((l) => l.open && l.tune !== 'none').map((l) => { const p = postAt(markedAt(l)); return { tune: l.tune, at: { x: p.x * M, z: p.y * M } } }),
    seat: scene.seat,
    car(id, k) {
      const park = host.park(), l = lineById(park, id), car = scene.cabin(id, k)
      return l && car ? cabinNow(park, l, k, ridden, car, host.riders?.(id, k) ?? 0) : null
    },
    // There is always one of them on its way.
    sooner: () => 0,
    next(id) {
      const park = host.park(), l = lineById(park, id)
      if (!l?.open) return null
      const round = roundFor(park, l), now = Math.floor(ridden)
      if (nextOf?.round !== round || nextOf.cabins !== l.cabins || nextOf.now !== now) {
        let is: { k: number; at: number; post: number } | null = null
        // From either end of it, whichever has one first.
        for (let dt = 0; is === null && dt < round.ticks / l.cabins + 40; dt++) for (let k = 0; k < l.cabins && is === null; k++) { const c = cabinAt(round, l, k, now + dt); if (c.stand !== null && endsAt(l, c) && c.into < LINE_CABINS.standTicks - 6) is = { k, at: now + dt, post: c.stand } }
        nextOf = { round, cabins: l.cabins, now, is }
      }
      if (!nextOf.is) return null
      const p = postAt(l.posts[nextOf.is.post]!)
      return { k: nextOf.is.k, ticks: nextOf.is.at - now, at: { x: p.x * M, z: p.y * M } }
    },
    mine(at) { mine = at },
    fresh: () => (inHand && !draft.of && draft.posts.length === 0 ? { kind: 'line', hold: draft } : null),
    goes: () => (inHand && draft.closed === null ? { kind: 'line', hold: draft, earlier } : null),
    gives() {
      if (!inHand) return
      if (!tool.fresh()) { draft = draft.of ? aside : { ...NOTHING_HELD, closed: null }; earlier = [] }
      inHand = false
      aimKey = ''
    },
    takes(ride) {
      if (ride.kind !== 'line' || draft.posts.length > 0) return false
      aside = draft
      earlier = (ride.earlier ?? []).map((h) => ({ closed: null, ...h }))
      draft = { ...ride.hold, closed: null }
      inHand = true
      aimKey = ''
      return true
    },
    holding: () => inHand,
    showing: () => card !== null,
    shelf() {
      const park = host.park(), tiles: ShelfTile[] = []
      const costs = !draft.posts.length ? 0 : draft.closed || draft.of ? drawnPriceM(park, draft.posts, draft.closed === 'ring', draft.of) : leastDrawnM(park, draft.posts)
      if (draft.closed) tiles.push({ id: 'drawn', name: LINE_TILES.drawn, icon: TILE_ICON, price: LINE_TILES.toBuild(money(costs)), on: card === 'drawn', wanted: costs <= host.cashM() && stuck() === null && !does(park, draft.posts, draft.closed === 'ring').no })
      tiles.push({ id: 'lay', name: draft.posts.length ? LINE_TILES.go : LINE_TILES.start, icon: TILE_ICON, price: draft.posts.length ? (draft.closed ? money(costs) : costs > 0 ? LINE_TILES.from(money(costs)) : '') : noStation(park) ?? LINE_TILES.from(money(LEAST_LINE_M)), dear: draft.posts.length ? costs > host.cashM() : !noStation(park) && LEAST_LINE_M > host.cashM(), on: inHand })
      for (const l of standing()) tiles.push({ id: `line:${l.id}`, name: l.name, icon: iconOf(l), price: l.open ? '' : LINE_CARD.notOpen, on: card === l.id, his: true })
      const under_ = inHand && draft.posts.length ? `<div class="fb-line-next">${NEXT.filter((n) => n !== 'glass' || !goesOut(draft.posts)).map((n) => `<button data-action="next" data-next="${n}" class="${draft.next === n ? 'on' : ''}" ${POST_SAYS[n] ? `title="${esc(POST_SAYS[n])}"` : ''}>${n === 'glass' ? `${esc(TUNNEL_HAND.tile)}<small>${esc(TUNNEL_HAND.does)}<br>${esc(TUNNEL_HAND.costs)}` : `${esc(LINE_TILES[n])}<small>${money(LINE.priceM[n])}`}</small></button>`).join('')}</div>${farNow()}<div class="fb-line-say">${esc(LINE_HAND.back)}</div>` : ''
      return { tab: 'rides', tiles, under: under_ }
    },
    lays() { if (!inHand) takeUp() },
    shelfDid(action, data) {
      if (action === 'next' && data.next) { draft = { ...draft, next: data.next as Draft['next'] }; aimKey = ''; host.play('ui.click', 0.6); return }
      if (action !== 'shelf') return
      const { id = '' } = data
      if (id === 'lay') { if (inHand) { leave(); host.play('ui.click', 0.6) } else takeUp() }
      // It is looked at, and paid for by nothing but the button on its card: a coaster of $43M had been bought by a click to see it (day-2, 2026-12-24).
      else if (id === 'drawn') { if (card === 'drawn') putAway(); else { putAway(); leave(); card = 'drawn'; bring = true; host.opened(); host.play('ui.click', 0.7) } }
      else if (id.startsWith('line:')) { const n = Number(id.slice(5)); if (card === n) putAway(); else tool.open(n) }
    },
    pick() {
      // A press on a post that went nowhere is a click on it.
      drag = null
      if (inHand) { place(); return true }
      const under = !test && planned() ? at() : null
      if (under && draft.posts.some((p) => { const q = postAt(p); return Math.hypot(q.x - under.x, q.y - under.y) < 2 })) { openPlan(); return true }
      if (card === null) return false
      const g = grabbed()
      if (!g || g.fresh) return false
      picked = picked === g.i ? null : g.i
      host.play('ui.click', 0.6)
      return true
    },
    back() {
      if (!inHand) return false
      if (draft.posts.length === (draft.of?.posts.length ?? 0)) { leave(); return true }
      if (draft.next === 'glass') { glazes(); return true }
      changes()
      draft = lessOne(draft)
      aimKey = ''
      host.play('ui.click', 0.7)
      return true
    },
    undo() {
      const line = openLine(), { lineBack } = host.park()
      // Of a standing one that is open: what was last done to it, as the button on its card does.
      if (line) return lineBack?.id === line.id && lineBack.was !== null && host.act({ type: 'line', do: 'back' })
      const was = inHand || card === 'drawn' ? earlier.pop() : undefined
      if (!was) return false
      draft = was
      aimKey = ''
      test = null
      inHand = draft.closed === null
      card = inHand ? null : 'drawn'
      host.play('ui.click', 0.7)
      return true
    },
    steps() {
      if (!drag) return false
      drag = null
      return true
    },
    putDown() {
      const pulled = tool.steps()
      if (!inHand) return pulled
      leave()
      return true
    },
    turn() {
      if (drag) { const line = drag.line === null ? null : byId(drag.line) ?? null, p = at(); take(line, drag.i, drag.fresh, !drag.high); if (p) set(p); return true }
      if (!inHand) return false
      draft = { ...draft, next: NEXT[(NEXT.indexOf(draft.next) + 1) % 3]! }
      aimKey = ''
      host.play('ui.click', 0.6)
      return true
    },
    draws() {
      if (test || (card === null && !draft.posts.length)) return false
      const g = grabbed(), s = shape()
      // A mouth stands where the glass goes in: it is taken out and laid again, never dragged.
      if (!g || !s || s.posts[g.i]!.what === 'mouth' || (g.fresh && inGlass(s.posts, g.i))) return false
      // Nor one that stands in another zone: there it is taken up from that one's ground. A new one is set where the pointer is, on this.
      if (elsewhere(s.posts[g.i]!) && (!g.fresh || cellOf(Math.floor(g.at!.x), Math.floor(g.at!.y)) < 0)) return false
      const was = s.posts[g.i]!, mast = was.what === 'mast' ? was : s.posts.find((p) => p.what === 'mast')
      dragFrom = inHand ? draft.posts : s.posts
      const from = at()
      hold = from && { from, foot: g.fresh ? g.at! : postAt(was) }
      moved = false
      take(s.line, g.i, g.fresh, mast?.what === 'mast' ? mast.high : false)
      return true
    },
    drawn(done) {
      if (!drag) return
      const p = at(), line = drag.line === null ? null : byId(drag.line) ?? null
      if (p) set(p)
      if (!done) return
      const end = drag
      drag = null
      if (!moved) return
      knows = true
      if (line) { if (host.act({ type: 'line', do: 'lay', id: line.id, posts: end.posts, ring: line.ring })) { picked = null; host.play('line.tower', 1, { count: end.at }) } }
      else { changes(); draft = { ...draft, posts: end.posts }; aimKey = ''; host.play('line.tower', 1, { count: end.at }) }
    },
    open(id) {
      if (!byId(id)) return
      if (card !== id) putAway()
      card = id
      bring = true
      leave()
      test = null
      picked = null
      host.opened()
      host.play('ui.click', 0.7)
    },
    close: putAway,
    hand() {
      const park = host.park()
      // What the hand's lines keep off: the last posts, and the cable between them.
      const cableAt = (posts: readonly LinePost[]): { x: number; y: number }[] => posts.slice(-3).flatMap((p, i, of) => {
        const q = postAt(p), y = headM(park, p), next = of[i + 1], n = next && postAt(next), up = next ? headM(park, next) : 0
        return [host.screenOf(q.x * M, q.y * M, 0), ...Array.from({ length: n ? 9 : 1 }, (_, k) => { const f = k / 8; return host.screenOf((q.x + (n ? (n.x - q.x) * f : 0)) * M, (q.y + (n ? (n.y - q.y) * f : 0)) * M, y + (up - y) * (n ? f : 0)) })].filter((at) => at !== null)
      })
      // Over the gold pylon he is sent to nothing is written either: "Click the gold pylon instead", and none was to be seen (2026-12-29).
      const goldAt = (aim_: Aim): { x: number; y: number }[] => { const gold = goldNow(aim_), q = gold && postAt(gold); return q ? [0, headM(park, gold!) / 2, headM(park, gold!)].flatMap((y) => host.screenOf(q.x * M, q.y * M, y) ?? []) : [] }
      // Beside the post, on the side its cable does not come from: the line already drawn is never written over.
      const spot = (post: LinePost, from: LinePost | undefined): { at: { x: number; y: number } | null; left: boolean } => {
        const q = postAt(post), r = post.what === 'station' ? 1 : 0.5, y = headM(park, post) / 2, f = from && postAt(from)
        const left = f !== undefined && f.x - f.y > q.x - q.y + 0.5
        return { at: host.screenOf((q.x + (left ? -r : r)) * M, (q.y + (left ? r : -r)) * M, y), left }
      }
      if (drag) {
        const post = drag.posts[drag.at]!, line = drag.line === null ? null : byId(drag.line) ?? null
        const rows: HandRow[] = [{ icon: 'money', text: line ? LINE_HAND.moves(linePrice(park, drag.posts, line.ring, line).priceM) : ((m) => LINE_HAND.soFar(m, host.cashM()))(draft.closed ? drawnPriceM(park, drag.posts, draft.closed === 'ring', draft.of) : leastDrawnM(park, drag.posts)), bad: false }]
        return { rows, ...spot(post, drag.posts[drag.at - 1] ?? drag.posts[drag.at + 1]) }
      }
      if (!inHand) return null
      const a = aimNow()
      if (!a) return null
      const posts = withAim(draft.posts, a), ring = a.closes === 'ring', post = ring ? posts[0] : a.add.at(-1)
      const rows = lineSays(park, draft, a, a.fault || a.off ? null : readDrawn(park, posts, ring, draft.of), readDrawn(park, draft.posts, false, draft.of), a.closes && !a.fault ? does(park, posts, ring) : NOTHING_DONE, host.cashM())
      if (post && !a.fault && !a.off && !a.closes) rows.push(...(host.spoils?.(post) ?? []))
      if (!draft.posts.length && !a.fault) rows.unshift({ icon: null, text: LINE_HAND.first, bad: false })
      // Under the glass, never over it.
      const low = post?.what === 'mouth' ? a.add.slice(-2).map((p) => { const q = postAt(p); return host.screenOf((q.x + 1) * M, (q.y + 1) * M, 0) }).filter((p) => p !== null).sort((p, q) => q.y - p.y)[0] : undefined
      return { rows, ...(post ? spot(post, posts.at(ring ? -1 : -2)) : { at: { x: host.pointer().x + 14, y: host.pointer().y }, left: false }), works: [...cableAt(posts), ...goldAt(a)], ...(low ? { foot: { x: low.x, y: low.y + 18 } } : {}) }
    },
    marks() {
      if (drag) return [...new Set(drag.settings.flatMap((x) => x.cells))].map((cell) => ({ cell, colour: '#fff8e0', opacity: 0.34 }))
      // The tower a press would take up, lit before it is pressed.
      const s = under && !under.fresh && card !== null && !inHand ? shape() : null, on_ = s?.posts[under!.i]
      if (on_) return postCells(on_).map((cell) => ({ cell, colour: '#ffb928', opacity: 0.85, through: true as const }))
      if (!inHand) return []
      // Where none fits at the pointer, the ground a station fits on.
      const hold: Hold = aim?.fault && aim.station ? { ...draft, next: 'station' } : draft
      const lit = hold.next === 'glass' ? (at() ? litForGlass(host.park(), hold, at()!) : []) : litFor(host.park(), hold)
      // A few squares left in a full park are lit brighter: they are what is looked for.
      const gold = goldNow(aim), on = new Set(gold ? postCells(gold) : [])
      return [...lit.map((cell) => (on.has(cell) ? { cell, colour: '#ffb928', opacity: 0.9, through: true as const } : { cell, colour: '#fff8e0', opacity: lit.length < 60 ? 0.6 : 0.3 })), ...redOf(host.park(), aim?.fault ?? null)]
    },
    frame(tick, seconds, half, mpp) {
      clock += seconds
      ridden = tick
      halfNow = half
      const park = host.park()
      if (park.lineBack !== backOf) { backOf = park.lineBack; backUntil = clock + BACK_SECONDS }
      // While the clock stands nothing of it is lost (R359).
      else if (tick === tickWas && backUntil > clock - seconds) backUntil += seconds
      tickWas = tick
      if (typeof card === 'number' && !openLine()) { card = null; test = null; picked = null }
      if (!drag) seeksLead(aimNow())
      const a = drag ? null : aimNow()
      const gold = goldNow(a), to = gold && postAt(gold)
      edge.at(to && { x: to.x * M, z: to.y * M })
      const dragged = drag?.line ?? null, line = dragged === null ? null : byId(dragged) ?? null
      let drawn: DrawnLine | null = null
      if (drag) drawn = { posts: drag.posts, ring: line ? line.ring : draft.closed === 'ring', ink: line?.ink ?? { cabins: 'red', towers: 'cream', lamps: 'gold' }, cabin: line?.cabin ?? 'closed', inHand: new Set([drag.at]), bad: false, chalk: !line }
      else if (draft.posts.length || a) {
        const add = a?.add ?? [], posts = a ? withAim(draft.posts, a) : draft.posts, n = posts.length - add.length, wrong = add.length ? null : stuck()
        drawn = { posts, ...(a?.would ? { gold: a.would } : {}), ring: draft.closed === 'ring' || a?.closes === 'ring', ink: draft.of?.ink ?? { cabins: 'red', towers: 'cream', lamps: 'gold' }, cabin: draft.of?.cabin ?? 'closed', inHand: new Set(wrong ? [wrong.post] : add.map((_, i) => n + i)), bad: wrong !== null || a?.fault != null, chalk: true }
      }
      // The empty cabin goes round; each thing it passes counts as it passes.
      if (test) {
        const s = shape(), r = s && read(s.posts, s.ring, s.line)
        if (!s || !r) test = null
        else {
          const was = test.s
          test.s += seconds * Math.min(RIDE.squares[1]!, Math.max(RIDE.squares[0]!, r.long / RIDE.seconds))
          // What is only felt answers too: the end of his ride, two high towers over an empty meadow, had been silent (day-2, 2026-12-24).
          const passed = (at: number): boolean => at >= was && at < test!.s
          for (const d of divesOf(ropeOf(park, { posts: s.posts, ring: s.ring }), s.posts)) if (d.way === 1 && passed(d.at)) host.play('ride.dive', 1, { count: d.deep })
          for (const t of r.thrills) if ((t.why === 'long' || t.why === 'fall') && passed(t.at)) lineCard.pop(LINE_CARD.thrill, t.worth, { x: 0.5, y: 0.45 })
          for (; test.seen < r.marks.length && r.marks[test.seen]!.at <= test.s; test.seen++) {
            const m = r.marks[test.seen]!
            if (m.mark === 'finale') continue
            const name = m.mark === 'sight' ? sightName(park, m) : m.mark === 'works' ? WORKS_CALLED[m.what] : LINE_HAND.dull
            lineCard.pop(name, m.worth, inWindow(m))
            host.play(m.worth >= 0 ? 'line.sight' : 'line.spoil', 0.8, { count: r.marks.slice(0, test.seen).filter((x) => x.mark === 'sight').length })
          }
          if (test.s >= r.long + 0.6) { test = null; host.play('ui.card', 0.8) }
        }
      }
      const shown = lines().filter((l) => l.id !== dragged && l.id !== draft.of?.id)
      if (half < HEARD_WITHIN) for (const l of shown) if (l.open) hearDives(park, l, half)
      const keys = scene.frame({ park, face: host.face?.() ?? null, lines: shown, drawn, clock: ridden, mine: mine && { line: mine.ride, cabin: mine.k }, test: test ? { line: test.line, s: Math.min(test.s, 1e6), way: 1, ...((on) => (on ? { on } : {}))(farHere().find((l) => l.id === test!.line)) } : null, resting: new Set(lines().filter((l) => !l.open).map((l) => l.id)), half, mpp }, seconds)
      return { still: scene.still, moving: scene.moving, keys }
    },
    card(on, seconds) {
      if (!on) {
        over.clear()
        return lineCard.frame(null, false, seconds)
      }
      lineCard.frame(cardView(), card !== null && test !== null, seconds)
      const line = bring ? openLine() ?? (card === 'drawn' && draft.closed ? draft : null) : null
      bring = false
      if (line) host.aside(line.posts.flatMap(postCells), lineCard.el.getBoundingClientRect())
      over.frame(marksNow(), boardsNow(halfNow))
    },
    window() {
      const box = lineCard.window(), p = scene.testAt()
      return box && p && test ? { box, card: lineCard.el.getBoundingClientRect(), at: { x: p.x, y: p.y - 5, z: p.z, half: RIDE.half } } : null
    },
    dispose() {
      window.removeEventListener('keydown', onKey)
      edge.dispose()
      lineCard.dispose()
      scene.dispose()
      over.dispose()
      style.remove()
    },
  }
  return tool

  /** Its cabins going down a long dive, where the view is near enough to hear them. */
  function hearDives(park: FbPark, l: FbLine, half: number): void {
    const dives = divesOf(ropeOf(park, l), l.posts), round = dives.length ? roundFor(park, l) : null
    if (round) for (let k = 0; k < l.cabins; k++) {
      const c = cabinAt(round, l, k, ridden), key = `${l.id}:${k}`, was = cabinWas.get(key)
      cabinWas.set(key, c)
      if (!was || was.way !== c.way || clock - diveAt < DIVES_APART) continue
      const d = dives.find((x) => x.way === c.way && (c.way > 0 ? was.s <= x.at && c.s > x.at : was.s >= x.at && c.s < x.at))
      if (!d) continue
      const p = ropeAt(round.rope, c.s), at = { x: p.x * M, z: p.y * M }, on = host.screenOf(at.x, at.z, p.h)
      if (!on || on.x < 0 || on.y < 0 || on.x > innerWidth || on.y > innerHeight) continue
      diveAt = clock
      host.play('ride.dive', 0.6 * (1 - (0.8 * half) / HEARD_WITHIN), { at, count: d.deep })
    }
  }
  /** Where in the test cabin's window a mark is, 0 to 1 each way: the one angle the view ever has. */
  function inWindow(m: Mark): { x: number; y: number } {
    const p = placeOf(host.park(), m), c = scene.testAt()
    if (!p || !c) return { x: 0.5, y: 0.45 }
    const dx = p.x - c.x, dz = p.z - c.z, dy = p.y - (c.y - 5), k = 172 / (2 * RIDE.half)
    return { x: 0.5 + ((dx - dz) * Math.SQRT1_2 * k) / 300, y: 0.5 + (((dx + dz) * Math.SQRT1_2 * 0.5 - dy * 0.866) * k) / 172 }
  }
}
