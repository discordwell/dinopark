/**
 * The coaster in the player's hand (R324): laid piece by piece from its station, each piece where he points and as high as he
 * wishes, a train running over what has just been laid at the speed it will have there; brought home, ridden once by an empty
 * train, opened, and any piece of it taken out and laid anew. What a click would lay is asked of src/core/view/coasterView.ts
 * and is what the click then lays; until the last click it is only chalk and costs nothing.
 */
import type { LineSet } from '../../core/frontback/lineAct.ts'
import { COASTER, COASTER_CROWDS, COASTER_TASTE } from '../../core/data/coaster.ts'
import { LINE_DRAW, type LineTune } from '../../core/data/gondola.ts'
import { CELL_WORLD_METRES as M } from '../../core/data/scale.ts'
import type { Answer } from '../../core/frontback/answers.ts'
import { brakedAll, brakedAt, pointAt, pointAtTick, roughIn, roundOf, runFor, sameEnd, trainAt, trainsMost, type TrackRun } from '../../core/frontback/coaster.ts'
import { coasterSoldM, drawingM, drawingOf, newIn, stationCells, stood, type CoasterSet } from '../../core/frontback/coasterAct.ts'
import { coasterById, readCoasters, stirs, type CoasterReading } from '../../core/frontback/coasterRead.ts'
import { type Half, chalkGround, goalOf, headOf, homeward, wholeOf } from '../../core/frontback/coasterWay.ts'
import { TURNS, cellOf, penById, sideOf, xOf, yOf, type CoasterStation, type FbCoaster, type FbPark, type TrackNode } from '../../core/frontback/park.ts'
import { SEAT_WORDS } from '../../core/view/seatWords.ts'
import { cheapestHome, homeNow, NO_COASTER, aimCoaster, asksHome, cameraAt, coasterDoes, coasterSays, coasterSentence, groundOf, halfOf, headsFor, laidPriceM, lifted, liftedTo, litForCoaster, misfitsOf, readLaid, rideNotes, trackStuck, type CoasterAim, type CoasterHold, type RideNote } from '../../core/view/coasterView.ts'
import { MOST, noSays } from '../../core/view/noWords.ts'
import { createHomeSeek, saysLost } from './homeSeek.ts'
import { glassSays } from '../../core/view/lineView.ts'
import { leadsIn, placeBy, waysLeft } from '../../core/frontback/tunnelWay.ts'
import { NO_ROOM_FOR, createRoomWatch } from '../../core/view/roomFor.ts'
import { COASTER_BRAKE, COASTER_CARD, COASTER_HAND, COASTER_HEIGHT, COASTER_TILES } from '../../core/view/coasterWords.ts'
import { KEY } from '../../core/view/keyNames.ts'
import { LINE_TILES } from '../../core/view/lineWords.ts'
import type { HandRow, LineDoes } from '../../core/view/lineView.ts'
import { NEW } from '../../core/view/gardenWords.ts'
import { namesOf } from '../../core/view/runWords.ts'
import { lineInk } from '../../assets/looks/brochure/gondola/index.ts'
import { createCoasterScene, withAdd, type DrawnTrack } from '../builder/coasterScene.ts'
import { esc, money } from '../builder/panels.ts'
import type { ShelfTile } from '../builder/shelves.ts'
import { coasterSoFar, createCoasterCard, type CoasterCardView, type Step } from './coasterCard.ts'
import { CROSSED, EYE, PAW } from './rideCard.ts'
import type { OneRideHand, OneRideHost } from './rideHand.ts'
import { redOf } from './goldEdge.ts'
import { lessOne, soundAfter, together } from '../../core/frontback/tunnel.ts'
import { TUNNEL_HAND } from '../../core/view/tunnelWords.ts'
import { glassCard } from '../../core/view/tunnelView.ts'
import { GLASS_ANSWERS } from '../../core/data/tunnel.ts'
import { blindsDown, tunnelsBy } from '../../core/frontback/tunnel.ts'
import { COASTER_RUN } from '../../core/data/coaster.ts'
import type { GlassNow } from './atGlass.ts'
import { createRideMarks, type RideBoard, type RideMark } from './rideMarks.ts'
import type { Rect } from '../builder/boxPlace.ts'
import { groundBox } from '../builder/onPage.ts'

/** A train on its way, and who answers it: what the animals beside it go by. */
export interface TrainNow {
  readonly key: string
  readonly run: TrackRun
  readonly answers: readonly Answer[]
  /** Squares along the track where its front is, and metres a second there. */
  readonly s: number
  /** People in it. */
  readonly riders: number
  /** Whose it is; null for one only drawn. */
  readonly of: number | null
}
export interface Snap { readonly id: number; readonly at: { readonly x: number; readonly y: number; readonly z: number; readonly half: number } }
/** The key of the empty one that goes round first: it goes by the page's time, the clock paused or not. */
export const TEST_TRAIN = 'test'
export interface CoasterHand extends OneRideHand {
  trains(): readonly TrainNow[]
  /** The homes its coasters go through in glass, and what goes through them now. */
  glass(): readonly GlassNow[]
  snap(): Snap | null
  took(id: number, url: string): void
}

const TILE_ICON = '<svg viewBox="0 0 36 36" aria-hidden="true"><path d="M2 31V22Q8 4 15 15T27 25T34 12V31Z" fill="#fff5d5"/><path d="M6 31V16M12 31V13M18 31V19M24 31V25M30 31V21M6 24L12 31M12 22L18 31" stroke="#c98a4c" stroke-width="1.600"/><path d="M2 22Q8 4 15 15T27 25T34 12" fill="none" stroke="#ed4034" stroke-width="3"/><rect x="4" y="7" width="8" height="5" rx="2" fill="#ffb928" stroke="#123849" stroke-width="1.500" transform="rotate(-38 8 9)"/></svg>'
const PAPER_ICON = '<svg viewBox="0 0 36 36" aria-hidden="true"><path d="M5 4h20l6 6v22H5z" fill="#fff8e0" stroke="#123849" stroke-width="2"/><path d="M9 25Q13 9 18 18T28 14" fill="none" stroke="#2a6f97" stroke-width="2.500"/><path d="M9 28H28" stroke="#2a6f97" stroke-width="1.500" stroke-dasharray="2 2"/></svg>'
const iconOf = (c: FbCoaster): string => TILE_ICON.replace('#ed4034', lineInk[c.ink.rails]).replace('#ffb928', lineInk[c.ink.train])

const NOTHING_DONE: LineDoes = { guests: 0, loses: [] }
/** A test ride takes no longer than so many seconds, however long the track; and metres of half height its window shows. */
const RIDE = { seconds: 26, half: 34, slow: 0.6 }
const BOARDS_WITHIN = 240
/** So many thousandths of a second of a picture go to where a coaster's station may stand, till all of it is known. */
const HOMES_MS = 4
/** Points of the track behind its end that the hand's lines keep off (day-3: they lay over the very piece he was drawing). */
/** Boxes a track is taken for at the most, however long it is. */
const TRACK_BOXES = 36
const TAIL = 90, NO_RINGS: readonly number[] = []
/** Milliseconds of a frame in which a way in for the glass is looked for. */
const LEAD_MS = 5
/** Squares behind the front of a train its middle is. */
const MIDDLE = 0.75
/** Half the view's height, metres, from which a train is not heard any more. */
const HEARD_WITHIN = 170
/** Metres of a fall from which it is a dive (R361). */
const DIVE_FROM = 12
/** Metres it falls from here to where it stops falling. */
function fallsBy({ points }: TrackRun, s: number): number {
  let i = points.findIndex((p) => p.s >= s), low = points[Math.max(0, i)]?.h ?? 0
  const from = low
  for (; i >= 0 && i < points.length && points[i]!.h <= low + 0.5; i++) low = Math.min(low, points[i]!.h)
  return from - low
}
/** Pixels off the track a press still takes it. */
const GRAB = 16
const BACK_SECONDS = 12
/** Ticks a train still stands, at the least, for him to get on it. */
const LEAST_STAND = 14
/** Squares the pointer is drawn along before the next piece lies: a press that moves lays as it goes. */
const PULL = 1.7
/** Squares from the track's end, and from a ring, within which a press takes hold of it. */
const END = 1.5, RING = 0.8

interface Test { readonly id: number | null; /** Ticks since it set out. */ t: number; seen: number; /** Where it stops: over the piece just laid. */ readonly till: number | null; s: number }
interface Rode { readonly view: number; readonly thrill: number; readonly riders: number }

export function createCoasterHand(host: OneRideHost): CoasterHand {
  const over = createRideMarks(host, (id) => (id === 'plan' ? planPressed() : tool.open(id))), scene = createCoasterScene()
  let hold: CoasterHold = NO_COASTER
  /** Whole, and waiting for the money. */
  let whole: readonly TrackNode[] | null = null
  /** What was half laid before a standing one was changed: there again after. */
  let aside: { hold: CoasterHold; whole: readonly TrackNode[] | null } | null = null
  let inHand = false, homing = false
  const homeSeek = createHomeSeek()
  /** The rings from which no way home is found: looked for one after the other, the nearest to the pointer first, in what the piece he points at leaves of each frame. */
  let lost: readonly TrackNode[] = NONE
  const ringsOf = (park: FbPark, half: Half, comes: boolean | null, busy: boolean): readonly TrackNode[] => {
    if (comes === null) return NONE
    const all = headsFor(host.park(), hold)
    // With no way home from what lies there is none from anything laid on it.
    if (!comes) return all
    const goal = goalOf(half), on = all.filter((n) => !sameEnd(n, goal)), p = at(), far = (n: TrackNode): number => (p ? Math.hypot(xOf(n.cell) + 0.5 - p.x, yOf(n.cell) + 0.5 - p.y) : 0)
    const next = busy ? undefined : on.filter((n) => homeSeek.knows(park, half, [n]) === null).sort((a, b) => far(a) - far(b))[0]
    if (next) homeSeek.look(park, half, [next])
    return on.filter((n) => homeSeek.knows(park, half, [n]) === false)
  }
  /**
   * What the track in hand will cost brought home from where it is, or from the ring he points at, $M; null till that is known. `sumOf`: the track it is the sum of. Another has none till its own is found: the sum of a ring he had gone by
   * stood on beside his track, $101M for one of $49.2M (a newcomer, 2027-01-02).
   */
  let wholeM: number | null = null, sumOf = ''
  const trackOf = (h: CoasterHold, add: readonly TrackNode[]): string => `${h.of?.id}:${h.station?.corner}.${h.station?.turn}.${h.station?.flip}:${h.brakes}:${h.after.length}:${[...h.before, ...add].map((n) => `${n.cell}.${n.way}.${n.up}.${n.glass}`).join()}`
  /** He has had one in hand since the zoo was opened. */
  let tried = false
  /** What he held before *Bring it home* gave pieces up for a way: there again if he thinks better of it. */
  let asLaid: CoasterHold | null = null
  let card: number | 'drawn' | null = null
  let picked: number | null = null
  let bring = false, knows = false, dressing = false
  let test: Test | null = null
  let aim: CoasterAim | null = null, aimKey = '', aimPark: FbPark | null = null, aimHold: CoasterHold | null = null
  let pulling = false, pulled = 0
  const last = new Map<number | 'drawn', Rode>(), before = new Map<number | 'drawn', Rode>()
  let clock = 0, halfNow = 0, backUntil = 0, tickWas = -1, backOf: unknown = null
  let running: readonly TrainNow[] = []
  /** Ticks the rides have run, as they were drawn last; the train he sits in himself (R405), and which is in the station next, asked anew each tick. */
  let ridden = 0, mine: { readonly ride: number; readonly k: number } | null = null
  /** `goes`: ticks till it sets out, where it stands. */
  const trainNow = (c: FbCoaster, run: TrackRun, k: number): { readonly stands: boolean; readonly s: number; readonly goes: number } => { const t = trainAt(run, c.trains, k, ridden); return { stands: t.stands, s: t.s, goes: COASTER_RUN.standTicks - (t.boards ? t.into : 0) } }
  let nextOf: { readonly run: TrackRun; readonly trains: number; readonly now: number; readonly is: { readonly k: number; readonly at: number } | null } | null = null
  /** The last photograph of each: of which track in which dress, on which day, with how many people in it. */
  const photos = new Map<number, { readonly url: string; readonly of: string; readonly day: number; readonly riders: number; /** Who ran beside the train in it. */ readonly beside: string }>()
  let snapped: (Snap & { readonly of: string; readonly riders: number; readonly beside: string }) | null = null
  /** Of each train that runs: where it was in the last frame, whether it falls, and when its chain and its wheels were last heard. */
  const heard = new Map<string, { s: number; falls: boolean; chainAt: number; rushAt: number }>()

  const coasters = (): readonly FbCoaster[] => host.park().coasters ?? []
  const openOne = (): FbCoaster | null => (typeof card === 'number' ? coasterById(host.park(), card) ?? null : null)
  const at = (): { x: number; y: number } | null => { const p = host.point(); return p ? { x: p.x / M, y: p.z / M } : null }

  // ---------------------------------------------------------------- what is in hand

  const aimNow = (): CoasterAim | null => {
    const p = at(), park = host.park()
    if (!inHand || (!homing && (!p || !host.pointer().plan))) { aim = null; aimKey = ''; return null }
    const key = homing ? 'home' : `${Math.floor(p!.x * 3)},${Math.floor(p!.y * 3)}`
    if (key === aimKey && aimPark === park && aimHold === hold) return aim
    aimKey = key; aimPark = park; aimHold = hold
    if (homing) {
      // The same way home as on the station, and as the sum beside it is of: "Finished: $44.9M" stood by the button, and it asked $47.1M (tools/areas/asRead.ts, 2027-01-02).
      const on = groundOf(park, hold), best = on && hold.station ? homeNow(park, hold, on) : null
      return (aim = { station: null, add: best?.add ?? [], ...(best?.back ? { back: best.back } : {}), closes: best !== null, fault: best ? null : { code: 'half-track' }, asked: true })
    }
    const to = aimCoaster(park, hold, p!)
    // On a ring that leads to where the glass gets in the track is laid as without it, and the glass stays in the hand.
    if (hold.glass && to?.fault && leads().includes(cellOf(Math.floor(p!.x), Math.floor(p!.y)))) return (aim = aimCoaster(park, { ...hold, glass: false }, p!))
    return (aim = to?.fault?.code === 'glass' && to.fault.why === 'reach' && leads().length ? { ...to, leads: true } : to)
  }
  /** Where the track can be led first, when the glass does not get in from where it ends (tunnelWay.ts): looked for while the page draws, of the last home he pointed at so, and there till the track is another. */
  let lead: { readonly park: FbPark; readonly before: readonly TrackNode[]; readonly cells: ReadonlySet<number>; readonly cell: number; readonly steps: ReturnType<typeof leadsIn>; found: readonly number[] | null } | null = null
  const leads = (): readonly number[] => (lead && hold.glass && lead.park === host.park() && lead.before === hold.before ? lead.found ?? NO_RINGS : NO_RINGS)
  const seeksLead = (a: CoasterAim | null): void => {
    const shut = (): boolean => a?.fault?.code === 'glass' && a.fault.why === 'reach', end = performance.now() + LEAD_MS
    // First every way in from where the track ends.
    const asks = (): boolean => (shut() || (a?.fault?.code === 'glass' && a.fault.why === 'cable')) && waysLeft(hold.before)
    while (asks() && performance.now() < end) { aimKey = ''; a = aimNow() }
    if (asks()) return
    const p = at(), on = shut() ? groundOf(host.park(), hold) : null, place = on && p ? placeBy(on.park, p) : null, cell = p ? cellOf(Math.floor(p.x), Math.floor(p.y)) : -1
    if (on && p && place && !(lead?.park === host.park() && lead.before === hold.before && lead.cells === place.cells && (lead.cell === cell || lead.found?.length !== 0))) lead = { park: host.park(), before: hold.before, cells: place.cells, cell, steps: leadsIn(on.park, halfOf(hold, on), p, hold.wish), found: null }
    if (!lead || lead.found || !hold.glass) return
    for (; !lead.found && performance.now() < end; ) { const s = lead.steps.next(); if (s.done) { lead.found = s.value; aimKey = '' } }
  }
  /** What a click now would be laid on: the track in hand, or what is left of it where its last pieces are given up for a way on. */
  const laidOn = (a: CoasterAim | null): CoasterHold => (a?.back ? { ...hold, before: a.back.before } : hold)
  const setHold = (next: Partial<CoasterHold>): void => { hold = { ...hold, ...next }; aimKey = '' }
  /** A standing one's reading, kept with the park: it is asked for in every frame, and one takes a millisecond to make. */
  const readOf = (c: Pick<FbCoaster, 'id'>): CoasterReading | null => readCoasters(host.park()).get(c.id) ?? null
  /** What the card, the strip and the marks are about as it stands this moment. */
  const shape = (): { readonly on: { readonly park: FbPark; readonly id: number }; readonly track: readonly TrackNode[]; readonly coaster: FbCoaster | null; readonly reading: CoasterReading } | null => {
    const c = openOne(), park = host.park()
    if (c) { const r = readOf(c); return r && { on: { park, id: c.id }, track: c.track, coaster: c, reading: r } }
    const on = groundOf(park, hold)
    if (!hold.station || !on) return null
    const a = inHand && aim && !aim.fault ? aim.add : [], held = laidOn(a.length ? aim : null), track = whole ?? (a.length ? wholeOf(halfOf(held, on), a) ?? withAdd(held.before, a) : hold.before), r = track.length ? read(on, track) : null
    return r && { on, track, coaster: null, reading: r }
  }
  const readKept = new WeakMap<readonly TrackNode[], { park: FbPark; r: CoasterReading | null }>()
  const read = (on: NonNullable<ReturnType<typeof groundOf>>, track: readonly TrackNode[]): CoasterReading | null => {
    const k = readKept.get(track)
    if (k?.park === on.park) return k.r
    const r = readLaid(hold, on, track)
    readKept.set(track, { park: on.park, r })
    return r
  }
  const notesKept = new WeakMap<CoasterReading, readonly RideNote[]>()
  const notesOf = (park: FbPark, r: CoasterReading): readonly RideNote[] => { let n = notesKept.get(r); if (!n) notesKept.set(r, (n = rideNotes(park, r))); return n }

  /** What is half laid is kept in the park, so that it is there after a reload; a change of a standing one is not. */
  const keep = (): void => {
    const { chalk } = host.park(), next = hold.station && !hold.of && hold.before.length ? { station: hold.station, before: hold.before, after: hold.after, ...(hold.paper ? { paper: hold.paper.id } : {}) } : null
    if (JSON.stringify(chalk ?? null) !== JSON.stringify(next)) host.act({ type: 'coaster', do: 'chalk', chalk: next })
  }
  const glassy = (h: CoasterHold): number => [...h.before, ...h.after].filter((n) => n.glass).length
  /** *Bring it home* pressed, or put off. */
  const goHome = (on: boolean): void => {
    homing = on
    aimKey = ''
    if (asLaid) { hold = asLaid; asLaid = null }
    const at = on ? groundOf(host.park(), hold) : null, way = at && homeward(at.park, halfOf(hold, at))
    if (way?.lost) { asLaid = hold; hold = { ...hold, before: way.before, after: way.after } }
  }
  const leave = (): void => {
    if (!inHand) return
    if (homing) goHome(false)
    inHand = homing = pulling = false
    if (hold.of) { hold = aside?.hold ?? NO_COASTER; whole = aside?.whole ?? null; aside = null } else {
      keep()
      // A station with no track is no plan: "Keep editing, $8.4M" lay on his tray for good after the first click (2026-12-30).
      if (hold.station && !hold.before.length && !hold.after.length && !whole) hold = { ...NO_COASTER, flip: hold.flip, wish: hold.wish }
    }
    aimKey = ''
  }
  const putAway = (): void => {
    const c = openOne()
    card = null; test = null; picked = null
    if (c && c.open === undefined && host.act({ type: 'coaster', do: 'set', id: c.id, set: { open: true } })) host.play('line.open')
  }
  const takeUp = (): void => {
    putAway()
    host.opened()
    inHand = tried = true
    if (!hold.station) { const { chalk, drawings } = host.park(); if (chalk) hold = { ...NO_COASTER, ...chalk, of: undefined, paper: drawings?.find((d) => d.id === chalk.paper), wish: chalk.before.at(-1)?.up ?? NO_COASTER.wish } as CoasterHold }
    if (whole) { hold = { ...hold, before: whole.slice(0, -1), after: [] }; whole = null }
    aimKey = ''
    host.trays()
    host.play('ui.pick')
  }

  /** The whole track bought, or kept in chalk until there is enough. */
  const build = (track: readonly TrackNode[]): boolean => {
    const { station, of, paper } = hold, id = of?.id ?? host.park().nextId
    if (!station) return false
    if (!host.act({ type: 'coaster', do: 'lay', id: of?.id ?? null, station, track, ...(paper ? { paper: paper.id } : {}) })) return false
    host.play('ui.cash')
    asLaid = null
    if (of) { hold = aside?.hold ?? NO_COASTER; whole = aside?.whole ?? null; aside = null } else { hold = NO_COASTER; whole = null }
    inHand = homing = pulling = false
    aimKey = ''
    host.opened()
    card = id
    bring = true
    picked = null
    ride()
    return true
  }
  const ride = (): void => {
    const s = shape()
    if (!s) return
    const key = card ?? 'drawn', { reading: r } = s
    if (last.has(key)) before.set(key, last.get(key)!)
    last.set(key, { view: r.view, thrill: r.thrill, riders: r.riders })
    test = { id: s.coaster?.id ?? null, t: 0, seen: 0, till: null, s: 0 }
    host.play('ui.click')
  }
  /** A train over what has just been laid, from a little before it. */
  const runOver = (from: number): void => {
    const run = hold.station && runFor({ station: hold.station, track: hold.before }), q = run && run.pieces[from]
    if (!run || !q) return
    test = { id: null, t: run.points[Math.max(0, q.a - 6)]!.t, seen: 0, till: run.points.at(-1)!.t, s: run.points[q.a]!.s }
  }

  /** The last piece is in. What changes a standing one is done; a new one lies whole in chalk, until a button with its price on it is pressed (`yes`, or on its card): choosing it in the list to look at it had bought it for $43M (day-2, 2026-12-24). */
  const finish = (all: readonly TrackNode[], yes = false): void => {
    const on = groundOf(host.park(), hold), paid = on !== null && laidPriceM(host.park(), hold, on, all) <= host.cashM() + 1e-9
    if (hold.of) { if (!paid) host.play('ui.refuse'); else build(all); return }
    if (yes && paid && build(all)) return
    whole = all
    asLaid = null
    inHand = homing = false
    card = 'drawn'
    bring = true
    keep()
    host.opened()
    host.play('build.station')
  }
  const lay = (yes = false): void => {
    const a = aimNow()
    if (!a || a.fault) return host.play('ui.refuse')
    if (a.station) {
      setHold({ station: a.station, ...(a.laid ? { before: a.laid.before, after: a.laid.after, wish: a.laid.before.at(-1)?.up ?? hold.wish } : {}) })
      host.play('build.station')
      if (a.laid && a.closes) finish(a.laid.before)
      return
    }
    const on = groundOf(host.park(), hold), held = laidOn(a), n = held.before.length
    if (!on || !a.add.length) return host.play('ui.refuse')
    const all = a.closes ? wholeOf(halfOf(held, on), a.add) : null, slowed = (track: readonly TrackNode[]): readonly TrackNode[] => (hold.brakes && hold.station ? brakedAll(hold.station, track) : track)
    if (all) return finish(slowed(all), yes)
    setHold({ before: slowed(withAdd(held.before, a.add)), ...(hold.glass && a.add.some((n) => n.glass) ? { glass: false } : {}) })
    host.play('coaster.piece', 1, { count: hold.before.length })
    runOver(n)
    // While it is pulled along the pointer has the map; let go, the end is brought out (D333).
    if (!pulling) host.clears(hold.before.at(-1)!.cell)
  }

  // ---------------------------------------------------------------- the track under the pointer

  const nearestPiece = (c: Pick<FbCoaster, 'station' | 'track'>): number | null => {
    const p = host.pointer(), run = runFor(c)
    if (!p.plan || !run) return null
    let best: number | null = null, d = GRAB
    run.points.forEach((q, i) => {
      if (i % 2 || q.piece < 0) return
      const on = host.screenOf(q.x * M, q.y * M, q.h), x = on ? Math.hypot(on.x - p.x, on.y - p.y) : Infinity
      if (x < d) { d = x; best = q.piece }
    })
    return best
  }
  /** What lies here drawn and is in nobody's hand; null while there is nothing. */
  const planNow = (): { readonly station: CoasterStation; readonly track: readonly TrackNode[] } | null => (!inHand && hold.station && !hold.of && (whole ?? hold.before).length ? { station: hold.station, track: whole ?? hold.before } : null)
  /** Its card; of one that is half laid the hand goes on with it. */
  const openPlan = (): void => {
    if (!whole) return takeUp()
    if (card !== 'drawn') { putAway(); card = 'drawn'; bring = true; host.opened(); host.play('ui.click', 0.7) }
  }
  /** Its plate, with its price on it, pressed: it is built, or he is told what is missing (the fifth jobs, 2026-12-30). */
  const planPressed = (): void => {
    const on = whole && groundOf(host.park(), hold), priceM = on ? laidPriceM(host.park(), hold, on, whole!) : 0, no = whole && (stuck(whole)?.says ?? would(whole).no)
    if (whole && !no && priceM <= host.cashM() + 1e-9 && build(whole)) return
    openPlan()
    if (whole) host.no(no || COASTER_HAND.tooDear(priceM, host.cashM()))
  }
  const lift = (by: number): void => {
    const c = openOne(), lay = c && picked !== null ? liftedTo(c, picked, by) : null
    if (!lay) return host.no(MOST.end)
    if (!host.act(lay)) return
    knows = true
    host.play('coaster.piece', 0.8, { count: lay.track[picked!]!.up })
  }
  /** A brake on one piece of the track that is open, drawn or in hand, or off it; without a piece, on every curve it takes too fast (day-7, D380). */
  const brakes = (piece: number | null, on = true): void => {
    const c = openOne(), station = c?.station ?? hold.station
    if (!station) return
    const slowed = (track: readonly TrackNode[]): readonly TrackNode[] => (piece === null ? brakedAll(station, track) : brakedAt(track, piece, on))
    if (c) { if (!host.act({ type: 'coaster', do: 'lay', id: c.id, station, track: slowed(c.track) })) return; knows = true }
    else if (whole) { whole = slowed(whole); hold = { ...hold, before: whole.slice(0, hold.before.length) }; keep() }
    else if (inHand) setHold({ before: slowed(hold.before) })
    else return
    host.play('coaster.piece', 0.8)
  }
  /** A piece out of a standing one: the hand has both ends, and what lies between them to lay. */
  const takeOut = (i: number): void => {
    const c = openOne()
    if (!c) return
    if (!hold.of) aside = { hold, whole }
    knows = true
    card = null; picked = null; test = null
    // A tunnel comes out whole, with the way down to it and up.
    const [a, b] = together(c.track, i)
    hold = { station: c.station, flip: c.station.flip, before: c.track.slice(0, a), after: c.track.slice(b), wish: c.track[b]!.up, of: c }
    whole = null
    aimKey = ''
    inHand = true
    host.trays()
    host.play('ui.pick')
  }

  // ---------------------------------------------------------------- the marks over the park

  const placeOf = (s: NonNullable<ReturnType<typeof shape>>, n: RideNote): RideMark['at'] | null => {
    const { park } = s.on
    if (n.kind === 'answer') { const p = penById(park, n.answer!.pen); if (p) return { x: (xOf(p.corner) + sideOf(p) / 2) * M, z: (yOf(p.corner) + sideOf(p) / 2) * M, y: 16 } }
    if (n.kind === 'works' && n.mark?.mark === 'works') return { x: (xOf(n.mark.cell) + 0.5) * M, z: (yOf(n.mark.cell) + 0.5) * M, y: 4 }
    const run = s.reading.run, p = run.points.find((q) => q.s >= n.at) ?? run.points.at(-1)!
    if (n.kind === 'sight' && n.mark?.mark === 'sight') {
      const { thing } = n.mark
      let best = thing.boxes[0]!, d = Infinity
      for (const b of thing.boxes) { const dx = (b[0] + b[2]) / 2 - p.x, dy = (b[1] + b[3]) / 2 - p.y; if (dx * dx + dy * dy < d) { d = dx * dx + dy * dy; best = b } }
      return { x: ((best[0] + best[2]) / 2) * M, z: ((best[1] + best[3]) / 2) * M, y: thing.pen === null ? 3 : 4 }
    }
    return { x: p.x * M, z: p.y * M, y: p.h + 3 }
  }
  /** Pixels a label on a red piece takes, across and up. */
  const LABEL = { wide: 215, high: 26 } as const
  const marksNow = (): RideMark[] => {
    // A drawing held over ground it does not fit: at each red stretch of it what is in the way (D294).
    const a = inHand && !hold.station ? aim : null
    if (a?.station && a.laid?.wrong.length) {
      // Two near each other stand one above the other: a pixel more of height is so many metres.
      const seen: { x: number; y: number }[] = []
      return misfitsOf(host.park(), a.station, a.laid).map((m) => {
        const at = { x: m.at.x * M, z: m.at.y * M, y: m.at.h + 4 }, p = host.screenOf(at.x, at.z, at.y), higher = p && host.screenOf(at.x, at.z, at.y + 10), metre = p && higher ? 10 / Math.max(1, p.y - higher.y) : 1
        let up = 0
        while (p && seen.some((q) => Math.abs(q.x - p.x) < LABEL.wide && Math.abs(q.y - (p.y - up)) < LABEL.high)) up += 6
        if (p) seen.push({ x: p.x, y: p.y - up })
        return { key: `misfit:${m.pieces[0]}`, at: { ...at, y: at.y + up * metre }, picture: 'crossed', worth: -1, text: m.says }
      })
    }
    const s = card !== null || inHand ? shape() : null
    if (!s) return []
    const notes = notesOf(s.on.park, s.reading), rough = new Set(notes.flatMap((n) => (n.kind === 'rough' && n.piece !== undefined ? [n.piece] : [])))
    const out = notes.flatMap((n): RideMark[] => {
      if (n.kind === 'thrill' || (test && test.till === null && n.at > test.s)) return []
      // Of two such curves on end the first has the mark: they lay over each other, and its brake slows the train for the next.
      if (n.kind === 'rough' && rough.has((n.piece ?? 0) - 1)) return []
      // While it is laid only the animals that answer and what is wrong are said on the ground: the rest is on the strip.
      if (inHand && (n.kind === 'sight' || n.kind === 'dull')) return []
      const p = placeOf(s, n)
      return p ? [{ key: `${n.kind}:${n.answer?.pen ?? (n.mark?.mark === 'sight' ? n.mark.thing.key : n.mark?.mark === 'works' ? n.mark.cell : n.kind === 'dull' ? n.at : n.piece)}`, at: p, picture: n.kind === 'answer' ? 'paw' : n.kind === 'sight' ? 'eye' : n.kind === 'works' || n.kind === 'dull' ? 'crossed' : null, worth: n.worth, says: n.says,
        // By how much, and what would hold it, there: on what is laid, and not on what only hangs from the pointer.
        ...(n.kind === 'rough' ? { text: n.pops, ...(n.piece !== undefined && (!inHand || n.piece < hold.before.length) ? { does: [{ name: COASTER_BRAKE.set, title: COASTER_BRAKE.does, go: () => brakes(n.piece!) }] } : {}) } : {}) }] : []
    })
    // The piece a whole drawing cannot be built for.
    const hung = inHand && aim?.fault?.code === 'glass' && aim.fault.why === 'cable' ? aim.fault : null, wrong = card === 'drawn' && whole ? stuck(whole) : hung ? { says: glassSays(s.on.park, hung), cell: hung.cell } : null
    if (wrong?.cell != null) { const p = s.reading.run.points.find((x) => cellOf(Math.floor(x.x), Math.floor(x.y)) === wrong.cell); out.push({ key: 'stuck', at: { x: (xOf(wrong.cell) + 0.5) * M, z: (yOf(wrong.cell) + 0.5) * M, y: (p?.h ?? 0) + 4 }, picture: 'crossed', worth: -1, text: '', says: wrong.says }) }
    // The piece that is picked, higher or lower by two arrows beside it (D381).
    const q = picked === null ? undefined : s.reading.run.pieces[picked]
    if (q) { const p = s.reading.run.points[q.b]!; out.push({ key: 'picked', at: { x: p.x * M, z: p.y * M, y: p.h + 4 }, picture: null, worth: 1, text: `${Math.round(p.h)} m`, does: [{ name: COASTER_HEIGHT.up, title: COASTER_HEIGHT.higher, go: () => lift(1) }, { name: COASTER_HEIGHT.down, title: COASTER_HEIGHT.lower, go: () => lift(-1) }] }) }
    return out
  }
  const middleOf = (c: FbCoaster): { x: number; z: number } => ({ x: (xOf(c.station.corner) + 1) * M, z: (yOf(c.station.corner) + 1) * M })
  const planBoard = (): RideBoard[] => {
    const p = planNow(), on = p && groundOf(host.park(), hold)
    return !p || !on ? [] : [{ id: 'plan', at: { x: (xOf(p.station.corner) + 1) * M, z: (yOf(p.station.corner) + 1) * M, y: 27 }, name: whole ? LINE_TILES.drawn : COASTER_TILES.go, best: whole ? money(laidPriceM(host.park(), hold, on, whole)) : '' }]
  }
  const boardsNow = (): RideBoard[] => (inHand || test || halfNow > BOARDS_WITHIN ? [] : [...planBoard(), ...coasters().filter((c) => c.open !== undefined).map((c) => ({ id: c.id, at: { ...middleOf(c), y: 27 }, name: c.name, best: Math.max(c.best, readOf(c)?.thrill ?? 0) }))])

  // ---------------------------------------------------------------- the card

  const set = (id: number, s: CoasterSet): boolean => host.act({ type: 'coaster', do: 'set', id, set: s })
  const cardEl = createCoasterCard(host.overlay, {
    rename: (name) => { if (typeof card === 'number') set(card, { name }) },
    act(action, data) {
      const c = openOne(), s = shape()
      switch (action) {
        case 'x': return putAway()
        case 'ride': return ride()
        case 'skip': test = null; return
        case 'seat': if (typeof card === 'number') host.sits?.(card); return
        case 'dressing': dressing = !dressing; return
        case 'build': if (whole) build(whole); return
        case 'borrow': host.borrow?.(Number(data.m)); return
        case 'mark': { const n = s && notesOf(s.on.park, s.reading)[Number(data.i)], p = n && placeOf(s!, n); if (n?.piece !== undefined) picked = n.piece; if (p) host.look(p.x, p.z); return }
        case 'lift': return lift(Number(data.by))
        case 'brakes': return brakes(null)
        case 'brake': if (picked !== null) brakes(picked, data.on === '1'); return
        case 'out': if (picked !== null) takeOut(picked); return
      }
      if (!c || !s) return
      switch (action) {
        case 'open': if (set(c.id, { open: true })) host.play('line.open'); break
        case 'fare': set(c.id, { fareM: Math.max(0, s.reading.fareM + Number(data.by) * LINE_DRAW.fareStepM) }); break
        case 'trains': set(c.id, { trains: c.trains + Number(data.by) }); break
        case 'ink': set(c.id, { ink: { [data.part!]: data.ink } as LineSet['ink'] as CoasterSet['ink'] & object }); break
        case 'set':
          if (data.set === 'head') set(c.id, { head: Number(data.value) })
          else if (set(c.id, { [data.set!]: data.value }) && data.set === 'tune') host.playTune(data.value as LineTune, middleOf(c), 1)
          break
        case 'blinds': if (set(c.id, { blinds: data.down === '1' })) host.play('ui.click', 0.7); break
        case 'camera': { const q = picked === null ? undefined : s.reading.run.pieces[picked]; if (q) { set(c.id, { camera: (s.reading.run.points[q.a]!.s + s.reading.run.points[q.b]!.s) / 2 }); host.play('ui.click') } break }
        case 'draw': if (host.act({ type: 'coaster', do: 'draw', id: c.id })) host.play('ui.card'); break
        case 'back': if (host.act({ type: 'coaster', do: 'back' })) { if (!openOne()) card = null; test = null; picked = null } break
        case 'sell': if (host.act({ type: 'sell', id: c.id, back: true })) { card = null; test = null; host.play('ui.cash') } break
      }
    },
  })
  const since = (key: number | 'drawn', r: CoasterReading): Rode | null => {
    const rode = last.get(key)
    return rode && (Math.abs(rode.view - r.view) > 0.04 || Math.abs(rode.thrill - r.thrill) > 0.04 || rode.riders !== r.riders) ? rode : before.get(key) ?? null
  }
  const crowdOf = ({ thrill, full }: CoasterReading, more: boolean): readonly string[] => [COASTER_CARD.crowd, ...(thrill > COASTER_TASTE.few + 0.3 ? [COASTER_CARD.few] : []), ...(full ? [COASTER_CARD.full(more)] : [])]
  /** What is wrong with the whole track that is only drawn, asked anew when it or the zoo has changed. */
  let judged: { readonly park: FbPark; readonly track: readonly TrackNode[]; readonly is: ReturnType<typeof trackStuck> } | null = null
  const stuck = (track: readonly TrackNode[]): ReturnType<typeof trackStuck> => {
    const park = host.park()
    if (judged?.park !== park || judged.track !== track) judged = { park, track, is: hold.station ? trackStuck(park, hold.station, track) : null }
    return judged.is
  }
  /** What the whole track in chalk would do, for its card. */
  let wouldKept: { readonly park: FbPark; readonly track: readonly TrackNode[]; readonly does: LineDoes } | null = null
  const would = (track: readonly TrackNode[]): LineDoes => {
    const park = host.park(), { station, paper } = hold
    if (!station) return NOTHING_DONE
    if (wouldKept?.park !== park || wouldKept.track !== track) { const lay = { type: 'coaster', do: 'lay', id: null, station, track, set: { open: true }, ...(paper ? { paper: paper.id } : {}) } as const; wouldKept = { park, track, does: host.does?.(lay) ?? coasterDoes(park, lay) } }
    return wouldKept.does
  }
  /** What a piece of it a step higher or lower comes to; or why it cannot be. Asked in every picture, and worked out again only for another park or piece. */
  let steps: { readonly park: FbPark; readonly c: FbCoaster; readonly i: number; readonly to: Map<number, Step | string> } | null = null
  const liftsTo = (c: FbCoaster, i: number, by: number): Step | string => {
    const park = host.park()
    if (steps?.park !== park || steps.c !== c || steps.i !== i) steps = { park, c, i, to: new Map() }
    let out = steps.to.get(by)
    if (out === undefined) {
      const to = lifted(park, c, i, by), lay = liftedTo(c, i, by)
      steps.to.set(by, (out = to.track ? { priceM: to.priceM, guests: lay ? (host.does?.(lay) ?? coasterDoes(park, lay)).guests : 0 } : to.fault ? noSays(park, lay, to.fault, { cashM: host.cashM(), monthM: null }) : MOST.end))
    }
    return out
  }
  const cardView = (): CoasterCardView | null => {
    const s = card === null ? null : shape()
    if (!s) return null
    const { park } = s.on, { coaster: c, reading: r } = s, riding = test !== null && test.till === null, run = r.run, q = c && picked !== null ? run.pieces[picked] : undefined
    const priceM = whole && !c ? laidPriceM(host.park(), hold, groundOf(host.park(), hold)!, whole) : 0, pens = r.answers.filter((a) => stirs(a) >= 0.3).map((a) => a.name)
    const paper = c && drawingOf(c, 0, 0)
    return {
      id: c ? c.id : 'drawn', name: c ? c.name : null, riding, ...(c && host.seat?.() ? { seat: SEAT_WORDS.train } : {}), here: c?.open !== undefined ? host.here?.(c.id) ?? null : null, coaster: c, reading: r, notes: notesOf(park, r), per: host.per ?? 1, sentence: coasterSentence(park, r), at: riding ? test!.s : null,
      before: since(card!, r), told: !riding, crowd: crowdOf(r, (c?.trains ?? 1) < trainsMost(run)), build: !c && whole ? { priceM, paid: priceM <= host.cashM() + 1e-9, lendsM: host.lendsM?.(priceM) ?? null, stuck: stuck(whole)?.says ?? would(whole).no ?? null, does: would(whole), came: ((x) => x && COASTER_CARD.came(x.n, x.m))(hold.station ? newIn(hold.station, whole, hold.paper) : null) } : null,
      backM: c && park.coasterBack?.id === c.id && (c.open === undefined || backUntil > clock) ? park.coasterBack.priceM : null,
      sellM: !c || (c.open === undefined && park.coasterBack?.id === c.id && park.coasterBack.was === null) ? null : coasterSoldM(c),
      trainsMost: trainsMost(run), trainM: COASTER.priceM.train, cashM: host.cashM(), pickedPiece: q ? picked : null,
      piece: c && q ? { m: run.points[q.b]!.h, up: liftsTo(c, picked!, 1), down: liftsTo(c, picked!, -1), rough: r.thrills.some((t) => t.why === 'rough' && t.piece === picked), braked: q.to.brake === true } : null, rough: roughIn(run).filter((x) => !run.pieces[x.piece]!.to.brake).length,
      glass: c ? glassCard(park, c, r, true) : null, hint: !knows, dressing, heads: park.pens.map((p) => ({ pen: p.id, name: p.name })), stirred: pens.length && c?.open !== undefined ? COASTER_CARD.stirred(namesOf(pens)) : '',
      drawn: !!paper && !!park.drawings?.some((d) => d.name === c!.name && JSON.stringify(d.track) === JSON.stringify(paper.track)), photo: ((p) => (c && p ? { url: p.url, says: p.beside } : null))(c && !q ? photos.get(c.id) : undefined),
    }
  }

  // ---------------------------------------------------------------- higher and lower, by two keys and the arrows at the track's end; the wheel is the view's, as everywhere

  const wish = (by: number): void => {
    const up = Math.max(COASTER.up.least, Math.min(COASTER.up.most, hold.wish + by))
    if (up === hold.wish) return
    setHold({ wish: up })
    host.play('ui.click', 0.35)
  }
  /** Through whoever lives where he points, in glass (R351); pressed again, over them as before. */
  const glazes = (): void => {
    if (!inHand || !hold.station) return
    if (homing) goHome(false)
    setHold({ glass: !hold.glass })
    host.play('ui.click', 0.6)
  }
  /** What is too fast gets a brake: of the track in hand what is laid and what comes, till it is pressed again; of one that is open or drawn, every curve. */
  const holds = (): void => {
    if (inHand && hold.station) { const on = !hold.brakes; setHold({ brakes: on, ...(on && hold.before.length ? { before: brakedAll(hold.station, hold.before) } : {}) }); return host.play('ui.click', 0.6) }
    if (card !== null) brakes(null)
  }
  const onKey = (e: KeyboardEvent): void => {
    if (e.target instanceof HTMLInputElement) return
    if (e.code === 'KeyG' && !e.repeat) return glazes()
    if (e.code === 'KeyB' && !e.repeat) return holds()
    if (e.code !== 'KeyE' && e.code !== 'KeyQ') return
    const by = e.code === 'KeyE' ? 1 : -1
    if (inHand && hold.station) wish(by)
    else if (!e.repeat && picked !== null && openOne()) lift(by)
  }
  window.addEventListener('keydown', onKey)

  let doesKept: { of: FbPark; aim: CoasterAim; does: LineDoes } | null = null
  /** What the click would do to the guests, where it makes the track whole: the last piece, or a drawing all of which fits. */
  const does = (park: FbPark, a: CoasterAim, all: readonly TrackNode[] | null): LineDoes => {
    const station = hold.station ?? a.station, track = hold.station ? all : a.laid?.before
    if (a.fault || !a.closes || !station || !track) return NOTHING_DONE
    if (doesKept?.of !== park || doesKept.aim !== a) {
      const lay = { type: 'coaster', do: 'lay', id: hold.of?.id ?? null, station, track, set: { open: true }, ...(hold.paper ? { paper: hold.paper.id } : {}) } as const
      doesKept = { of: park, aim: a, does: host.does?.(lay) ?? coasterDoes(park, lay) }
    }
    return doesKept.does
  }
  /** The lowest place in the window of a drawing where it would lie. */
  /** The rings in sight, and what of the track leads to where the hand is, as points of the page. */
  let rings: readonly number[] = []
  const worksAt = (run: TrackRun, to: number): { x: number; y: number }[] =>
    [...rings.map((c) => host.screenOf((xOf(c) + 0.5) * M, (yOf(c) + 0.5) * M, 0)), ...run.points.slice(Math.max(0, to - TAIL), to + 1).flatMap((p, k) => (k % 3 ? [] : [host.screenOf(p.x * M, p.y * M, p.h), host.screenOf(p.x * M, p.y * M, 0)]))].filter((p) => p !== null)
  /** The whole of a track as it lies on the page, for what is asked about it and what is marked on it: the rails, and their posts down to the ground. */
  const trackBoxes = (run: TrackRun | undefined): Rect[] => {
    const all = run?.points ?? [], each = Math.max(2, Math.ceil(all.length / TRACK_BOXES)), out: Rect[] = []
    for (let i = 0; i < all.length; i += each) {
      const some = [all[i]!, all[Math.min(all.length - 1, i + (each >> 1))]!, all[Math.min(all.length - 1, i + each)]!].flatMap((p) => [host.screenOf(p.x * M, p.y * M, p.h), host.screenOf(p.x * M, p.y * M, 0)]).filter((p) => p !== null)
      if (some.length) out.push({ left: Math.min(...some.map((p) => p.x)) - 4, right: Math.max(...some.map((p) => p.x)) + 4, top: Math.min(...some.map((p) => p.y)) - 6, bottom: Math.max(...some.map((p) => p.y)) + 4 })
    }
    return out
  }
  /** The station as it would stand, with its roof. */
  const stationBox = (corner: number): Rect[] => { const box = groundBox([[0, 0], [2, 0], [0, 2], [2, 2]].flatMap(([i, j]) => [0, 14].map((y) => host.screenOf((xOf(corner) + i!) * M, (yOf(corner) + j!) * M, y)))); return box ? [box] : [] }
  const footOf = (track: readonly TrackNode[]): { x: number; y: number } | null => {
    const at = track.map((t) => host.screenOf((xOf(t.cell) + 1) * M, (yOf(t.cell) + 1) * M, 0)).filter((p) => p !== null), xs = at.map((p) => p.x)
    return at.length ? { x: (Math.min(...xs) + Math.max(...xs)) / 2, y: Math.max(...at.map((p) => p.y)) } : null
  }
  const dressOf = (c: FbCoaster): string => JSON.stringify([c.track, c.look, c.ink, c.head, c.camera])
  /** What the camera of a coaster has before it as a train's middle passes: the riders, and who runs beside them. */
  const shoot = (park: FbPark, c: FbCoaster, r: CoasterReading, riders: number): void => {
    const s = cameraAt(r, c.camera), p = pointAt(r.run, Math.max(0, s - 0.55)), a = r.answers.find((x) => s > x.from - 0.4 && s < x.to + 0.6), pen = a && penById(park, a.pen)
    let x = p.x * M, z = p.y * M, y = p.h, half = 15
    if (pen && a?.glass !== undefined) { half = 22; y = 6 } else if (pen) {
      const side = sideOf(pen) * M, px = xOf(pen.corner) * M, pz = yOf(pen.corner) * M, bx = Math.min(px + side - 8, Math.max(px + 8, x)), bz = Math.min(pz + side - 8, Math.max(pz + 8, z))
      half = Math.min(30, Math.max(17, Math.hypot(bx - x, bz - z, y - 3) * 0.55 + 12))
      x = (x + bx) / 2; z = (z + bz) / 2; y = (y + 4) / 2
    }
    snapped = { id: c.id, at: { x, y, z, half }, of: dressOf(c), riders, beside: a?.name ?? '' }
    host.flash?.(p.x * M, p.y * M)
  }
  /** What a train sounds like where the view is near enough to hear it. */
  const hear = (t: TrainNow, half: number): void => {
    const was = heard.get(t.key), now = was ?? { s: t.s, falls: false, chainAt: -9, rushAt: -9 }
    heard.set(t.key, now)
    now.s = t.s
    const p = pointAt(t.run, t.s), at = { x: p.x * M, z: p.y * M }, on = half < HEARD_WITHIN ? host.screenOf(at.x, at.z, p.h) : null
    const falls = p.slope < -0.28 && p.v > 7, begins = falls && !now.falls
    now.falls = falls || (now.falls && p.slope < -0.06)
    if (!on || on.x < 0 || on.y < 0 || on.x > innerWidth || on.y > innerHeight) return
    const loud = 1 - (0.8 * half) / HEARD_WITHIN
    if (t.run.pieces[p.piece]?.chain && clock - now.chainAt > 0.95) { now.chainAt = clock; host.play('coaster.chain', loud, { at }) }
    // Its long falls are heard as what they are, on the empty train as on a full one (day-2, 2026-12-24: "no sound of its own that I heard").
    const deep = begins ? fallsBy(t.run, t.s) : 0
    if (deep >= DIVE_FROM) { now.rushAt = clock + 0.6; host.play('ride.dive', loud, { at, count: Math.round(1 + ((deep - DIVE_FROM) / 24) * 4) }) }
    if (begins && t.riders > 0) host.play('coaster.scream', loud, { at })
    if ((begins || p.v > 13) && clock - now.rushAt > 1.4) { now.rushAt = clock; host.play('coaster.rush', loud, { at, count: Math.round((p.v - 6) / 4) }) }
  }
  const inWindow = (p: RideMark['at'] | null): { x: number; y: number } => {
    const c = scene.testAt()
    if (!p || !c) return { x: 0.5, y: 0.4 }
    const dx = p.x - c.x, dz = p.z - c.z, dy = p.y - c.y, k = 172 / (2 * RIDE.half)
    return { x: 0.5 + ((dx - dz) * Math.SQRT1_2 * k) / 300, y: 0.5 + (((dx + dz) * Math.SQRT1_2 * 0.5 - dy * 0.866) * k) / 172 }
  }
  const HEARD: Readonly<Partial<Record<RideNote['kind'], string>>> = { answer: PAW, sight: EYE, works: CROSSED }

  /** As the gondola's (D112): no station of it finds room. */
  const rooms = createRoomWatch(() => performance.now()), noStation = (park: FbPark): string | null => { const no = rooms.of(park, { ride: true }); rooms.step(); return no && NO_ROOM_FOR.row(no) }
  const tool: CoasterHand = {
    els: [cardEl.el],
    has: (id) => coasterById(host.park(), id) !== undefined,
    drawnOn: () => (hold.station && !hold.of ? chalkGround({ station: hold.station, before: whole ?? hold.before, after: whole ? [] : hold.after }) : host.park().chalk ? chalkGround(host.park().chalk!) : []),
    tests: () => test !== null && test.till === null,
    saysAt: (x, y) => over.saysAt(x, y),
    tunes: () => coasters().filter((c) => c.open !== undefined && c.tune !== 'none').map((c) => ({ tune: c.tune, at: middleOf(c) })),
    seat: scene.seat,
    car(id, k) {
      const c = coasterById(host.park(), id), run = c && runFor(c), car = scene.front(id, k)
      if (!c || !run || !car) return null
      const t = trainNow(c, run, k), p = pointAt(run, t.s)
      return { car, kind: 'train', stands: t.stands, v: t.stands ? 0 : p.v, slope: p.slope, chain: run.pieces[p.piece]?.chain ?? false, glass: p.glass === true, falls: p.slope < 0 ? fallsBy(run, t.s) : 0, riders: host.riders?.(id, k) ?? 0,
        stop: t.stands && t.s === 0 ? { ...middleOf(c), ticks: t.goes } : null }
    },
    sooner(id, within, sees) {
      const n = tool.next(id), more = n ? n.ticks - within : 0
      if (more <= 0) return 0
      const hidden = (at: number): boolean => coasters().every((c) => {
        const run = c.open === undefined ? undefined : runFor(c)
        return !run || Array.from({ length: c.trains }, (_, k) => trainAt(run, c.trains, k, at).s).every((s) => [0, 0.9, 1.75].every((back) => { const p = pointAt(run, (((s - back) % run.long) + run.long) % run.long); return !sees(p.x * M, p.h, p.y * M) }))
      })
      return hidden(ridden) && hidden(ridden + more) ? more : 0
    },
    next(id) {
      const c = coasterById(host.park(), id), run = c && runFor(c), now = Math.floor(ridden)
      if (!c || !run || c.open === undefined) return null
      if (nextOf?.run !== run || nextOf.trains !== c.trains || nextOf.now !== now) {
        let is: { k: number; at: number } | null = null
        for (let dt = 0; is === null && dt < roundOf(run) + 60; dt += 2) for (let k = 0; k < c.trains && is === null; k++) { const t = trainAt(run, c.trains, k, now + dt); if (t.boards && t.into < COASTER_RUN.standTicks - LEAST_STAND) is = { k, at: now + dt } }
        nextOf = { run, trains: c.trains, now, is }
      }
      return nextOf.is && { k: nextOf.is.k, ticks: nextOf.is.at - now, at: middleOf(c) }
    },
    mine(at) { mine = at },
    trains: () => running,
    glass() {
      const park = host.park()
      return coasters().filter((c) => c.glass && c.id !== hold.of?.id).flatMap((c) => tunnelsBy(park, c.id).filter((t) => t.place.kind === 'pen' && t.place.lives).map((tunnel): GlassNow => {
        const by = running.filter((t) => t.of === c.id).map((t) => ({ key: t.key, s: t.s - MIDDLE, v: (pointAt(t.run, Math.max(0, Math.min(t.run.long, t.s))).v * COASTER_RUN.faster) / M, way: 1 as const, ...(t.key === TEST_TRAIN ? { test: true as const } : {}) }))
        return { tunnel, does: GLASS_ANSWERS[tunnel.place.lives!].does, worn: readOf(c)?.answers.find((a) => a.pen === tunnel.place.id)?.glass ?? 0, blinds: blindsDown(park, c), cable: false, by }
      }))
    },
    snap: () => snapped,
    took(id, url) { if (snapped?.id === id) photos.set(id, { url, of: snapped.of, day: host.park().day, riders: snapped.riders, beside: snapped.beside }) },

    fresh: () => (inHand && !hold.station && !hold.of ? { kind: 'coaster', hold } : null),
    goes: () => tool.fresh(),
    held: () => null,
    // Not by `leave`: what lies half laid here in chalk would be wiped as he goes by with a drawing.
    gives() { if (tool.fresh()) { inHand = false; hold = NO_COASTER; aimKey = '' } },
    takes(ride) {
      if (ride.kind !== 'coaster' || hold.station || whole || host.park().chalk) return false
      hold = ride.hold
      inHand = tried = true
      aimKey = ''
      return true
    },
    holding: () => inHand,
    showing: () => card !== null,
    shelf() {
      const park = host.park(), on = groundOf(park, hold), tiles: ShelfTile[] = [], begun = hold.station !== null && !hold.of
      const costs = begun && on ? laidPriceM(park, hold, on, whole ?? hold.before) : 0
      if (whole && begun) tiles.push({ id: 'coaster:drawn', name: LINE_TILES.drawn, icon: TILE_ICON, price: LINE_TILES.toBuild(money(costs)), on: card === 'drawn', wanted: costs <= host.cashM() && stuck(whole) === null })
      tiles.push({ id: 'coaster:lay', name: begun || (park.chalk && !hold.of) ? COASTER_TILES.go : COASTER_TILES.start, icon: TILE_ICON, price: !begun ? noStation(park) ?? COASTER_TILES.from(COASTER.leastM) : whole ? money(costs) : wholeM === null ? COASTER_TILES.from(Math.max(COASTER.leastM, costs)) : COASTER_HAND.finished(wholeM), dear: (begun || !noStation(park)) && (whole ? costs : wholeM ?? Math.max(COASTER.leastM, costs)) > host.cashM(), on: inHand && !hold.paper && !hold.of,
        // Until he has had it in hand: whoever looks under Rides for the gondola sees that something else came (co-new-2).
        ...(!tried && !begun && !park.chalk && !coasters().length && !park.drawings?.length ? { fresh: NEW } : {}) })
      for (const c of coasters()) tiles.push({ id: `coaster:${c.id}`, name: c.name, icon: iconOf(c), price: c.open !== undefined ? '' : COASTER_CARD.notOpen, on: card === c.id || (inHand && hold.of?.id === c.id), his: true })
      for (const d of park.drawings ?? []) tiles.push({ id: `coaster:paper:${d.id}`, name: d.name, icon: PAPER_ICON, price: d.shipped ? COASTER_TILES.pieces : COASTER_TILES.paper(money(drawingM(d))), dear: !d.shipped && drawingM(d) > host.cashM(), on: inHand && hold.paper?.id === d.id && !hold.station })
      let under = ''
      if (inHand && hold.station) {
        // Offered from the station on, as soon as a way home is known.
        const s = shape(), r = s?.reading, home = !homing && (hold.before.length > 1 || hold.after.length > 0 || (on !== null && homeSeek.knows(on.park, halfOf(hold, on), []) === true))
        under = `<div class="fb-line-next"><button data-action="co-down" ${hold.wish <= COASTER.up.least ? 'disabled' : ''}>&minus; ${esc(COASTER_CARD.lower)}<kbd>${esc(KEY.trackDown)}</kbd></button><button disabled style="opacity:1"><b>${hold.wish * COASTER.stepM} m</b><small>high</small></button><button data-action="co-up" ${hold.wish >= COASTER.up.most ? 'disabled' : ''}>+ ${esc(COASTER_CARD.higher)}<kbd>${esc(KEY.trackUp)}</kbd></button></div>` +
          // Pressed, it is answered where the track comes home, yes or no (`hand`).
          `<button data-action="co-glass" class="${hold.glass ? 'on' : ''}">${esc(TUNNEL_HAND.tile)}<br><small>${esc(TUNNEL_HAND.does)}<br>${esc(TUNNEL_HAND.costs)}</small></button>` +
          (home ? `<button data-action="co-home">${esc(hold.after.length ? COASTER_TILES.join : COASTER_TILES.home)}</button>` : '') + (hold.of && hold.after.length > 1 ? `<button data-action="co-more">${esc(COASTER_TILES.nextToo)}</button>` : '') +
          (s && r ? coasterSoFar(r, notesOf(s.on.park, r)) : '') + `<div class="fb-line-say">${esc(COASTER_TILES.back)}</div>`
      } else if (inHand) under = `<div class="fb-line-say">${esc(hold.paper ? COASTER_TILES.turnPaper : COASTER_TILES.turn)}</div>`
      return { tab: 'rides', tiles, ...(under ? { under } : {}) }
    },
    shelfDid(action, data) {
      switch (action) {
        case 'co-up': return wish(1)
        case 'co-down': return wish(-1)
        case 'co-home': goHome(!homing); host.play('ui.click', 0.6); return
        case 'co-yes': if (homing) lay(true); return
        case 'co-glass': return glazes()
        case 'co-more': setHold({ after: soundAfter(hold.after, 1) }); host.play('ui.click', 0.6); return
        case 'shelf': break
        default: return
      }
      const { id = '' } = data
      if (id === 'coaster:lay') { if (inHand && !hold.paper) { leave(); host.play('ui.click', 0.6) } else { if (hold.paper && !hold.station) hold = NO_COASTER; takeUp() } } else if (id === 'coaster:drawn') { if (card === 'drawn') putAway(); else { putAway(); leave(); card = 'drawn'; bring = true; host.opened(); host.play('ui.click', 0.7) } } else if (id.startsWith('coaster:paper:')) {
        const d = host.park().drawings?.find((x) => x.id === Number(id.slice(14)))
        if (!d) return
        putAway()
        host.opened()
        hold = { ...NO_COASTER, flip: d.flip, paper: d }
        whole = null
        inHand = true
        aimKey = ''
        host.play('ui.pick')
      } else { const n = Number(id.slice(8)); if (card === n) putAway(); else tool.open(n) }
    },
    pick() {
      if (pulling) { pulling = false; if (pulled) return true }
      if (inHand) { lay(); return true }
      // A press on what is only drawn did nothing at all (d 56 of the fifth jobs, 2026-12-30).
      const plan = test ? null : planNow(), under = plan && at()
      if (plan && under && (nearestPiece(plan) !== null || stationCells(plan.station).includes(cellOf(Math.floor(under.x), Math.floor(under.y))))) { openPlan(); return true }
      const c = openOne()
      if (!c || (test && test.till === null)) return false
      const i = nearestPiece(c)
      if (i === null) { if (picked !== null) { picked = null; return true } return false }
      picked = picked === i ? null : i
      host.play('ui.click', 0.6)
      return true
    },
    undo: () => inHand && tool.back(),
    back() {
      if (!inHand) return false
      if (homing) { goHome(false); return true }
      if (hold.glass) { glazes(); return true }
      if (hold.before.length) { setHold({ before: lessOne(hold.before) }); test = null; host.play('ui.click', 0.7) } else if (hold.station && !hold.of) { setHold({ station: null }); host.play('ui.click', 0.7) } else leave()
      return true
    },
    steps() {
      if (!homing) return false
      goHome(false)
      return true
    },
    putDown() {
      tool.steps()
      if (!inHand) return false
      leave()
      return true
    },
    turn() {
      if (!inHand) return false
      if (hold.station) return true
      if (hold.paper) setHold({ face: TURNS[(TURNS.indexOf(aim?.station?.turn ?? 'south') + 1) % 4]! })
      else setHold({ flip: !hold.flip })
      host.play('ui.click', 0.6)
      return true
    },
    // A press that moves pulls the track along behind the pointer, where it takes hold of its end or of a ring; anywhere else it moves the map (co-new-1).
    draws() {
      const p = at()
      if (!inHand || !hold.station || homing || hold.glass || !p) return false
      const end = headOf({ station: hold.station, before: hold.before }).cell, off = (c: number): number => Math.hypot(p.x - xOf(c) - 0.5, p.y - yOf(c) - 0.5)
      if (off(end) > END && !litForCoaster(host.park(), hold).some((c) => off(c) < RING)) return false
      pulling = true
      pulled = 0
      return true
    },
    drawn(done) {
      if (!pulling) return
      const p = at(), on = groundOf(host.park(), hold)
      if (p && on && !done) {
        const h = hold.before.at(-1) ?? null, x = h ? xOf(h.cell) + 0.5 : xOf(hold.station!.corner) + 1, y = h ? yOf(h.cell) + 0.5 : yOf(hold.station!.corner) + 1
        if (Math.hypot(p.x - x, p.y - y) >= PULL) {
          const a = aimNow()
          if (a && !a.fault && a.add.length === 1 && !a.closes && !a.back) { lay(); pulled++ }
        }
      }
      if (done) { pulling = false; if (!pulled) lay(); else if (inHand && hold.before.length) host.clears(hold.before.at(-1)!.cell) }
    },
    open(id) {
      if (!coasterById(host.park(), id)) return
      if (card !== id) putAway()
      leave()
      card = id
      bring = true
      test = null
      picked = null
      host.opened()
      host.play('ui.click', 0.7)
    },
    close: putAway,
    hand() {
      if (!inHand) return null
      const a = aimNow(), park = host.park(), held = a ? laidOn(a) : hold, on = groundOf(park, hold), all = a && on && hold.station ? wholeOf(halfOf(held, on), a.add) : null
      // No way home from what lies: what undoes it is said as well. Else of the piece he points at, before it lies there. And with a way home there is a price for the whole.
      const seeks = on && hold.station && !homing && !hold.glass && !a?.closes ? halfOf(held, on) : null, costs = (of: Half, way: readonly TrackNode[]): number => laidPriceM(park, held, on!, wholeOf(of, way) ?? way), comes = seeks && homeSeek.look(on!.park, seeks, [], costs)
      const rings = a && (a.closes || !a.fault) ? a.add : NONE, next = seeks && a && !a.fault ? comes && homeSeek.look(on!.park, seeks, rings, costs) : null, way = seeks && rings.length ? homeSeek.way(on!.park, seeks, rings) : null, piece = way && wholeOf(seeks!, [...rings, ...way])
      // With the pointer on the station, on the tray, and as it lies, the tray and the pointer have one sum.
      const its = trackOf(held, rings), m = !on || !hold.station || comes === false ? null : a && all && (a.closes || (homing && !a.fault)) ? laidPriceM(park, held, on, all) : piece ? laidPriceM(park, held, on, piece) : comes && !rings.length ? homeNow(park, held, on)?.m ?? null : sumOf === its ? wholeM : null
      wholeM = m
      sumOf = its
      if (!a) return null
      const track = on && hold.station && a.add.length ? all ?? withAdd(held.before, a.add) : null
      const now = on && track ? read(on, track) : null, was = on && held.before.length ? read(on, held.before) : null
      lost = seeks && !a.back && a.stuck === undefined ? ringsOf(on!.park, seeks, comes, comes === null || (!a.fault && next === null)) : NONE
      let rows: HandRow[] = coasterSays(park, held, a, on, now, was, does(park, a, all), host.cashM(), wholeM)
      if (seeks && !a.fault) rows = [...saysLost(rows, comes, next)]
      if (homing && asLaid && !a.fault) rows.splice(1, 0, { icon: null, text: COASTER_HAND.goes(asLaid.before.length + asLaid.after.length - hold.before.length - hold.after.length, glassy(asLaid) > glassy(hold)), bad: glassy(asLaid) > glassy(hold) })
      // Out of the way he is going: under the ring where the track runs across the window, beside it where it runs up or down.
      const run = now?.run, i = run ? run.pieces[held.before.length + a.add.length - 1]?.b : undefined, end = run && i !== undefined ? run.points[i]! : null
      if (end) {
        const from = run!.points[Math.max(0, i! - 5)]!, dx = end.x - from.x, dy = end.y - from.y, across = Math.abs(dx - dy) > Math.abs(dx + dy) / 2
        // Asked to come home it is answered yes or no with a button: a click past the zoo's edge had done nothing, and no word said where to click (co-new-1).
        const costs = on && all ? laidPriceM(park, held, on, all) : 0, asks = homing && all && !a.fault ? [
          ...(costs <= host.cashM() + 1e-9 ? [{ action: 'co-yes', says: hold.of ? COASTER_HAND.mend(costs) : COASTER_HAND.build(costs), main: true }] : hold.of ? [] : [{ action: 'co-yes', says: COASTER_HAND.leave, main: true }]),
          { action: 'co-home', says: COASTER_TILES.go },
        ] : undefined
        const at_ = host.screenOf(end.x * M, end.y * M, 0) ?? (asks ? { x: innerWidth / 2, y: innerHeight * 0.6 } : null), left = at_ !== null && (across ? dx - dy < 0 : at_.x > innerWidth * 0.62)
        return { rows, at: at_ && { x: at_.x + (left ? -34 : 34), y: at_.y }, left, foot: a.add.some((n) => n.glass) ? footOf(a.add.filter((n) => n.glass)) : across && at_ ? { x: at_.x, y: at_.y + 16 } : null, ...(asks ? { asks, about: trackBoxes(run) } : { works: worksAt(run!, i!) }) }
      }
      const st = a.station
      return { rows, at: st ? host.screenOf((xOf(st.corner) + 2) * M, yOf(st.corner) * M, 6) : host.pointer().plan ? { x: host.pointer().x + 14, y: host.pointer().y } : null, left: false, foot: a.laid ? footOf(a.laid.track) : st ? host.screenOf((xOf(st.corner) + 2) * M, (yOf(st.corner) + 2) * M, 0) : null, about: st ? stationBox(st.corner) : [] }
    },
    marks() {
      if (!inHand) return []
      // Once its station stands the scene marks where a piece can end, over walks and water too.
      const red = redOf(host.park(), aim?.fault ?? null)
      if (hold.station) return red
      const lit = litForCoaster(host.park(), hold)
      return [...lit.map((cell) => ({ cell, colour: '#fff8e0', opacity: lit.length < 60 ? 0.6 : 0.3 })), ...red]
    },
    frame(tick, seconds, half, mpp) {
      clock += seconds
      halfNow = half
      const park = host.park()
      if (park.coasterBack !== backOf) { backOf = park.coasterBack; backUntil = clock + BACK_SECONDS }
      // While the clock stands nothing of it is lost (R359).
      else if (tick === tickWas && backUntil > clock - seconds) backUntil += seconds
      tickWas = tick
      if (typeof card === 'number' && !openOne()) { card = null; test = null; picked = null }
      if (hold.of && coasterById(park, hold.of.id) !== hold.of) leave()
      // Its ground is lit as it is worked out, place by place; what the hand says is asked anew with it.
      if (inHand && !hold.station) for (const till = performance.now() + HOMES_MS; performance.now() < till && asksHome(park, hold); ) aimKey = ''
      seeksLead(inHand ? aimNow() : null)
      const a = aimNow(), on = groundOf(park, hold)
      let drawn: DrawnTrack | null = null
      if (hold.station && on) {
        drawn = { park: on.park, id: on.id, station: hold.station, before: whole ?? laidOn(a).before, add: inHand && a && !a.station ? a.add : [], after: whole ? [] : hold.after, look: hold.of?.look ?? hold.paper?.look ?? 'timber', ink: hold.of?.ink ?? hold.paper?.ink ?? { train: 'red', rails: 'gold', posts: 'cream' }, bad: a?.fault != null, ...(inHand || hold.of ? {} : { plan: true }), ends: inHand && !homing ? (leads().length ? leads() : litForCoaster(park, hold, at())) : [], heads: inHand && !homing ? headsFor(park, hold) : [], lost: inHand && !homing ? lost : [], goal: inHand && (hold.before.length > 1 || hold.after.length > 0) ? goalOf(halfOf(hold, on)).cell : null }
      } else if (inHand && a?.station) {
        const s = stood(park, a.station), ok = !('code' in s) && !a.fault
        drawn = { park: ok ? (s as { park: FbPark }).park : park, id: ok ? (s as { id: number }).id : -1, station: a.station, before: NONE, add: a.laid?.before ?? NONE, after: a.laid?.after ?? NONE, look: hold.paper?.look ?? 'timber', ink: hold.paper?.ink ?? { train: 'red', rails: 'gold', posts: 'cream' }, bad: !ok, ends: [], heads: [], lost: [], goal: null, ...(a.laid ? { paper: a.laid } : {}) }
      }
      rings = drawn?.ends ?? NO_RINGS
      // The empty train goes round, or over the piece just laid; each thing it passes counts as it passes.
      if (test) {
        const s = shape(), piece = test.till !== null, run = piece ? hold.station && runFor({ station: hold.station, track: hold.before }) : s?.reading.run
        if (!run || (!piece && !s)) test = null
        else {
          // Slower where an animal answers: that is what one wants to see.
          const there = !piece && s!.reading.answers.some((a) => test!.s > a.from - 0.6 && test!.s < a.to + 1)
          test.t += seconds * (piece ? 10 : Math.max(10, run.ticks / RIDE.seconds) * (there ? RIDE.slow : 1))
          test.s = pointAtTick(run, test.t).s
          if (!piece) {
            const notes = notesOf(s!.on.park, s!.reading)
            for (; test.seen < notes.length && notes[test.seen]!.at <= test.s; test.seen++) {
              const n = notes[test.seen]!
              cardEl.pop(n.pops, n.worth, inWindow(placeOf(s!, n)), HEARD[n.kind])
              host.play(n.worth >= 0 ? 'line.sight' : 'line.spoil', 0.8, { count: notes.slice(0, test.seen).filter((x) => x.worth > 0).length })
            }
            if (test.s >= run.long - 0.02) { test = null; host.play('ui.card', 0.8) }
          } else if (test.t >= test.till!) test = null
        }
      }
      const shown = coasters().filter((c) => c.id !== hold.of?.id), resting = new Set(coasters().filter((c) => c.open === undefined).map((c) => c.id))
      ridden = tick
      const keys = scene.frame({ park, coasters: shown, drawn, resting, clock: tick, mine: mine && { coaster: mine.ride, train: mine.k }, picked: typeof card === 'number' && picked !== null ? { coaster: card, piece: picked } : null, test: test ? { coaster: test.id, s: test.s } : null, half, mpp }, seconds)
      running = [
        ...shown.filter((c) => !resting.has(c.id)).flatMap((c) => { const run = runFor(c)!, { answers } = readOf(c)!; return Array.from({ length: c.trains }, (_, k) => ({ k, t: trainNow(c, run, k) })).filter(({ t }) => !t.stands).map(({ k, t }): TrainNow => ({ key: `${c.id}:${k}`, of: c.id, run, answers, s: t.s, riders: host.riders?.(c.id, k) ?? 0 })) }),
        ...(test ? ((s) => (s && test!.till === null ? [{ key: TEST_TRAIN, of: s.coaster?.id ?? null, run: s.reading.run, answers: s.reading.answers, s: test!.s, riders: 0 }] : []))(shape()) : []),
      ]
      snapped = null
      for (const t of running) {
        const from = heard.get(t.key)?.s ?? t.s, c = t.of === null ? undefined : coasterById(park, t.of)
        // The one he sits in is heard from in it (areas/frontSeat.ts).
        if (!mine || t.key !== `${mine.ride}:${mine.k}`) hear(t, half)
        if (!c) continue
        const r = readOf(c)!, cam = cameraAt(r, c.camera), old = photos.get(c.id)
        if (from < cam && t.s >= cam && (!old || old.of !== dressOf(c) || (t.riders >= 4 && (old.riders < 4 || old.day !== park.day)))) shoot(park, c, r, t.riders)
      }
      for (const key of heard.keys()) if (!running.some((t) => t.key === key)) heard.delete(key)
      return { still: scene.still, moving: scene.moving, keys }
    },
    card(on, seconds) {
      if (!on) { over.clear(); return cardEl.frame(null, false, seconds) }
      cardEl.frame(cardView(), card !== null && test !== null && test.till === null, seconds)
      const c = bring ? openOne() ?? (card === 'drawn' && hold.station && whole ? { station: hold.station, track: whole } : null) : null
      bring = false
      if (c) host.aside([...stationCells(c.station), ...c.track.map((n) => n.cell)], cardEl.el.getBoundingClientRect())
      const marks = marksNow(), boards = boardsNow()
      over.frame(marks, boards, marks.length || boards.some((b) => b.id === 'plan') ? trackBoxes(shape()?.reading.run) : [])
    },
    window() {
      const box = cardEl.window(), p = scene.testAt()
      return box && p && test && test.till === null ? { box, card: cardEl.el.getBoundingClientRect(), at: { x: p.x, y: p.y, z: p.z, half: RIDE.half } } : null
    },
    dispose() {
      window.removeEventListener('keydown', onKey)
      cardEl.dispose()
      scene.dispose()
      over.dispose()
    },
  }
  return tool
}
const NONE: readonly TrackNode[] = []
