/**
 * The rides in the player's hand, whichever it is (R288, R324): the gondola's hand and the coaster's side by side under the one
 * tab, each with its own card, only one of them in use at a time. What the zoo and the island's areas have to answer a hand is
 * `RideHost`; what they ask of it is `RideHand`, and they need not know which of the two it is.
 */
import { Group, type Object3D } from 'three'
import { LINE_TUNES, type LineTune } from '../../core/data/gondola.ts'
import { LINE_SOUND } from '../../core/data/lineSound.ts'
import type { Action } from '../../core/frontback/actions.ts'
import type { SpeciesId } from '../../contract/park.ts'
import { cellOf, xOf, yOf, type FbPark } from '../../core/frontback/park.ts'
import { rideById } from '../../core/frontback/rides.ts'
import type { CoasterHold } from '../../core/view/coasterView.ts'
import type { HandRow, Hold, LineDoes } from '../../core/view/lineView.ts'
import type { LinePost } from '../../core/frontback/park.ts'
import { RIDE_GROUPS } from '../../core/view/lineWords.ts'
import type { SoundName } from '../../contract/view.ts'
import type { Placed } from '../builder/gondolaScene.ts'
import { grouped, type Shelf } from '../builder/shelves.ts'
import type { Signs } from '../builder/signs.ts'
import { tuneSeconds } from '../sound/lineVoices.ts'
import { createCoasterHand, type Snap, type TrainNow } from './coasterHand.ts'
import type { GlassNow } from './atGlass.ts'
import { createLineHand } from './lineHand.ts'
import type { HandAsk } from './overheads.ts'
import type { Rect } from '../builder/boxPlace.ts'

export interface RideHost {
  readonly overlay: HTMLElement
  /** Where the signs over the ground find their places (builder/signs.ts). */
  readonly signs: Signs
  /** The park as the screen reads it, its cash the purse's as it last mattered; and the purse now. */
  park(): FbPark
  cashM(): number
  /** What the bank would lend for a price, $M, where there is one; and so much of it. */
  lendsM?(priceM: number): number | null
  borrow?(m: number): void
  act(action: Action): boolean
  /** Says why nothing came of what was pressed, beside it, with the sound of a no (builder/no.ts). */
  no(why: string): void
  play(sound: SoundName, volume?: number, more?: { readonly count?: number; readonly at?: { x: number; z: number } }): void
  screenOf(x: number, z: number, y?: number): { x: number; y: number } | null
  /** The ground under the pointer, metres; null off the site. */
  point(): { x: number; z: number } | null
  /** The pointer on the page. */
  pointer(): { readonly x: number; readonly y: number; readonly plan: boolean }
  look(x: number, z: number): void
  /** The map goes aside, at its zoom, where any of these squares lies under a card that opens: by no more than it must (builder/boxPlace.ts asideFrom). */
  aside(cells: readonly number[], card: DOMRect): void
  /** And where a line he draws has come to a square under a panel, or by the window's edge: that square and those round it into sight (intoRoom). */
  clears(end: number): void
  /** The other cards give way. */
  opened(): void
  /** What is taken in hand from a card or from the ground has its tray open with it, as from its tile: "Extend from here" had it shut, with the station and the high pylon in it (a newcomer, 2027-01-01). */
  trays(): void
  /** Something is in his hand, of these or anything else. */
  full(): boolean
  covered(x: number, y: number): boolean
  /** Where ground lies on the page, off the window too. */
  pageOf(x: number, z: number): { x: number; y: number }
  /** The coaster has come (11 section 2b): its tile stands under the gondola's. */
  coasters(): boolean
  /** People in a cabin or a train now; and a camera's flash at a place, metres. */
  riders?(ride: number, car: number): number
  /** On the town's last day: the ride that goes last, and whose picture is on its front (R382); the park has it on a coaster's train already. */
  face?(): { readonly ride: number; readonly species: SpeciesId } | null
  flash?(x: number, z: number): void
  /** On the island: how many of the zoo's guests one of its own stands for, in number and in what he pays; and its own account of what an act would do. */
  readonly per?: number
  does?(action: Action): LineDoes
  /** What a post he is about to set would spoil of what is not a ride of the zoo's own. */
  spoils?(post: LinePost): readonly HandRow[]
  /** On the island: how many come to ride one that stands, and what else it is to the place, in words for its card. */
  here?(ride: number): { readonly guests: number; readonly says: string } | null
  /** He may sit in a ride of his himself (R405). Absent, or false: there is no such thing, and nothing says a word of it. */
  seat?(): boolean
  /** And he sits down in this one. */
  sits?(ride: number): void
}
/** A train or a cabin as it is now. */
export interface CarNow {
  /** Its front car, or the cabin, in its own metres: +Z ahead. */
  readonly car: Object3D
  readonly kind: 'train' | 'closed' | 'chair' | 'glass'
  /** It stands, and people get on and off. */
  readonly stands: boolean
  /** Metres a second it goes by its own measure, and how it climbs: metres a metre. */
  readonly v: number
  readonly slope: number
  /** A chain takes it up; it runs in glass. */
  readonly chain: boolean
  readonly glass: boolean
  /** Metres it falls from here to where it stops falling. */
  readonly falls: number
  /** People in it. */
  readonly riders: number
  /** The middle of the station it stands at, any of its own, in the site's metres, and the ticks of its clock till it goes; null on its way. */
  readonly stop: { readonly x: number; readonly z: number; readonly ticks: number } | null
}
/** What a hand of one kind of ride is lent beside that. */
export interface OneRideHost extends RideHost {
  playTune(tune: LineTune, at: { readonly x: number; readonly z: number }, volume: number): void
}
/** A station that plays its tune to whoever is near. */
export interface Tuned { readonly tune: LineTune; readonly at: { readonly x: number; readonly z: number } }

/** A new ride in the hand, before its first station stands: as he has turned it, and the drawing it is after. */
export type FreshRide = { readonly kind: 'line'; readonly hold: Hold; /** The drawing as it was before each thing done to it, where one is begun. */ readonly earlier?: readonly Hold[] } | { readonly kind: 'coaster'; readonly hold: CoasterHold }

export interface RideHand {
  /** On the island: the new ride in this hand, for the same hand over the ground beside this one; null with none, and with one that is begun. */
  fresh(): FreshRide | null
  /** What of this hand goes over with the pointer onto the ground beside this one: a new ride, or a gondola that is begun, for that goes on from zone to zone; null where it stays. */
  goes(): FreshRide | null
  /** It has gone over there, without a word. */
  gives(): void
  /** It has come over here; false where one of its kind lies half laid on this ground, for there is one at a time. */
  takes(ride: FreshRide): boolean
  shelf(): Shelf
  shelfDid(action: string, data: DOMStringMap): void
  /** A ride is in hand: clicks are its own. */
  holding(): boolean
  /** Its card is up. */
  showing(): boolean
  /** A click on the land; true when it was the ride's. */
  pick(): boolean
  /** Right click: the last of it back; false with nothing in hand. */
  back(): boolean
  /** The key that takes back: what was last done to the drawing, or to the open one; false where there is nothing. */
  undo(): boolean
  /** Escape's first step, before what he holds goes: the question whether it is to be built, or a pull that is not let go of yet, is taken back. False where there is neither. */
  steps(): boolean
  /** All of it out of the hand, whatever it was asking: a riding trail taken up while the coaster asked had left both in it (a newcomer, 2027-01-02). */
  putDown(): boolean
  turn(): boolean
  /** A press that takes a post up and moves it, or draws a track along. */
  draws(): boolean
  drawn(done: boolean): void
  /** A standing ride's card opened. */
  open(id: number): void
  close(): void
  /** What stands under the hand this frame, and where. */
  hand(): { readonly rows: readonly HandRow[]; readonly at: { x: number; y: number } | null; readonly left: boolean; /** What of the page he works at, which the lines keep off: the track's end, and the rings it can go on to. */ readonly works?: readonly { x: number; y: number }[]; /** Under this place where there is room, and not beside `at`. */ readonly foot?: { x: number; y: number } | null; readonly asks?: readonly HandAsk[]; /** And the whole of what is asked about. */ readonly about?: readonly Rect[] } | null
  marks(): readonly { readonly cell: number; readonly colour: string; readonly opacity: number }[]
  /** Lays the rides for this frame: `tick` the run's with its fraction; `cabins`: the gondolas', where they go by a clock of their own (R444). */
  frame(tick: number, seconds: number, half: number, mpp: number, runs: boolean, cabins?: number): { readonly still: Object3D; readonly moving: Object3D; readonly keys: { readonly still: string; readonly moving: string } }
  /** After the plan is drawn: the card, under `top` on the page; null while an escape has the screen (it is there again after). */
  card(on: boolean, seconds: number): void
  /** The window on the empty cabin or train: where on the page and what it looks at. */
  window(): { readonly box: DOMRect; /** The card it is in. */ readonly card: DOMRect; readonly at: { x: number; y: number; z: number; half: number } } | null
  /** Where the `k`th person of a cabin or a train sits. */
  seat(ride: number, car: number, k: number): Placed | null
  readonly els: readonly HTMLElement[]
  /** A train or a cabin of a ride as it is now, for whoever sits in it (R405). */
  car(ride: number, k: number): CarNow | null
  /**
   * Which of them is in the station next and takes people on, in how many ticks, and where, in the site's metres; null for a ride that is not open. When the last of them is
   * home one goes out once more for him, and he has it to himself.
   */
  next(ride: number): { readonly k: number; readonly ticks: number; readonly at: { readonly x: number; readonly z: number } } | null
  /**
   * How many ticks its clock can be put on so that the next of them is in the station `within` so many, and nobody who looks `sees` one of the area's trains go or come so: 0 where one would be
   * seen, or where it is as near already. (R444: one who goes up to a track with one train does not stand there for the whole round.)
   */
  sooner(ride: number, within: number, sees: (x: number, y: number, z: number) => boolean): number
  /** The one he sits in: it is drawn for him, and his guests sit behind him. */
  mine(at: { readonly ride: number; readonly k: number } | null): void
  /** What a sign over the park says, pointed at (rideMarks.ts). */
  saysAt(x: number, y: number): string | null
  dispose(): void
}
/** One kind's own: what the two together ask of each. */
export interface OneRideHand extends RideHand {
  /** The squares of what is drawn and not built. */
  drawnOn(): Iterable<number>
  has(id: number): boolean
  /** The standing ride this hand draws itself just now, for a post of it is taken up or it is gone on with; null with none. */
  held(): number | null
  tunes(): readonly Tuned[]
  /** The empty one goes round, and the tunes wait. */
  tests(): boolean
}
export interface AllRides extends RideHand {
  /** A gondola's station into the hand, as from its tile; one that is there stays. */
  lays(): void
  /** The standing gondola its hand draws itself just now; null with none. */
  held(): number | null
  /** The squares of whatever is drawn and not built yet (R360). */
  drawnOn(): ReadonlySet<number>
  /** An empty one goes round on its test ride, or has come home so lately that what it came to is still being read: nothing gets out meanwhile. */
  testing(): boolean
  /** Every train that runs now, for the animals beside it. */
  trains(): readonly TrainNow[]
  /** Every home a ride goes through in glass, and what goes through it now (R351). */
  glass(): readonly GlassNow[]
  /** A camera by a track that goes off in this frame: whose, and what it looks at; and the picture it took. */
  snap(): Snap | null
  took(id: number, url: string): void
}

/** Seconds in which what a test ride came to is read. */
const READ_SECONDS = 8

/** The square a line that is drawn has come to, first, and those two off it, where the next piece may go. */
export const roundIt = (end: number): readonly number[] => [end, ...[[2, 0], [-2, 0], [0, 2], [0, -2]].map(([x, y]) => cellOf(xOf(end) + x!, yOf(end) + y!)).filter((c) => c >= 0)]

export function createRideHand(host: RideHost): AllRides {
  let clock = 0, tuneAt = 3, readTo = 0
  const playTune: OneRideHost['playTune'] = (tune, at, volume) => {
    const i = LINE_TUNES.indexOf(tune)
    host.play('line.tune', volume, { count: i, at })
    tuneAt = clock + LINE_SOUND.tune.everySeconds + tuneSeconds(i)
  }
  const line = createLineHand({ ...host, park: host.park, playTune, opened() { coaster.putDown(); coaster.close(); host.opened() } })
  const coaster = createCoasterHand({ ...host, park: host.park, playTune, opened() { line.putDown(); line.close(); host.opened() } })
  const both = [line, coaster] as const, still = new Group(), moving = new Group()
  const of = (ride: number): OneRideHand => (rideById(host.park(), ride)?.kind === 'coaster' ? coaster : line)
  /** The one in use. */
  const now = (): OneRideHand => both.find((h) => h.holding()) ?? both.find((h) => h.showing()) ?? line

  return {
    drawnOn: () => new Set([...line.drawnOn(), ...coaster.drawnOn()]),
    fresh: () => line.fresh() ?? coaster.fresh(),
    goes: () => line.goes() ?? coaster.goes(),
    held: () => line.held(),
    gives() { for (const h of both) h.gives() },
    takes: (ride) => (ride.kind === 'line' ? line : coaster).takes(ride),
    shelf() {
      const a = line.shelf(), b = host.coasters() || host.park().coasters?.length ? coaster.shelf() : null
      if (!b) return { ...a, tiles: grouped(a.tiles, RIDE_GROUPS) }
      const under = (coaster.holding() ? b : a).under
      return { tab: 'rides', tiles: grouped([...a.tiles, ...b.tiles], RIDE_GROUPS), ...(under ? { under } : {}) }
    },
    shelfDid(action, data) {
      const of = action === 'shelf' ? (data.id?.startsWith('coaster') ? coaster : line) : action.startsWith('co-') ? coaster : line
      if (action === 'shelf') for (const other of both) if (other !== of) { other.putDown(); other.close() }
      of.shelfDid(action, data)
    },
    lays: () => line.lays(),
    holding: () => both.some((h) => h.holding()),
    showing: () => both.some((h) => h.showing()),
    pick: () => (now().holding() ? now().pick() : both.some((h) => h.pick())),
    back: () => now().back(),
    undo: () => now().undo(),
    steps: () => both.some((h) => h.steps()),
    putDown: () => both.map((h) => h.putDown()).some(Boolean),
    turn: () => both.some((h) => h.turn()),
    draws: () => (now().holding() ? now().draws() : both.some((h) => h.draws())),
    drawn(done) { for (const h of both) h.drawn(done) },
    open(id) {
      const of = both.find((h) => h.has(id))
      for (const other of both) if (other !== of) { other.putDown(); other.close() }
      of?.open(id)
    },
    close() { for (const h of both) h.close() },
    hand: () => line.hand() ?? coaster.hand(),
    marks: () => [...line.marks(), ...coaster.marks()],
    frame(tick, seconds, half, mpp, runs, cabins = tick) {
      clock += seconds
      const drawn = both.map((h) => h.frame(h === line ? cabins : tick, seconds, half, mpp, runs))
      if (both.some((h) => h.tests())) readTo = clock + READ_SECONDS
      for (const d of drawn) { if (d.still.parent !== still) still.add(d.still); if (d.moving.parent !== moving) moving.add(d.moving) }
      // Near one of their stations, one hears what it plays.
      if (clock >= tuneAt && half < LINE_SOUND.tune.fromHalfM && runs && !both.some((h) => h.tests())) {
        const near = both.flatMap((h) => h.tunes()).flatMap((t) => { const on = host.screenOf(t.at.x, t.at.z, 8); return on ? [{ t, d: Math.hypot(on.x - innerWidth / 2, on.y - innerHeight / 2) }] : [] }).sort((a, b) => a.d - b.d)[0]
        if (near) playTune(near.t.tune, near.t.at, 0.75 * (1 - half / LINE_SOUND.tune.fromHalfM) + 0.1)
        else tuneAt = clock + 1.5
      }
      return { still, moving, keys: { still: drawn.map((d) => d.keys.still).join('&'), moving: drawn.map((d) => d.keys.moving).join('&') } }
    },
    card(on, seconds) { for (const h of both) h.card(on, seconds) },
    window: () => line.window() ?? coaster.window(),
    seat: (ride, car, k) => of(ride).seat(ride, car, k),
    car: (ride, k) => of(ride).car(ride, k),
    next: (ride) => of(ride).next(ride),
    sooner: (ride, within, sees) => of(ride).sooner(ride, within, sees),
    mine(at) { for (const h of both) h.mine(at && of(at.ride) === h ? at : null) },
    testing: () => clock < readTo,
    trains: () => coaster.trains(),
    glass: () => [...line.glass(), ...coaster.glass()],
    saysAt: (x, y) => line.saysAt(x, y) ?? coaster.saysAt(x, y),
    snap: () => coaster.snap(),
    took: (id, url) => coaster.took(id, url),
    els: both.flatMap((h) => h.els),
    dispose() { for (const h of both) h.dispose() },
  }
}
