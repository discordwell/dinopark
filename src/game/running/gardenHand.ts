/**
 * The hand that furnishes the zoo (R299): a piece from the Garden tab over the spots of six metres, set with a click or
 * drawn in a row, turned, coloured, taken up again. What it shows is the act done to a copy, as the builder's own hand
 * does. What is in hand stays there until Escape or another choice, whatever it is.
 */
import { cornersOf } from '../../core/frontback/corners.ts'
import { wornBy } from '../builder/fbScene.ts'
import { px, tall, wide, words } from '../front/words.ts'
import { KEY } from '../../core/view/keyNames.ts'
import { GARDEN_INKS, gardenPiece } from '../../assets/looks/brochure/garden/index.ts'
import type { SoundName } from '../../contract/view.ts'
import type { EntityView } from '../../contract/view.ts'
import { GIVEN, INK_COMES, PLATES, PLATE_MAX, SCENERY, SCENERY_KINDS, SHED, SPOT, forLooks, type SceneryKind } from '../../core/data/scenery.ts'
import { act, type Action, type Outcome, type Put } from '../../core/frontback/actions.ts'
import { attentionOrder } from '../../core/frontback/attention.ts'
import { reading } from '../../core/frontback/hand.ts'
import { readLines } from '../../core/frontback/line.ts'
import { grows, likeIt } from '../../core/frontback/brought.ts'
import { BROUGHT } from '../../core/view/broughtWords.ts'
import { KIND, TURNS, cellOf, isPath, penEnds, sideOf, xOf, yOf, type Brought, type FbPark, type FbPiece, type Had, type Turn } from '../../core/frontback/park.ts'
import { closeKinds, nearRail } from '../../core/frontback/scenery.ts'
import { cutOn } from '../../core/frontback/moments.ts'
import { MASON, momentSays } from '../../core/view/momentWords.ts'
import { SH, SW, castIs, cellOfSpot, cornerSpot, hasCome, isBound, isDear, kindOn, laidOn, middleOf, penAround, refusedAt, spanOf, spotAt, spotUnder, spotsOf, statueOf, sxOf, syOf, unfit, walkRuns, worthM, type StatueOf } from '../../core/frontback/pieces.ts'
import { STAR_ROUND } from '../../core/frontback/rules.ts'

import type { Run } from '../../core/running/state.ts'
import { besideTheWay, freeFront, middleOfSpot, towardWalk } from '../../core/view/gardenRow.ts'
import { isFolkThing } from '../../core/data/folk.ts'
import { DIG, LAY, TUNNELS } from '../../core/data/frontBack.ts'
import { createGoldRows, fillsGold, type GoldRow, type GoldRows } from '../../core/view/goldRows.ts'
import { gardenGround, type GardenGround } from '../../core/view/gardenGround.ts'
import { darkWalk, gardenList, pieceSays, pieceUnder, plantSays, small } from '../../core/view/gardenView.ts'
import { cratedNames } from '../../core/view/cutSays.ts'
import { isLays, layPlan, liftPlan, tunnelFor, type LayPlan, type Lays } from '../../core/view/layWay.ts'
import { hasKeepers } from '../../core/frontback/rules.ts'
import { CAME_ALONG, COMES_TO, CRATED, DRAW_HINT, FEEDER_HINT, PEN_HINT, FIELD_HINT, FOR_LOOKS, INK_NAME, IN_A_PEN, LOOK_NAME, NEW, NOT_HERE, PIECE_BUTTON, PLATE, STATUE_STANDS, TAKE_UP, TILE_NAME, LAYS_NAME, TUNNEL_HINT } from '../../core/view/gardenWords.ts'
import type { HandLine } from '../../core/view/runView.ts'
import { BEST_PLACE } from '../../core/view/runWords.ts'
import { GOLD_EDGE, createEdgeButton, offWindow } from '../builder/edgeMark.ts'
import { drawTo } from '../builder/isoPointer.ts'
import { bridgesIn } from '../builder/walkBridge.ts'
import { createPanel, esc, lettersOf, roomFor } from '../builder/panels.ts'
import type { Shelf } from '../builder/shelves.ts'
import type { CellMark } from '../builder/topDownScene.ts'
import { GARDEN_ICON } from './gardenIcons.ts'
import { createSetRing } from './setRing.ts'

type Held = SceneryKind | 'take' | Lays
type Decor = Extract<Action, { readonly type: 'decor' }>
interface Point { readonly x: number; readonly z: number }
/** A piece of a row, and which way the row runs at it. */
type InRow = Pick<Put, 'spot' | 'turn'> & { readonly down: boolean }

export interface GardenHost {
  /** The park with the money there is now. */
  park(): FbPark
  run(): Run
  act(action: Action): boolean
  play(sound: SoundName, volume?: number): void
  screenOf(x: number, z: number, y?: number): { x: number; y: number } | null
  /** Those of his that live in other areas of the island, a statue of whom can stand here too: each by a number no pen has (below nought). */
  others?(): readonly StatueOf[]
  /** R349: what has happened to the animal of a pen here, or to one of the others, the oldest first; and the ground this is. */
  moments(id: number): readonly Had[]
  ground(): string
  /** On the island the hand works on the ground under the pointer, and he took what is in it from the tray of another: the number a pen of that ground goes by on this one. */
  asHere?(on: string, pen: number): number
  /** And a piece that stands there, set down here: what taking it up there brings back, $M, and the click that does both. */
  readonly over?: { worthM(on: string, piece: number): number; act(on: string, piece: number, put: Put): boolean }
  /** The same whether or not it is on the window. */
  pageOf(x: number, z: number): { x: number; y: number }
  /** The view goes there, on that ground; and whether a panel lies over a point of the page: for the mark that points to gold off the window. */
  look(x: number, z: number, on: string): void
  /** The map goes from under the list, where any of these places of the ground lies under it, by no more than it must. */
  aside(places: readonly Point[]): void
  covered(x: number, y: number): boolean
  /** Where the pointer is on the page. */
  pointer?(): { readonly x: number; readonly y: number } | null
  /** The view is so far off that a piece is a few pixels. */
  far?(): boolean
}

/** One frame of what is in hand. */
export interface GardenNow {
  readonly ghost: readonly EntityView[]
  readonly marks: readonly CellMark[]
  /** The park as the click would leave it. */
  readonly after: FbPark
  /** A tunnel is in his hand, or would be taken up: the ground whose tunnels are seen below then, with what would be dug or with what is still there (builder/underground.ts). */
  readonly digs?: FbPark
  /** The pens whose lines to the works are drawn while something that hides is in hand. */
  readonly crossed: readonly number[]
  readonly lines: readonly HandLine[]
  /** The ground under it, west to east and north to south, in metres: where the lines stand. */
  readonly foot: { readonly x0: number; readonly z0: number; readonly x1: number; readonly z1: number } | null
  /** The squares he works at, metres: where it goes, the gold and the dark ones, and the walk by it. The lines keep off them. */
  readonly works: readonly Point[]
}

export interface GardenHand {
  /** The tab's tiles; nothing before the first animal. `wanted`: the piece the assistant has just named. */
  shelf(wanted: SceneryKind | null): Shelf
  /** The tab was left: what stood in it as new has been seen. */
  left(): void
  holding(): Held | null
  /** The piece in hand, or the hand that takes up; null also with a walk or a tunnel in it. */
  piece(): SceneryKind | 'take' | null
  /** The colour of what is in hand, by its place in the garden's inks. */
  ink(): number
  /** A press and a pull draws a row of what is in hand, or takes up what it crosses; with anything else in hand it moves the view, as with nothing (day-3: a pull set down a statue). */
  draws(): boolean
  /** A click in the tab. */
  pressed(action: string, data: DOMStringMap): void
  /** `once`: it is built for somebody, and is put down when one of it stands. */
  hold(kind: Held | null, once?: boolean): void
  /** What hides the works from this pen's guests, into the hand, its squares in gold till they are filled; where they are, none where nothing would. */
  hides(kind: SceneryKind, pen: number): readonly Point[]
  /** A tunnel to this pen of this ground, into the hand: wherever he points a click lays that one, and the hand is empty then; the places it goes by. */
  digsTo(pen: number): readonly Point[]
  /** Such a thing is in hand. */
  forOne(): boolean
  /** What is in hand belongs to this ground and does not go over into the next zone: out of a crate of its own (but for `free`, the box that is the whole island's), or come with its animal. */
  bound(free: number): boolean
  /** Before the hand works on other ground: the statue in it stays whose it is here. */
  keeps(): void
  /** One out of its crate, into the hand. */
  unbox(id: number): void
  turn(): void
  /** Lets go of what is in hand and of the piece looked at; false when there was neither. */
  putDown(): boolean
  /** From where no piece can be set down: what is in hand stays there, and its mark at the window's edge goes. */
  rests(): void
  frame(point: Point | null): GardenNow | null
  /** The plan clicked where the pointer stands. True: the click was the garden's. */
  click(point: Point | null): boolean
  /**
   * The press moved, or was let go. `pressed`: where it began, which is where a row begins: the mouse tells of the first place it comes to after that, and a quick pull lost its first hedges, one over the
   * edge of a zone all of them, without a word (2026-12-29).
   */
  drawn(point: Point | null, done: boolean, pressed?: Point | null): void
  /** A press with nothing in hand on a piece that stands: moved, it takes the piece along (`drawn`), and where it is let go the piece stands. */
  pulls(point: Point | null): boolean
  pulling(): boolean
  /** Opens the card of a piece that stands. */
  open(id: number): void
  /** A bare plate stands out on this piece, to be clicked, until its card has been opened (R362); null: on none. */
  invite(id: number | null): void
  /** The piece looked at: its small card on the page. */
  card(): void
  dispose(): void
}

/** Laid along a drag, one after another or one in so many spots; the rest are set one at a time. */
const EVERY: Readonly<Partial<Record<SceneryKind, number>>> = { flowers: 1, hedge: 1, wall: 1, trees: 1, bench: 3, lamp: 4, topiary: 2, roof: 4 }
/** Pixels in from the window's edge that the mark stands. */
const EDGE = 26
/** The most a drag lays at once. */
const MOST = 160
/** Pixels at the window's right that the money, the clock and the wishes take. */
const PANELS = 220
/** Metres off a gold spot a hedge in hand still goes on it. */
const GOLD_PULLS = 9
/** Or so many pixels: from high up nine metres are too few to come upon (the whole zoo by hand, 2026-12-23: "1 more would hide the works", and the place not to be found). */
const GOLD_PULLS_PX = 26
/** The hand's lines stand clear of gold spots no more than so many metres off. */
const GOLD_CLEAR = 60
/** Pixels a metre has on the page from which a plate can be read. */
const PLATE_PX = 1.5
/** Pixels round a plate that are pointing at it. */
const POINTED = 70
/** What a piece brings back is a sum from here on, $M: "+$0K" told nobody anything (2026-12-29). */
const LEAST_M = 0.0005
/** Half the metres the view is high, at the most, where he is led to the gold: a spot is some 34 pixels then. */
export const HEDGE_VIEW = 70
/** The same where he is led to what would feed an animal: the longest way there is seen whole. */
export const WAY_VIEW = 260

const CSS = `
.run-piece{padding:7px 9px 8px;display:flex;flex-direction:column;gap:6px;width:max-content;min-width:176px;max-width:286px}
.run-piece .row{display:flex;align-items:center;gap:6px}
.run-piece .row svg{width:28px;height:28px;flex:none}
.run-piece b{font-size:14px;flex:1}
.run-piece .says{font-size:13px;line-height:1.3;color:var(--b-dim)}
.run-piece .says{max-width:250px}
.run-piece .do button{flex:1;min-height:28px;padding:4px 7px;white-space:nowrap}
.gd-pick{display:flex;flex-wrap:wrap;gap:5px;padding:2px 1px}
.gd-pick button{padding:3px 7px;font-size:12px;min-height:26px}
.gd-pick button.ink{width:23px;height:23px;min-height:0;padding:0;border-radius:50%;border:2px solid var(--ink)}
.gd-pick button.ink.on{outline:3px solid var(--gold);outline-offset:1px}
.run-piece .gd-plate{font:600 13px var(--b-type);padding:5px 8px;border:1.5px solid var(--ink);border-radius:var(--b-round-key);background:#fffdf4;color:var(--ink);width:100%;box-sizing:border-box}
/* So wide that the words on a plate are read whole: they looked cut off, and he wrote others (day-4, 2026-12-26). */
.run-piece:has(.gd-plate){width:352px;max-width:352px}
.gd-plates{position:absolute;inset:0;pointer-events:none;overflow:hidden}
.gd-plates div{position:absolute;left:0;top:0;max-width:210px;padding:1px 8px 2px;font:600 12px/1.25 var(--b-type);text-align:center;color:#3d2c08;background:linear-gradient(#f3d98a,#d8b04e);border:1.5px solid #7a5a16;border-radius:var(--b-round-key);box-shadow:1px 2px 0 #0326334d}
.gd-plates div.bare{pointer-events:auto;cursor:pointer;border-style:dashed}
.gd-lives{display:grid}.gd-lives>div{grid-area:1/1}.gd-lives .no{visibility:hidden}
.gd-ask{font:700 12px var(--b-type);padding:3px 1px 0}
.gd-had button{text-align:left;flex:1 1 100%}.gd-had small{float:right;font-weight:500;color:var(--dim);padding-left:8px}
.gd-hint{font-size:12px;color:var(--dim);display:flex;flex-wrap:wrap;align-items:center;gap:3px 9px}
/* What is not to be said now keeps its place: with it went a line, and the names over it moved under the hand (day-6, D281: the wrong animal picked). */
.gd-hint span{white-space:nowrap}.gd-hint span.no{visibility:hidden}
.gd-hint kbd{font:700 11px var(--b-type);border:1.5px solid var(--ink);border-radius:var(--b-round-key);padding:0 5px;color:var(--ink)}
`

export function createGardenHand(overlay: HTMLElement, host: GardenHost): GardenHand {
  const style = document.createElement('style')
  style.textContent = CSS
  overlay.append(style)
  let held: Held | null = null
  /** A standing piece in hand, to go somewhere else. */
  let moving: FbPiece | null = null, movingOn = ''
  /** The same where it stands on this ground, and not on that of the zone he took it from. */
  const own = (): FbPiece | null => (movingOn === host.ground() ? moving : null)
  let turn: Turn = 'south'
  /** The player turned it himself: else it looks to the nearest walk. */
  let turned = false
  // A statue in its animal's own colours, until another look is chosen.
  const look = new Map<SceneryKind, number>([['statue', 2]]), colour = new Map<SceneryKind, number>(Object.entries(INK_COMES) as [SceneryKind, number][])
  type Whose = { readonly on: string; readonly pen: number } | null
  let whose: Whose = null
  /** The one it is of when he has chosen none, while the hand is over other ground. */
  let kept: Whose = null
  const chosenPen = (): number | null => { const w = whose ?? kept; return w === null ? null : w.on === host.ground() ? w.pen : host.asHere?.(w.on, w.pen) ?? w.pen }
  /** The moment the statue in hand shows, by `keyOf`; null: as its animal stands. */
  let which: string | null = null
  const keyOf = (h: Had): string => `${h.what}:${h.when}:${h.ride ?? ''}`
  /**
   * The statue he chose stands: the hand keeps the tile, and nobody, till he chooses whose the next is. From high up a statue is a few pixels, so the press seemed to have done nothing, and the next one
   * bought another of the same for $1.5M (day-7, D361).
   */
  let stands = false
  /** It is built for somebody, who wants one of it (13 "People"). */
  let forOne = false
  /** A press that draws: the spots it has crossed. */
  let line: { i: number; j: number }[] | null = null
  /** The same of a walk or a tunnel, by its squares; and the squares a taking-up hand has crossed. */
  let run: { i: number; j: number }[] | null = null
  let cut: number[] = []
  /** What the last click laid. */
  let last: { readonly on: string; readonly ids: readonly number[] } | null = null
  let looked: number | null = null
  /** The kinds he has seen in the tab, so that one that came since stands there as new; those of a zoo gone on with are none of them new. */
  let known: Set<SceneryKind> | null = null

  /** Which of those that wait in crates is in hand (FbPark.crated), by its id; null: a new one. Out of the tab the first of its kind. */
  let box: number | null = null
  const boxes = (park: FbPark, k: Held | null): readonly FbPiece[] => (park.crated ?? []).filter((p) => p.kind === k)
  /** How many of a kind are left of those that came with him out of the zoo's garden. */
  const cameAlong = (park: FbPark, k: SceneryKind): number => (park.brought ?? []).reduce((n, b) => n + (b.kind === k ? b.n : 0), 0)
  const boxed = (park: FbPark): FbPiece | undefined => (moving || box === null ? undefined : boxes(park, held).find((p) => p.id === box))
  /** R420: what came of the zoo's garden is set out by its look and colour, and the hand has it as it stood there; null: a new one is in hand. */
  let sort: Pick<Brought, 'look' | 'ink'> | null = null
  /** The sorts of a kind that still lie there, the most first, and how many of each. */
  const sorts = (park: FbPark, k: Held | null): readonly (Pick<Brought, 'kind' | 'look' | 'ink'> & { readonly n: number })[] => {
    const all = new Map<string, Pick<Brought, 'kind' | 'look' | 'ink'> & { n: number }>()
    for (const b of park.brought ?? []) if (b.kind === k && b.n > 0) { const key = `${b.look}:${b.ink}`, was = all.get(key); if (was) was.n += b.n; else all.set(key, { kind: b.kind, look: b.look, ink: b.ink, n: b.n }) }
    return [...all.values()].sort((a, b) => b.n - a.n)
  }
  const sortNow = (park: FbPark): ReturnType<typeof sorts>[number] | undefined => (moving || !sort ? undefined : sorts(park, held).find((s) => s.look === sort!.look && s.ink === sort!.ink))
  /** Takes the next of them in hand, turned as it stood; of what grows it is as the ground wants it. */
  const takeSort = (park: FbPark, s: Pick<Brought, 'kind' | 'look' | 'ink'> | undefined): void => {
    sort = s ? { look: s.look, ink: s.ink } : null
    if (s && !grows(s.kind)) { turn = likeIt(park.brought, s)?.turn ?? turn; turned = true }
  }
  const lookOf = (k: SceneryKind): number => Math.min(look.get(k) ?? 0, SCENERY[k].looks - 1)
  const inkOf = (k: SceneryKind): number => Math.min(colour.get(k) ?? 0, SCENERY[k].inks - 1)
  /** Whose statue it is: the one chosen, else the animal the player has cared for most. */
  const away = (): StatueOf | undefined => { const pen = chosenPen(); return pen !== null && pen < 0 ? host.others?.().find((o) => o.pen === pen) : undefined }
  const shown = (park: FbPark): number | null => (away() || park.pens.some((p) => p.id === chosenPen()) ? chosenPen() : park.pens.find((p) => p.casts?.length)?.id ?? attentionOrder(park)[0]?.pen ?? null)
  /** The look of the statue that came over with that animal and waits to be stood up, on the island (R329). */
  const came = (park: FbPark): ReturnType<typeof castIs> | undefined => { const p = park.pens.find((q) => q.id === shown(park)); return p?.casts?.length ? castIs(p, p.casts[0]!) : undefined }

  /** What has happened to whoever the statue in hand shows, and which of it was chosen; one that is moved keeps its own. */
  const lived = (park: FbPark): readonly Had[] => { const id = shown(park); return id === null || moving || boxed(park) || came(park) !== undefined ? [] : host.moments(id) }
  const chosen = (park: FbPark): Had | null => (moving ?? boxed(park) ? ((m) => (m ? { on: moving ? movingOn : host.ground(), ...m } : null))((moving ?? boxed(park))!.of?.moment) : lived(park).find((h) => keyOf(h) === which) ?? null)
  /** The square of this ground where it happened. */
  const happened = (park: FbPark): number | null => { const h = held === 'statue' ? chosen(park) : null; return h && h.on === host.ground() && h.at !== undefined && h.at >= 0 ? h.at : null }

  const ready = (park: FbPark): SceneryKind[] => SCENERY_KINDS.filter((k) => ((k !== 'roof' || !TUNNELS.offered) && (park.pens.length > 0 || (host.others?.().length ?? 0) > 0) && hasCome(park, k)) || ((GIVEN.has(k) || k === 'roof') && boxes(park, k).length > 0))

  // ---------------------------------------------------------------- where it would stand

  /** One piece with the pointer at its middle; near ground that takes it, on that ground. */
  const single = (park: FbPark, kind: SceneryKind, at: Point): Pick<Put, 'spot' | 'turn'> | null => {
    const { place } = SCENERY[kind]
    const cell = cellOfSpot(spotUnder(at.x, at.z))
    if (cell < 0) return null
    if (place === 'works') return { spot: cornerSpot(cell), turn: 'south' }
    if (place === 'walk') {
      // Over the nearest stretch of walk that runs straight.
      let best: { spot: number; turn: Turn; far: number } | null = null
      const mine = own(), but = new Set(mine ? [mine.id] : [])
      for (const c of aroundCell(cell)) {
        const runs = walkRuns(park, c)
        if (!runs) continue
        const facing: Turn = runs === 'east' ? (turned && turn === 'west' ? 'west' : 'east') : turned && turn === 'north' ? 'north' : 'south'
        for (let k = 0; k < 4; k++) {
          const p = { kind, spot: cornerSpot(c) + (runs === 'east' ? k + SW : 1 + k * SW), turn: facing }, m = middleOf(p), far = Math.hypot(m.x - at.x, m.z - at.z)
          if ((!best || far < best.far) && !refusedAt(park, p, but)) best = { spot: p.spot, turn: facing, far }
        }
      }
      return best ?? { spot: cornerSpot(cell) + 1 + SW, turn: 'south' }
    }
    const facing = turned || SCENERY[kind].run ? turn : (isFolkThing(kind) || kind === 'swing' ? freeFront(park, kind, at) : place === 'pen' ? penAround(park, spotUnder(at.x, at.z))?.turn : towardWalk(park, at)) ?? turn
    const [w, d] = spanOf(kind, facing)
    const sx = Math.min(SW - w, Math.max(0, Math.round(at.x / SPOT.metres - w / 2))), sy = Math.min(SH - d, Math.max(0, Math.round(at.z / SPOT.metres - d / 2)))
    const mine = own(), but = new Set(mine ? [mine.id] : [])
    let best: { spot: number; far: number } | null = null
    // What fills more than a spot finds no room beside a walk that pens line: it looks further (a fresh player found no place for a stall).
    const reach = Math.max(w, d) + (place === 'open' && w * d > 1 ? 2 : 0)
    for (let y = sy - reach; y <= sy + reach; y++) for (let x = sx - reach; x <= sx + reach; x++) {
      const spot = spotAt(x, y)
      if (spot < 0 || refusedAt(park, { kind, spot, turn: facing }, but)) continue
      const far = Math.hypot((x + w / 2) * SPOT.metres - at.x, (y + d / 2) * SPOT.metres - at.z)
      if (!best || far < best.far) best = { spot, far }
    }
    // Where it fits nowhere near, where the pointer is: the refusal says why.
    return { spot: best && best.far < 1.5 + 6 * reach ? best.spot : spotAt(sx, sy), turn: facing }
  }
  /** A cell and those round it. */
  const aroundCell = (cell: number): number[] => {
    const out: number[] = []
    for (let y = yOf(cell) - 1; y <= yOf(cell) + 1; y++) for (let x = xOf(cell) - 1; x <= xOf(cell) + 1; x++) if (cellOf(x, y) >= 0) out.push(cellOf(x, y))
    return out
  }
  /** The spots of a drag for this kind, each turned as the row runs. */
  const drawnRow = (kind: SceneryKind, cells: readonly { i: number; j: number }[]): InRow[] => {
    if (kind === 'flowers') {
      const a = cells[0]!, b = cells[cells.length - 1]!, out: InRow[] = []
      for (let j = Math.min(a.j, b.j); j <= Math.max(a.j, b.j); j++) for (let i = Math.min(a.i, b.i); i <= Math.max(a.i, b.i); i++) out.push({ spot: spotAt(i, j), turn: 'south', down: false })
      return out.slice(0, MOST)
    }
    const every = EVERY[kind] ?? 1
    return cells.flatMap((c, n) => {
      if (n % every) return []
      const by = cells[n + 1] ?? cells[n - 1], along = by !== undefined && by.i === c.i
      if (SCENERY[kind].place === 'works') return [{ spot: cornerSpot(cellOfSpot(spotAt(c.i, c.j))), turn: 'south' as Turn, down: along }]
      return [{ spot: spotAt(c.i, c.j), turn: SCENERY[kind].run ? (along ? 'east' : 'south') as Turn : turned ? turn : towardWalk(host.park(), middleOfSpot(spotAt(c.i, c.j))) ?? turn, down: along }]
    }).slice(0, MOST)
  }

  const withoutPen = (of: StatueOf): Omit<StatueOf, 'pen'> => { const { pen: _, ...who } = of; return who }
  /** Whose a statue is, as the click says it: a pen's here, or one of his that lives elsewhere. */
  const model = (park: FbPark, of: number | null): Pick<Put, 'of' | 'model'> => {
    if (of === null) return {}
    const far = away() ?? (moving?.of && !(own() && park.pens.some((p) => p.id === moving!.of!.pen)) ? moving.of : undefined)
    if (!far) return { of }
    return { model: withoutPen(far) }
  }
  /** The pens whose guests see the works, while something that hides them is in hand. */
  const mindedIn = (park: FbPark, kind: SceneryKind): number[] =>
    (kind === 'hedge' || kind === 'wall' || kind === 'trees') && park.round >= STAR_ROUND.unspoilt ? reading(park).pens.filter((p) => p.kept && p.spoiledBy.length).map((p) => p.pen.id) : []

  /** The squares of works that riders of the open lines see. */
  const seenFromAbove = (park: FbPark): number[] => [...new Set((park.lines ?? []).filter((l) => l.open).flatMap((l) => readLines(park).get(l.id)!.marks.flatMap((m) => (m.mark === 'works' ? m.cells : []))))]

  /** The walk within three squares of a point, two points to a square. */
  const walkBy = (park: FbPark, at: Point): Point[] => {
    const x0 = Math.floor(at.x / (SPOT.metres * SPOT.aCell)), y0 = Math.floor(at.z / (SPOT.metres * SPOT.aCell)), out: Point[] = []
    for (let y = y0 - 3; y <= y0 + 3; y++) for (let x = x0 - 3; x <= x0 + 3; x++) { const c = cellOf(x, y); if (c >= 0 && isPath(park.kind[c]!)) { const m = middleOfCell(c); out.push(m, { x: m.x + 8, z: m.z + 8 }, { x: m.x - 8, z: m.z - 8 }) } }
    return out
  }
  const middleOfCell = (c: number): Point => ({ x: (xOf(c) + 0.5) * SPOT.metres * SPOT.aCell, z: (yOf(c) + 0.5) * SPOT.metres * SPOT.aCell })
  const farFrom = (point: Point, spot: number): number => Math.hypot(middleOfSpot(spot).x - point.x, middleOfSpot(spot).z - point.z)
  const pixelsFrom = (point: Point, spot: number): number => {
    const m = middleOfSpot(spot), a = host.screenOf(point.x, point.z), b = host.screenOf(m.x, m.z)
    return a && b ? Math.hypot(a.x - b.x, a.y - b.y) : Infinity
  }

  // Gold spots none of which is on the window clear of the panels: a mark at its edge towards the nearest, and a click goes there (day-1 looked for them a minute in another place).
  let pointed: Point = { x: 0, z: 0 }, goldAt: (Point & { readonly on: string }) | null = null
  /** Just taken in hand out of the list: the map gives way where the gold lies under it (day-5, D177: "half hidden under the tool panel, 1 min of hunting"). Later it stays where he has it. */
  let gives = false
  const edge = createEdgeButton(overlay, () => { if (goldAt) host.look(goldAt.x, goldAt.z, goldAt.on) })
  /** The mark stands over the place itself where that is on the window, clear of the ground under it. */
  const over = (p: { readonly x: number; readonly y: number }): { x: number; y: number } => ({ x: p.x, y: p.y - 44 * words() })
  /** The rows shown in gold, ground by ground, and the pen he has asked to hide them from. */
  const goldRows = new Map<string, GoldRows>()
  let askedFor: { readonly on: string; readonly pen: number } | null = null
  const goldNow = (park: FbPark, point: Point): GoldRow | null => {
    const on = host.ground()
    let rows = goldRows.get(on)
    if (!rows) goldRows.set(on, (rows = createGoldRows()))
    return rows.at(park, point, askedFor?.on === on ? askedFor.pen : null)
  }
  const ring = createSetRing(overlay, host.screenOf)
  const pointToGold = (): void => {
    const row = held !== null && fillsGold(held) ? goldNow(host.park(), pointed) : null, spot = happened(host.park()), mid = spot !== null ? [middleOfCell(spot)] : row?.put.map((s) => middleOfSpot(s.spot)) ?? []
    const covered = (p: { readonly x: number; readonly y: number }): boolean => host.covered(p.x, p.y), at = mid.map((m) => host.pageOf(m.x, m.z)), under = at.find((p) => p.x > 0 && p.y > 0 && p.x < innerWidth && p.y < innerHeight && covered(p))
    if (gives && under) host.aside(mid.flatMap((m) => [-1, 1].flatMap((x) => [-1, 1].map((z) => ({ x: m.x + x * SPOT.metres * 0.6, z: m.z + z * SPOT.metres * 0.6 })))))
    gives = false
    const off = offWindow({ width: innerWidth, height: innerHeight }, at, EDGE, covered) ?? under ?? null
    const to = off ?? (spot === null ? null : over(host.pageOf(mid[0]!.x, mid[0]!.z)))
    goldAt = to && { x: mid.reduce((n, m) => n + m.x, 0) / mid.length, z: mid.reduce((n, m) => n + m.z, 0) / mid.length, on: host.ground() }
    edge.show(to && { at: to, colour: '#ffb928', icon: GOLD_EDGE, over: off === null, ...(off === null ? {} : { says: BEST_PLACE() }) }, EDGE, covered)
  }

  const goldMarks = (left: readonly Put[]): CellMark[] => [
    ...left.map((s): CellMark => ({ cell: cellOfSpot(s.spot) as never, spot: s.spot, colour: '#ffb928', opacity: 0.9, through: true })),
    // And the squares they lie in, faintly, to be found from high up.
    ...[...new Set(left.map((s) => cellOfSpot(s.spot)))].map((cell): CellMark => ({ cell: cell as never, colour: '#ffb928', opacity: 0.3 })),
  ]

  const lit = new WeakMap<GardenGround, CellMark[]>()
  /** The ground that takes it, light as under a house in the hand; `lights`: gold, where a lamp lights one of these. */
  const lightOn = (park: FbPark, kind: SceneryKind, lights: readonly number[] | null = null): readonly CellMark[] => {
    const ground = gardenGround(park, kind, lights), ink = lights ? { colour: '#ffb928', opacity: 0.45 } : { colour: '#fff8e0', opacity: 0.3 }
    let marks = lit.get(ground)
    if (!marks) lit.set(ground, (marks = [...ground.cells.map((cell): CellMark => ({ cell: cell as never, ...ink })), ...ground.spots.map((spot): CellMark => ({ cell: cellOfSpot(spot) as never, spot, ...ink }))]))
    return marks
  }

  let plan: { key: string; of: FbPark; kind: SceneryKind; action: Decor; out: Outcome; now: GardenNow } | null = null
  /** What a click here would do, worked out again only when the ground, the hand or the pointer's spot changes. */
  const planned = (point: Point): NonNullable<typeof plan> | null => {
    if (held === null || held === 'take' || isLays(held) || stands) return null
    const park = host.park(), kind = held
    // Over what was laid a moment ago nothing is in hand: it would only say that something stands there.
    const on = line ? undefined : laidOn(park.decor, SCENERY[kind].place === 'works').get(spotUnder(point.x, point.z))
    if (on && last?.on === host.ground() && last.ids.includes(on.id)) return null
    // What was given to him is moved as it is, through its crate.
    const out_ = boxed(park) ?? (moving && GIVEN.has(moving.kind) ? moving : undefined), rowed = line !== null && line.length > 1 && EVERY[kind] !== undefined && !out_
    // Where the gold is, the piece goes on it: a spot is a few pixels from high up, and the hand had slid past them (zoo-2, 25 tries).
    const gold = !moving && !out_ && fillsGold(kind) ? goldNow(park, point) : null
    const onGold = !rowed && gold && gold.put[0]?.kind === kind ? gold.put.map((s) => ({ s, d: farFrom(point, s.spot) })).sort((a, b) => a.d - b.d)[0] : undefined
    const one = rowed ? null : onGold && (onGold.d < GOLD_PULLS || pixelsFrom(point, onGold.s.spot) < GOLD_PULLS_PX) ? { spot: onGold.s.spot, turn: turned ? turn : onGold.s.turn } : single(park, kind, point)
    const want: InRow[] = rowed ? drawnRow(kind, line!) : one ? [{ ...one, down: false }] : []
    if (!want.length) return null
    const of = kind === 'statue' ? out_?.of?.pen ?? shown(park) : null
    const moment = kind === 'statue' ? chosen(park) : null
    // One of what came along stands as it stood. A row goes on past the last of them, for money, and the sum stands at the pointer: it had ended there without a word (two tests, 2026-12-30).
    const ours = out_ ? undefined : sortNow(park), looks = ours?.look ?? lookOf(kind), inks = ours?.ink ?? inkOf(kind)
    const key = `${kind}:${looks}:${inks}:${ours?.n}:${of}:${moment && keyOf(moment)}:${moving?.id}:${out_?.id}:${want.map((w) => `${w.spot}${w.turn[0]}`).join()}`
    if (plan?.of === park && plan.key === key) return plan
    const put: Put[] = [], mine = new Set<number>(), stood = own()
    for (const at of want) {
      const w = rowed ? besideTheWay(park, kind, at.spot, at.turn, at.down, turned || SCENERY[kind].run === true) : { spot: at.spot, turn: at.turn }
      const p: Put = out_ ? { kind, ...w, look: out_.look, ink: out_.ink, crate: out_.id } : { kind, ...w, ...(moving?.plate ? { plate: moving.plate } : {}), look: (kind === 'statue' && !moving ? came(park)?.look : undefined) ?? looks, ink: inks, ...model(park, of), ...(moment ? { moment: { had: moment, on: host.ground() } } : {}) }
      const spots = spotsOf(p)
      // A row steps over what is in its way; one alone is refused with its reason.
      if (rowed && (!spots || spots.some((s) => mine.has(s)) || refusedAt(park, p))) continue
      spots?.forEach((s) => mine.add(s))
      put.push(p)
    }
    const action: Decor = { type: 'decor', put, take: stood ? [stood.id] : [] }
    // Out of the zone next door: what it brings back there goes toward its price here.
    const backM = moving && !stood ? host.over?.worthM(movingOn, moving.id) ?? 0 : 0, done = act(backM ? { ...park, cashM: park.cashM + backM } : park, action), out: Outcome = done.ok && backM ? { ...done, priceM: done.priceM - backM } : done
    const after = out.ok ? out.park : park
    const over = SCENERY[kind].place === 'works'
    const at = new Map(put.flatMap((p) => (spotsOf(p) ?? []).map((s) => [s, p.kind] as const)))
    const laid = kindOn(park.decor, over)
    const cut = moment && !out_ ? cutOn(moment, host.ground()) : kind === 'statue' && !moving ? came(park)?.moment : undefined, shows = cut ? { moment: cut } : {}
    const statue = out_ ? out_.of ?? null : of === null ? null : away() ?? (moving?.of && !(stood && park.pens.some((p) => p.id === moving!.of!.pen)) ? moving.of : { pen: of, ...park.pens.find((p) => p.id === of)! })
    const ghost = put.map((p) => gardenPiece('ghost', out_?.names ? { ...p, names: out_.names } : p, (s) => at.get(s) ?? laid(s), statue ? statueOf(park, { ...p, id: -1, day: 0, of: { pen: statue.pen, species: statue.species, name: statue.name, ...(statue.coat ? { coat: statue.coat } : {}), ...(statue.genes ? { genes: statue.genes } : {}), ...(out_ ? (out_.of?.moment ? { moment: out_.of.moment } : {}) : shows) } }) : null, park.kind[cellOfSpot(p.spot)] === KIND.building, out.ok ? 'ghostOk' : 'ghostBad', wornBy(p, cornersOf(park))))
    const marks: CellMark[] = []
    for (const s of at.keys()) if (!over) marks.push({ cell: cellOfSpot(s) as never, spot: s, colour: out.ok ? '#7bd389' : '#ed4034', opacity: 0.45 })
    if (over) for (const p of put) marks.push({ cell: cellOfSpot(p.spot) as never, colour: out.ok ? '#7bd389' : '#ed4034', opacity: 0.4 })
    // What stands in a pen is worth most by its rail: that ground, while there is none of the kind there (day-6, D283: "right at the rail", seven tries for a rack).
    const home = SCENERY[kind].place === 'pen' && !forLooks(park, kind) ? penAround(park, spotUnder(point.x, point.z)) : undefined
    if (home && penEnds(home).front >= 0 && !closeKinds(park, home).includes(kind)) {
      const x0 = xOf(home.corner) * SPOT.aCell, y0 = yOf(home.corner) * SPOT.aCell, side = sideOf(home) * SPOT.aCell
      for (let y = y0; y < y0 + side; y++) for (let x = x0; x < x0 + side; x++) {
        const s = spotAt(x, y)
        if (!at.has(s) && nearRail(home, middleOf({ kind, spot: s, turn: home.turn })) && !unfit(park, { kind: 'rack', spot: s, turn: 'south' })) marks.push({ cell: cellOfSpot(s) as never, spot: s, colour: '#ffb928', opacity: 0.6, through: true })
      }
    }
    // R349: where it happened, while a statue of it is in hand.
    const spot = happened(park)
    if (spot !== null) for (let k = 0; k < SPOT.aCell ** 2; k++) { const i = k % SPOT.aCell, j = Math.floor(k / SPOT.aCell), s = cornerSpot(spot) + i + j * SW; if (!at.has(s)) marks.push({ cell: spot as never, spot: s, colour: '#ffb928', opacity: i % 3 && j % 3 ? 0.35 : 0.95, through: true }) }
    // While something that hides is in hand, every line from a platform to the works stands, and goes as it is cut.
    const minds = mindedIn(after, kind)
    // Where a hedge would do it, in gold: for the platform nearest the pointer that one would help.
    const left = rowed ? [] : (gold?.put ?? []).filter((s) => !at.has(s.spot))
    marks.push(...goldMarks(left))
    // With a lamp in hand, the ground from which it would light what is still dark of the walk by the pointer: the dark squares themselves were gold, and no lamp stands on a path.
    const dark = kind === 'lamp' ? darkWalk(after, point)?.dark ?? [] : []
    // With a roof in hand, the works people look down on from a gondola: where one would help is seen before it is laid.
    if (over) for (const cell of seenFromAbove(after)) marks.push({ cell: cell as never, colour: '#ffb928', opacity: 0.75 })
    const spots = [...at.keys(), ...left.map((s) => s.spot).filter((s) => farFrom(point, s) < GOLD_CLEAR)]
    const foot = spots.length ? { x0: Math.min(...spots.map(sxOf)) * 6, x1: (Math.max(...spots.map(sxOf)) + 1) * 6, z0: Math.min(...spots.map(syOf)) * 6, z1: (Math.max(...spots.map(syOf)) + 1) * 6 } : null
    const works = [...marks.map((m) => (m.spot === undefined ? middleOfCell(m.cell as number) : middleOfSpot(m.spot))), ...walkBy(park, point)]
    plan = { key, of: park, kind, action, out, now: { ghost, marks: [...lightOn(park, kind), ...(dark.length ? lightOn(park, kind, dark) : []), ...marks], after, crossed: minds, lines: put.length ? plantSays(park, kind, action, out, gold) : [], foot, works } }
    return plan
  }

  /** What he lays himself, or takes up of it, as it is drawn: his squares in the walk's colour or the tunnel's, those that cannot be in red. */
  const laysNow = (p: LayPlan | null, colour: string): GardenNow => {
    const park = host.park(), after = p?.out.ok ? p.out.park : park, lifts = held === 'take' && p?.action.type === 'dig', works = (p?.cells ?? []).map(middleOfCell), xs = works.map((m) => m.x), zs = works.map((m) => m.z), half = (SPOT.metres * SPOT.aCell) / 2
    return {
      // The bridge it would have stands there while it is in the hand.
      ghost: held === 'path' && p?.out.ok ? bridgesIn(after, p.cells) : [], marks: held === 'tunnel' && p?.out.ok ? [] : (p?.cells ?? []).map((cell): CellMark => ({ cell: cell as never, colour: p!.out.ok ? colour : '#ed4034', opacity: p!.out.ok ? 0.85 : 0.55, ...(held === 'tunnel' || lifts ? { through: true as const } : {}) })),
      ...(lifts ? { digs: park } : held === 'tunnel' ? { digs: after } : {}),
      after, crossed: [], lines: p?.lines ?? [], foot: works.length ? { x0: Math.min(...xs) - half, x1: Math.max(...xs) + half, z0: Math.min(...zs) - half, z1: Math.max(...zs) + half } : null, works,
    }
  }
  const INK = { path: '#f7dfac', tunnel: '#19d3f5' } as const
  const squareAt = (p: Point): { i: number; j: number } => ({ i: Math.floor(p.x / (SPOT.metres * SPOT.aCell)), j: Math.floor(p.z / (SPOT.metres * SPOT.aCell)) })
  let laid: { key: string; of: FbPark; plan: LayPlan | null } | null = null
  /** The hungry one the tunnel in the hand is for. */
  let dugFor: { readonly on: string; readonly pen: number } | null = null
  /** What the pull so far would lay, or a click where he points; worked out again only as the ground or the squares change. */
  const laying = (what: Lays, point: Point): LayPlan | null => {
    const park = host.park(), cells = dugFor ? [] : (run ?? [squareAt(point)]).map((c) => cellOf(c.i, c.j)), key = `${what}:${dugFor ? `${host.ground()}/${dugFor.pen}` : cells.join()}`
    if (laid?.of !== park || laid.key !== key) laid = { key, of: park, plan: !dugFor ? layPlan(park, what, cells) : dugFor.on === host.ground() ? tunnelFor(park, dugFor.pen) : null }
    return laid.plan
  }
  const layNow = (p: LayPlan | null): boolean => { const done = p?.out.ok === true && host.act(p.action); host.play(done ? 'ui.place' : 'ui.refuse'); return done }

  /** The pieces a taking-up hand would lift: the one under the pointer, and all a drag has crossed. */
  let lifting = new Set<number>()
  /** Where he has just taken something up, till the pointer has gone on from there: "Nothing to remove here." stood over the place at once, and read as if it had failed (2026-12-29). */
  let cleared: Point | null = null
  const takes = (point: Point): GardenNow => {
    const park = host.park(), under = pieceUnder(park, point.x, point.z)
    if (cleared && Math.hypot(point.x - cleared.x, point.z - cleared.z) > SPOT.metres) cleared = null
    const ids = [...new Set([...lifting, ...(under ? [under.id] : [])])]
    const pieces = park.decor?.filter((p) => ids.includes(p.id)) ?? []
    // Where no piece lies the walk is taken up that he laid there, or the tunnel under it.
    if (!pieces.length) { const c = squareAt(point), p = liftPlan(park, cut.length ? cut : [cellOf(c.i, c.j)]); if (p) return laysNow(p, '#ed4034') }
    const marks = pieces.flatMap((p) => (spotsOf(p) ?? []).map((s): CellMark => ({ cell: cellOfSpot(s) as never, spot: s, colour: '#ed4034', opacity: 0.55 })))
    const dear = pieces.filter(isDear), waits = pieces.some((p) => !isDear(p) && p.from !== undefined), sold = pieces.filter((p) => !isDear(p) && p.from === undefined), back = sold.reduce((n, p) => n + worthM(park, p), 0)
    const m = middleOf(pieces[0] ?? { kind: 'flowers', spot: Math.max(0, spotUnder(point.x, point.z)), turn: 'south' })
    return { ghost: [], marks, after: park, crossed: [], lines: pieces.length ? [...(sold.length ? [back >= LEAST_M ? { icon: 'money' as const, text: `+${small(back)}`, bad: false } : { icon: null, text: TAKE_UP, bad: false }] : []), ...(waits ? [{ icon: null, text: BROUGHT.back, bad: false }] : []), ...(dear.length ? [{ icon: null, text: CRATED.will(cratedNames(park, dear), dear.length), bad: false }] : [])] : cleared ? [] : [{ icon: null, text: NOT_HERE.taken, bad: false }], foot: { x0: m.x - 3, x1: m.x + 3, z0: m.z - 3, z1: m.z + 3 }, works: marks.map((k) => middleOfSpot(k.spot!)) }
  }
  const takeUp = (ids: readonly number[]): void => {
    if (!ids.length) return
    if (host.act({ type: 'decor', put: [], take: ids, crate: 'dear' })) { host.play('ui.pick'); cleared = pointed }
    last = null
  }

  const place = (point: Point): void => {
    const p = planned(point)
    if (!p || !p.action.put.length) return void host.play('ui.refuse')
    const from = host.park().nextPiece ?? 1, out = p.action.put[0]!.crate
    if (!(moving && !own() ? host.over?.act(movingOn, moving.id, p.action.put[0]!) : host.act(p.action))) return
    host.play('ui.place')
    ring.show(p.action.put.map(middleOf))
    last = { on: host.ground(), ids: out === undefined ? p.action.put.map((_, i) => from + i) : [out || from] }
    // One rule for all of them: what is in hand stays there until Escape or another choice. A rack had left it where a lamp stayed, and the clicks after it
    // opened animals' cards and moved the view (day-3, 2026-12-25); and a hedge went with the last that was free, and stayed when it was paid for (2026-12-29). Its price stands beside the pointer.
    // Only a piece that stood already, taken up to go elsewhere, is put down there, and what nobody can buy when there is no more of it.
    forOne = false
    if (out !== undefined) {
      moving = null
      box = boxes(host.park(), held)[0]?.id ?? null
      if (box === null) { takeSort(host.park(), sorts(host.park(), held)[0]); if (!sort && GIVEN.has(p.kind)) held = null }
    } else if (sort && !moving) { const now = host.park(); takeSort(now, sortNow(now) ?? sorts(now, held)[0]) }
    else if (moving) { moving = null; held = null }
    else stands = p.kind === 'statue'
  }

  /** A piece that stands, taken up to stand elsewhere: it leaves its place when it has another. */
  const carry = (p: FbPiece): void => {
    looked = null
    stands = false
    moving = p
    movingOn = host.ground()
    held = p.kind
    turn = p.turn
    turned = true
    look.set(p.kind, p.look)
    colour.set(p.kind, p.ink)
    if (p.of) whose = { on: host.ground(), pen: p.of.pen }
    host.play('ui.pick')
  }
  /** One that is pulled with the button down (2026-12-29: whoever pulled at a rack moved the map). */
  let pulled: number | null = null

  // ---------------------------------------------------------------- the piece looked at

  const panel = createPanel(overlay, 'run-piece', (action, data) => {
    const p = host.park().decor?.find((x) => x.id === looked)
    if (!p) return
    if (action === 'take') { looked = null; takeUp([p.id]) }
    else if (action === 'x') looked = null
    else if (action === 'move') carry(p)
    else {
      const next = action === 'turn' ? { turn: TURNS[(TURNS.indexOf(p.turn) + (SCENERY[p.kind].place === 'walk' ? 2 : 1)) % 4]! } : action === 'look' ? { look: Number(data.i) } : { ink: Number(data.i) }
      const from = host.park().nextPiece ?? 1
      if (host.act({ type: 'decor', take: [p.id], put: [{ kind: p.kind, spot: p.spot, turn: p.turn, look: p.look, ink: p.ink, ...(p.plate ? { plate: p.plate } : {}), ...(p.of ? (p.of.pen < 0 ? { model: withoutPen(p.of) } : { of: p.of.pen }) : {}), ...(p.of?.moment ? { moment: { had: { on: host.ground(), ...p.of.moment }, on: host.ground() } } : {}), ...next }] })) { host.play(action === 'turn' ? 'ui.turn' : 'ui.click'); looked = from }
    }
  })
  panel.el.hidden = true
  // His own words on a plate (R362): kept as he leaves the line, or by Enter.
  panel.el.addEventListener('change', (e) => {
    const at = e.target
    if (!(at instanceof HTMLInputElement) || looked === null) return
    // More than go on it stay in the field till they do (D313).
    draft = lettersOf(at.value) > PLATE_MAX ? { id: looked, text: at.value } : null
    if (!draft && host.act({ type: 'plate', id: looked, text: at.value })) host.play('ui.place', 0.7)
  })
  let draft: { readonly id: number; readonly text: string } | null = null
  panel.el.addEventListener('keydown', (e) => { if (e.target instanceof HTMLInputElement) { e.stopPropagation(); if (e.key === 'Enter' || e.key === 'Escape') e.target.blur() } })
  /** The plates near enough to be read, each on the foot of what it is on. */
  const plates = document.createElement('div'), brass = new Map<number, HTMLElement>()
  let invited: number | null = null
  plates.className = 'gd-plates'
  overlay.prepend(plates)
  plates.addEventListener('click', () => { if (invited !== null) { tool.open(invited); host.play('ui.card', 0.7) } })
  const drawPlates = (): void => {
    const seen = new Set<number>(), pointer = host.pointer?.()
    for (const p of host.park().decor ?? []) {
      const asks = !p.plate && p.id === invited
      if (!p.plate && !asks) continue
      const m = middleOf(p), at = host.screenOf(m.x, m.z, 0.6), beside = host.screenOf(m.x + 10, m.z, 0.6)
      if (!at || !beside || at.x < 0 || at.y < 0 || at.x > innerWidth || at.y > innerHeight || (!asks && Math.hypot(beside.x - at.x, beside.y - at.y) < PLATE_PX * 10) || (host.covered(at.x, at.y))) continue
      seen.add(p.id)
      let el = brass.get(p.id)
      if (!el) { el = document.createElement('div'); plates.append(el); brass.set(p.id, el) }
      const text = p.plate ?? PLATE.bare
      if (el.textContent !== text) el.textContent = text
      // On the page with a bar one is read from afar only where the pointer is (src/game/bar/style.ts).
      el.className = asks ? 'bare' : pointer && Math.hypot(pointer.x - at.x, pointer.y - at.y) < POINTED ? 'at' : ''
      el.style.transform = `translate(${Math.round(at.x)}px,${Math.round(at.y + 6)}px) translate(-50%,0)`
    }
    for (const [id, el] of brass) if (!seen.has(id)) { el.remove(); brass.delete(id) }
  }

  const picks = (kind: SceneryKind, l: number, c: number): string => {
    const names = LOOK_NAME[kind] ?? [], { looks, inks } = SCENERY[kind]
    const chips = looks > 1 ? `<div class="gd-pick">${names.slice(0, looks).map((n, i) => `<button class="${i === l ? 'on' : ''}" data-action="look" data-i="${i}">${esc(n)}</button>`).join('')}</div>` : ''
    const dots = inks > 1 ? `<div class="gd-pick">${GARDEN_INKS.map((h, i) => `<button class="ink${i === c ? ' on' : ''}" data-action="ink" data-i="${i}" style="background:${h}" aria-label="${INK_NAME[i]}" title="${INK_NAME[i]}"></button>`).join('')}</div>` : ''
    return chips + dots
  }

  /** The moments of every animal, one over another, and only those of the one chosen to be seen: what stands under and over them keeps its place whoever is clicked (day-3, D77: the rows jumped by a line, and clicks missed). */
  const livesOf = (park: FbPark): string => {
    const id = shown(park), now = chosen(park), mine = lived(park), all = [...park.pens.map((p) => ({ id: p.id, name: p.name })), ...(host.others?.() ?? []).map((o) => ({ id: o.pen, name: o.name }))]
    const block = (name: string, had: readonly Had[], on: boolean): string => {
      const tile = (key: string, text: string, when: string): string => `<button class="${on && (now ? keyOf(now) : '') === key ? 'on' : ''}" ${on ? `data-action="which" data-key="${esc(key)}"` : 'disabled'}>${esc(text)}${when ? `<small>${esc(when)}</small>` : ''}</button>`
      return `<div class="${on ? '' : 'no'}"><div class="gd-ask">${esc(MASON.asks)}</div><div class="gd-pick gd-had">${tile('', MASON.asIs, '')}${had.map((h) => tile(keyOf(h), momentSays(h), h.when)).join('')}</div></div>`
    }
    const rows = all.flatMap((a) => { const on = a.id === id, had = on ? mine : host.moments(a.id); return had.length ? [block(a.name, had, on)] : [] })
    return rows.length ? `<div class="gd-lives">${rows.join('')}</div>` : ''
  }

  const tool: GardenHand = {
    shelf(wanted) {
      const park = host.park(), kinds = ready(park)
      const seen = (known ??= new Set([...(park.shed ?? SCENERY_KINDS), ...SHED.first]))
      const tile = (id: Held, name: string, price: string, shut?: number): Shelf['tiles'][number] => ({ id, name, icon: GARDEN_ICON[id], price, on: held === id, ...(id === 'rack' ? { tip: FEEDER_HINT } : {}), ...(wanted === id && held !== id ? { wanted: true } : {}), ...(id !== 'take' && !isLays(id) && !GIVEN.has(id) && !seen.has(id) ? { fresh: NEW } : {}), ...(shut === undefined ? {} : { shut }) })
      const of = (k: SceneryKind): Shelf['tiles'][number] => (boxes(park, k).length ? tile(k, TILE_NAME(k), CRATED.tile(boxes(park, k).length)) : k === 'statue' && came(park) !== undefined ? tile(k, TILE_NAME(k), CAME_ALONG) : cameAlong(park, k) > 0 ? tile(k, TILE_NAME(k), CRATED.tile(cameAlong(park, k))) : forLooks(park, k) ? tile(k, TILE_NAME(k), FOR_LOOKS.price) : tile(k, TILE_NAME(k), small(SCENERY[k].priceM), SCENERY[k].priceM > park.cashM + 1e-9 ? SCENERY[k].priceM : undefined))
      // With less than one square costs it can be taken in hand all the same, and what he has stands under its price, as on every tile.
      const laid = (id: Lays, squareM: number): Shelf['tiles'][number] => ({ ...tile(id, LAYS_NAME[id], small(squareM)), ...(squareM > park.cashM + 1e-9 ? { dear: true } : {}) })
      const inPen = kinds.find((k) => SCENERY[k].place === 'pen')
      const lays: Lays[] = [...(kinds.length ? ['path' as const] : []), ...(TUNNELS.offered && hasKeepers(park) && kinds.length ? ['tunnel' as const] : [])]
      // First on the tray: behind its arrow nobody had found them.
      const tiles = [...lays, ...gardenList(kinds)].map((id) => (isLays(id) ? laid(id, id === 'path' ? LAY.path.open : DIG.squareM) : id === 'take' ? tile(id, TAKE_UP, '') : id === inPen ? { ...of(id), under: IN_A_PEN } : of(id)))
      let under = ''
      if (held && held !== 'take' && !isLays(held)) {
        const wait = moving ? [] : boxes(park, held), out = boxed(park), came_ = moving ? [] : sorts(park, held), ours = out ? undefined : sortNow(park)
        const fresh = GIVEN.has(held) || !(wait.length || came_.length) ? '' : `<button class="${out || ours ? '' : 'on'}" data-action="box" data-i="-1">${esc(CRATED.fresh)}<small>${small(SCENERY[held].priceM)}</small></button>`
        under = wait.length ? `<div class="gd-ask">${esc(CRATED.asks)}</div><div class="gd-pick gd-had">${wait.map((p) => `<button class="${p === out ? 'on' : ''}" data-action="box" data-i="${p.id}">${esc(cratedNames(park, [p]))}</button>`).join('')}${came_.length ? '' : fresh}</div>` : ''
        // R420: what came along of the zoo's garden, a button for each look of it.
        if (came_.length) under += `<div class="gd-ask">${esc(BROUGHT.asks)}</div><div class="gd-pick">${came_.map((s, i) => `<button class="${ours && s.look === ours.look && s.ink === ours.ink ? 'on' : ''}" data-action="sort" data-i="${i}">${esc(BROUGHT.sort(s, s.n))}</button>`).join('')}</div><div class="gd-pick gd-had">${fresh}</div>`
        if (!out && !ours) under += picks(held, lookOf(held), inkOf(held))
        if (held === 'statue' && !out) { const now = stands ? null : shown(park); under += `${stands ? `<div class="gd-ask">${esc(STATUE_STANDS)}</div>` : ''}<div class="gd-pick">${[...park.pens.map((p) => ({ id: p.id, name: p.name })), ...(host.others?.() ?? []).map((o) => ({ id: o.pen, name: o.name }))].map((p) => `<button class="${p.id === now ? 'on' : ''}" data-action="whose" data-i="${p.id}">${esc(p.name)}</button>`).join('')}</div>` }
        // R349: the mason asks which moment, of those it has had; of one nothing has happened to he asks nothing.
        if (held === 'statue' && !out && !moving && !stands) under += livesOf(park)
        // What a thing in a pen is for, with it in hand (day-1 learned what a post is after days).
        if (held in COMES_TO) under += `<div class="gd-hint">${esc(held === 'rack' ? FEEDER_HINT : PEN_HINT(COMES_TO[held as keyof typeof COMES_TO]))}</div>`
        const every = out ? undefined : EVERY[held]
        under += `<div class="gd-hint">${every ? `<span>${esc(held === 'flowers' ? FIELD_HINT : DRAW_HINT)}</span>` : ''}${SCENERY[held].run || held === 'flowers' ? '' : `<span><kbd>${esc(KEY.turn)}</kbd> ${esc(PIECE_BUTTON.turn)}</span>`}<span><kbd>${esc(KEY.away)}</kbd> ${esc(PIECE_BUTTON.away)}</span>${host.far ? `<span class="${host.far() ? '' : 'no'}"><kbd>${esc(PIECE_BUTTON.wheel)}</kbd> ${esc(PIECE_BUTTON.nearer)}</span>` : ''}</div>`
      }
      if (isLays(held) && !dugFor) under = `<div class="gd-hint"><span>${esc(held === 'tunnel' ? TUNNEL_HINT : DRAW_HINT)}</span></div>`
      return { tab: 'garden', small: true, tiles, ...(under ? { under } : {}) }
    },
    holding: () => held,
    forOne: () => forOne && held !== null,
    bound(free) {
      if (dugFor) return true
      if (moving) return isBound(moving)
      const park = host.park(), out = held === null ? undefined : boxed(park)
      return out !== undefined ? out.id !== free : held === 'statue' && came(park) !== undefined
    },
    keeps() { if (held === 'statue' && !moving && whose === null && kept === null) { const pen = shown(host.park()); kept = pen === null ? null : { on: host.ground(), pen } } },
    piece: () => (isLays(held) ? null : held),
    ink: () => (held && held !== 'take' && !isLays(held) ? inkOf(held) : 0),
    draws: () => held === 'take' || (isLays(held) ? dugFor === null : held !== null && moving === null && boxed(host.park()) === undefined && EVERY[held] !== undefined),
    pressed(action, data) {
      if (action === 'shelf') this.hold(held === data.id ? null : (data.id as Held))
      else if (held && held !== 'take' && !isLays(held)) {
        const i = Number(data.i)
        stands = false
        if (action === 'look') look.set(held, i)
        else if (action === 'ink') colour.set(held, i)
        else if (action === 'box') { box = i < 0 ? null : i; sort = null }
        else if (action === 'sort') { box = null; takeSort(host.park(), sorts(host.park(), held)[i]) }
        else if (action === 'whose') { whose = { on: host.ground(), pen: i }; which = null }
        else if (action === 'which') {
          which = data.key || null
          // His press leads there where it is not on the window: "zoomed out it lay in the south", six tries and more (day-6, D282).
          const spot = happened(host.park()), m = spot === null ? null : middleOfCell(spot)
          if (m && offWindow({ width: innerWidth, height: innerHeight }, [host.pageOf(m.x, m.z)], EDGE, (p) => host.covered(p.x, p.y))) host.look(m.x, m.z, host.ground())
        }
        host.play('ui.click', 0.6)
      }
    },
    hold(kind, once = false) {
      forOne = once
      gives = kind !== null && kind !== held
      stands = false
      askedFor = dugFor = null
      held = kind
      kept = null
      moving = null
      box = boxes(host.park(), kind)[0]?.id ?? null
      line = run = null
      cut = []
      looked = null
      lifting = new Set()
      turned = false
      takeSort(host.park(), box === null ? sorts(host.park(), kind)[0] : undefined)
      if (kind && kind !== 'take' && !isLays(kind)) known?.add(kind)
      if (kind) host.play('ui.pick')
    },
    hides(kind, pen) {
      this.hold(kind)
      askedFor = { on: host.ground(), pen }
      return goldNow(host.park(), pointed)?.put.map((p) => middleOfSpot(p.spot)) ?? []
    },
    digsTo(pen) {
      this.hold('tunnel')
      dugFor = { on: host.ground(), pen }
      return (tunnelFor(host.park(), pen)?.cells ?? []).map(middleOfCell)
    },
    unbox(id) { const p = host.park().crated?.find((q) => q.id === id); if (p) { this.hold(p.kind); box = id; sort = null } },
    left() { for (const k of ready(host.park())) known?.add(k) },
    turn() {
      if (!held || held === 'take' || isLays(held)) return
      turn = TURNS[(TURNS.indexOf(plan?.action.put[0]?.turn ?? turn) + (SCENERY[held].place === 'walk' ? 2 : 1)) % 4]!
      turned = true
      host.play('ui.turn')
    },
    rests() { edge.show(null, EDGE, () => false) },
    putDown() {
      this.rests()
      const had = held !== null || looked !== null
      pulled = null
      stands = false
      held = dugFor = null
      moving = null
      line = null
      looked = null
      lifting = new Set()
      return had
    },
    frame(point) {
      if (point) pointed = point
      pointToGold()
      ring.frame()
      if (held === null) return null
      if (held === 'take') return point ? takes(point) : null
      if (isLays(held)) return point || dugFor ? laysNow(laying(held, point ?? pointed), INK[held]) : null
      if (stands) return point ? { ghost: [], marks: [], after: host.park(), crossed: [], lines: [{ icon: null, text: STATUE_STANDS, bad: false }], foot: null, works: [] } : null
      const now = point ? planned(point)?.now : undefined
      if (now) return now
      // Nowhere to lay it just here, or the pointer on the list: the lines still to be cut stand all the same, and the gold.
      const park = host.park()
      return { ghost: [], marks: [...lightOn(park, held), ...goldMarks(!moving && fillsGold(held) ? goldNow(park, pointed)?.put ?? [] : [])], after: park, crossed: mindedIn(park, held), lines: [], foot: null, works: [] }
    },
    click(point) {
      if (!point) return held !== null
      if (held === 'take') {
        const p = pieceUnder(host.park(), point.x, point.z)
        if (p) takeUp([p.id])
        else { const c = squareAt(point); layNow(liftPlan(host.park(), [cellOf(c.i, c.j)])) }
        return true
      }
      if (isLays(held)) { if (layNow(laying(held, point)) && dugFor) held = dugFor = null; return true }
      if (held) { place(point); return true }
      const p = pieceUnder(host.park(), point.x, point.z)
      looked = p && looked !== p.id ? p.id : null
      if (p) host.play('ui.click', 0.6)
      return p !== null
    },
    pulls(point) {
      pulled = held === null && point ? pieceUnder(host.park(), point.x, point.z)?.id ?? null : null
      return pulled !== null
    },
    pulling: () => pulled !== null,
    drawn(point, done, pressed = null) {
      if (pulled !== null) {
        const p = moving ?? host.park().decor?.find((x) => x.id === pulled)
        if (p && !moving) carry(p)
        if (!done) return
        pulled = null
        if (p && point) place(point)
        // Let go where it cannot stand it is back where it was.
        moving = held = null
        return
      }
      if (!held || !point) { if (done) { line = run = null; cut = []; lifting = new Set() } return }
      if (isLays(held)) {
        run = drawTo(run ?? (pressed ? [squareAt(pressed)] : []), squareAt(point))
        if (done) { layNow(laying(held, point)); run = null }
        return
      }
      if (held === 'take') {
        // What he began on says what the pull takes up: pieces, or walk and tunnel.
        for (const on of [pressed, point]) {
          if (!on) continue
          const p = pieceUnder(host.park(), on.x, on.z), at = squareAt(on), c = cellOf(at.i, at.j)
          if (p && !cut.length) lifting.add(p.id)
          else if (!lifting.size && c >= 0 && !cut.includes(c) && (cut.length || liftPlan(host.park(), [c]))) cut.push(c)
        }
        if (done) { if (cut.length) layNow(liftPlan(host.park(), cut)); else takeUp([...lifting]); lifting = new Set(); cut = [] }
        return
      }
      for (const at of [line ? null : pressed, point]) { const s = at ? spotUnder(at.x, at.z) : -1; if (s >= 0) line = drawTo(line ?? [], { i: sxOf(s), j: syOf(s) }) }
      if (done) { place(point); line = null }
    },
    open(id) { held = moving = dugFor = null; looked = id; if (id === invited) invited = null },
    invite(id) { invited = id },
    card() {
      drawPlates()
      const park = host.park(), p = park.decor?.find((x) => x.id === looked)
      if (!p) looked = null
      panel.el.hidden = !p || held !== null
      if (!p || held) return
      const v = pieceSays(host.run(), park, p, worthM(park, p)), m = middleOf(p)
      const fixed = SCENERY[p.kind].run || p.kind === 'flowers' || p.kind === 'fountain', written = draft?.id === p.id ? draft.text : null
      panel.set(`<div class="row">${GARDEN_ICON[p.kind]}<b>${esc(v.name)}</b><button class="ghost" data-action="x" aria-label="Close">&#10005;</button></div>${v.says ? `<div class="says">${esc(v.says)}</div>` : ''}${picks(p.kind, p.look, p.ink)}${PLATES.has(p.kind) ? `<input class="gd-plate" ${roomFor(PLATE_MAX)} value="${esc(written ?? p.plate ?? '')}" placeholder="${esc(PLATE.ask)}" aria-label="${esc(PLATE.ask)}">${written === null ? '' : `<div class="says">${esc(PLATE.over(lettersOf(written) - PLATE_MAX))}</div>`}` : ''}` +
        `<div class="row do">${fixed ? '' : `<button data-action="turn">${esc(PIECE_BUTTON.turn)}</button>`}<button data-action="move">${esc(PIECE_BUTTON.move)}</button><button data-action="take">${esc(isDear(p) ? PIECE_BUTTON.crate : p.from === undefined && worthM(park, p) >= LEAST_M ? PIECE_BUTTON.take(v.backM) : TAKE_UP)}</button></div>`)
      const at = host.screenOf(m.x + 4, m.z - 4, 3)
      const w = wide(panel.el), h = tall(panel.el)
      // At its right, or at its left where the panels at the window's right end begin.
      const x = at?.x ?? innerWidth / 2, right = x + 14 + w < innerWidth - PANELS * words() ? x + 14 : x - w - 44
      panel.el.style.left = px(Math.min(innerWidth - w - 8, Math.max(8, right)))
      panel.el.style.top = px(Math.min(innerHeight - h - 90 * words(), Math.max(150 * words(), (at?.y ?? innerHeight / 2) - h / 2)))
    },
    dispose() {
      panel.dispose()
      ring.dispose()
      plates.remove()
      style.remove()
    },
  }
  return tool
}
