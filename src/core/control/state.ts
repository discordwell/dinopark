/**
 * A small break as it stands: the animals out, the teams that answer, the people about, the gates. One value changed in place, a tenth
 * of a second at a time, by escape.ts `stepEscape` alone. It is a function of its case (cases.ts) and the orders with their ticks: the
 * same ones give the same break on every machine.
 */
import type { SpeciesId } from '../../contract/park.ts'
import { CONTROL_TICKS, GUNS, HUNT, type Wild } from '../data/control.ts'
import type { Cause, Fault } from '../data/breaks.ts'
import type { FbPark, Killed } from '../frontback/park.ts'
import type { Rng } from '../rng.ts'
import type { Gate } from './gates.ts'
import { along, clear, far, paceOn, wayTo, type Ground, type Shun, type Spot, type Walker } from './ground.ts'

export type { Spot } from './ground.ts'

export type Arms = 'stun' | 'lethal'
export type UnitKind = 'keepers' | 'team'
/** What kind of break it is: see cases.ts. */
export type CaseKind = 'first' | 'hunter' | 'runner' | 'pair' | 'large' | 'rain' | 'two'

/** One break as it goes in: which pens are open, and the weather. */
export interface Case {
  readonly kind: CaseKind
  readonly pens: readonly number[]
  readonly rain: boolean
  readonly seed: number
  /** On the island: seconds the truck that always comes is off by the road; 0 where the command center stands in the zone itself. Absent in the zoo. */
  readonly road?: number
  /** And the square of this zone it comes in by, where that is one of his paths from the zone next door and not the halt (areas/escapes.ts `roadFor`). */
  readonly enters?: number
  /** He had closed the zone for the storm: there is nobody in it. */
  readonly empty?: true
  /** Why each of them got out, pen by pen; absent in one begun before 2026-12-31. No rule of the break reads it. */
  readonly whys?: readonly Cause[]
}

/** Where a team is sent: an animal by its number, or a place on the ground. */
export type Aim = { readonly beast: number } | { readonly spot: Spot }
export type Order =
  | { readonly kind: 'send'; readonly unit: number; readonly aim: Aim }
  /** `unit`: one team; absent, all of them. */
  | { readonly kind: 'arms'; readonly arms: Arms; readonly unit?: number }
  | { readonly kind: 'gate'; readonly gate: number; readonly shut: boolean }
  | { readonly kind: 'clear'; readonly at: Spot }
export interface TimedOrder {
  readonly tick: number
  readonly order: Order
}

/**
 * What an animal is about. `wake`: standing at its gate. `hunt`: going for somebody. `over`: over him. `quiet`: a plant-eater walking to
 * where people are, or standing among them. `startle`: its head up, about to bolt. `bolt`. `away`: a runner on its way out. `look`: it
 * stands and looks back. `held`: a tyrannosaur at a shut gate. `charge`: it goes for men who fire. `follow`: behind the keepers. `asleep`.
 * `in`: walking home by itself.
 */
export type Mood = 'wake' | 'hunt' | 'over' | 'quiet' | 'startle' | 'bolt' | 'away' | 'look' | 'held' | 'charge' | 'follow' | 'asleep' | 'in'
/** How its part ended: in its pen again by itself or behind the keepers, carried home asleep, dead, or out of the park. `shot`, home hurt, is only in results from before 2026-12-27. */
export type Fate = 'home' | 'carried' | 'shot' | 'dead' | 'gone'

export interface Beast {
  readonly id: number
  readonly pen: number
  readonly name: string
  readonly species: SpeciesId
  readonly wild: Wild
  /** Outside its gate, the gate itself, and the middle of its pen. */
  readonly out: Spot
  readonly gate: Spot
  readonly home: Spot
  at: Spot
  /** The way it faces: a unit step. */
  face: Spot
  /** Metres a second it moved in this tick. */
  pace: number
  mood: Mood
  until: number
  thinkAt: number
  way: Spot[]
  wayAt: number
  /** The guest it is after, or the team it charges; -1 for none. */
  prey: number
  preyUnit: number
  /** Where it goes with nobody in view, and where it will bolt to: the line on the screen. */
  goal: Spot | null
  bolt: Spot | null
  /** How far a quiet one is from having had enough of being pressed: 0 to 1. */
  press: number
  /** Until when nothing frightens it anew, or it charges nobody again. */
  spentTo: number
  /** Whom it had killed before this break, and in how many. */
  readonly before: Killed
  /** The ticks at which each team, by its number, had it in reach of a live round lately (fault.ts). */
  readonly sighted: Map<number, number[]>
  /** Guests it has killed, and in this bolt. */
  had: number
  under: number
  /** Ticks with nobody it can reach. */
  idle: number
  darts: number
  rounds: number
  /** The tick the darts take it, or -1. */
  downAt: number
  fate: Fate | null
  /** Why it walks home by itself. */
  homeFor: 'nobody' | 'enough' | null
  /** Where people will say it happened (R349): where it killed, else the farthest from its gate it came. No rule of the break reads it. */
  mark: Spot
  marked: boolean
  /** It went home behind a keeper's feed, nobody having shot at it (R399). */
  led?: true
  /** The team whose last dart or round it was, and the unit that brought it home, or -1 (R412: who brought it home is said by name). No rule reads them. */
  tookBy: number
  fetchedBy: number
}

/** `post`: at its door. `ride`: in the truck, or the keepers' cart. `down`: getting out. `stand`, `walk`: on foot. `board`: getting in again. `lead`: a quiet one behind them. */
export type UnitMode = 'post' | 'ride' | 'down' | 'stand' | 'walk' | 'board' | 'lead'

export interface Unit {
  readonly id: number
  readonly kind: UnitKind
  /** The building it answers from, and its door. */
  readonly building: number
  readonly post: Spot
  at: Spot
  face: Spot
  /** Where the truck stands while the men are on foot. */
  truck: Spot
  readonly men: number
  down: number
  mode: UnitMode
  until: number
  aim: Aim | null
  way: Spot[]
  wayFor: Spot | null
  wayAt: number
  arms: Arms
  /** The tick from which it can fire. */
  readyAt: number
  /** The animal the keepers lead, or -1. */
  beast: number
  /** Men from another area, on the road: the tick they are here. 0 for those who are. */
  comesAt: number
  moved: number
  used: boolean
  /** The tick at which it first could fire at the animal it was sent at, or was at the place it was sent to; -1 till then. The screen's number runs to it (ahead.ts); no rule reads it. */
  had: number
  /** Volleys it has fired: told afterwards by who was in it (R412); no rule reads them. */
  fired: number
}

/** `go`: getting away, for he was told to. `clear`: getting away by himself. `safe`: indoors, or out of the park. */
/** One death, as it is told afterwards (fault.ts). */
export interface Death {
  /** The pen of the animal it was. */
  readonly pen: number
  readonly fault: Fault
  /** Hard: the building of the team that had it, how many seconds, and whether it was firing darts. */
  readonly team?: number
  readonly seconds?: number
  readonly darts?: true
  /** Otherwise: metres to the nearest men of his who could still fire; absent where there were none. */
  readonly metres?: number
}

export type GuestMood = 'stroll' | 'go' | 'run' | 'clear' | 'hide' | 'freeze' | 'dead' | 'safe'
export interface Guest {
  readonly id: number
  at: Spot
  face: Spot
  mood: GuestMood
  place: Spot
  way: Spot[]
  until: number
  screamAt: number
  /** How near what is out was when he last did something about it, metres; Infinity: he has not heard of it. */
  knew: number
  /** The tick he was last told to get away at, or -1: he goes on till he is far enough or indoors, and goes up to no quiet one any more; and where he stood then. */
  told: number
  from: Spot | null
  /** He came for the Maneater and nothing else (R451): he shouts, he stays till it is nearly on him, and is the last to leave. */
  readonly thrill?: true
}

/** What happened in a tick, for the picture and the sound; no rule reads it. */
export type Happening =
  | { readonly kind: 'shot'; readonly unit: number; readonly from: Spot; readonly to: Spot; readonly arms: Arms; readonly beast: number }
  | { readonly kind: 'killed'; readonly at: Spot; readonly beast: number; readonly guest: number }
  | { readonly kind: 'manHurt'; readonly at: Spot; readonly unit: number }
  | { readonly kind: 'call'; readonly at: Spot; readonly beast: number; readonly why: 'startle' | 'charge' | 'dart' | 'die' }
  | { readonly kind: 'scream'; readonly at: Spot }
  /** One who came for a Maneater, at the sight of it. */
  | { readonly kind: 'shout'; readonly at: Spot }
  | { readonly kind: 'asleep'; readonly beast: number }
  | { readonly kind: 'done'; readonly beast: number; readonly fate: Fate; readonly at: Spot }
  | { readonly kind: 'arrive'; readonly unit: number; readonly at: Spot }
  | { readonly kind: 'gate'; readonly gate: number; readonly to: 'shut' | 'open' | 'broken' }
  | { readonly kind: 'cleared'; readonly at: Spot }

/** A gate as it stands. `moves`: the tick it is there; `broken`: something went through it, and it shuts no more. */
export interface GateNow { shut: boolean; moves: number; broken: boolean }

export interface Call { readonly at: Spot; readonly tick: number; readonly beast: number | null }

export interface Escape {
  readonly park: FbPark
  readonly case: Case
  readonly ground: Ground
  /** The ground as it is to whoever a shut gate stops. */
  closed: Ground
  readonly rng: Rng
  tick: number
  readonly beasts: Beast[]
  readonly units: Unit[]
  readonly guests: Guest[]
  readonly gates: readonly Gate[]
  readonly gatesNow: readonly GateNow[]
  /** The last place that was called, a ring of ground that is to be empty: round a quiet animal it goes with it. And from when the next can be. */
  cleared: Call | null
  callsAt: number
  /** The way out from everywhere, as those who were told go, and the tick it was worked out at: what is out moves on. */
  waysOut: { readonly tick: number; readonly closed: Ground; readonly next: Int32Array } | null
  /** Where people are safe: the way in, and every house. */
  readonly doors: readonly Spot[]
  /** The way in, which is the way out for one that runs. */
  readonly exit: Spot
  /** Where most people are as it begins. */
  readonly crowd: Spot
  readonly orders: TimedOrder[]
  killed: number
  /** Each of them, and whose fault it was. */
  readonly deaths: Death[]
  menHurt: number
  billM: number
  events: Happening[]
  clearAt: number
  over: boolean
}

export const secondsOf = (e: Escape): number => e.tick / CONTROL_TICKS
/** Out and about: not asleep, not behind the keepers or on its way home, not over. */
export const loose = (b: Beast): boolean => b.fate === null && b.mood !== 'asleep' && b.mood !== 'follow' && b.mood !== 'in'
/** One that may kill somebody as it stands. */
export const hunts = (b: Beast): boolean => b.wild.nature === 'hunter' || b.wild.nature === 'tyrant'
export const armed = (u: Unit): boolean => u.men > u.down
/** Nobody of ours can be sent any more, nor is anybody on the way. */
export const nobodyLeft = (e: Pick<Escape, 'units'>): boolean => e.units.every((u) => u.kind !== 'team' || !armed(u))
export const onFoot = (u: Unit): boolean => u.mode === 'stand' || u.mode === 'walk' || u.mode === 'down' || (u.mode === 'lead' && u.beast >= 0)
export const about = (g: Guest): boolean => g.mood !== 'safe' && g.mood !== 'dead'
/** Metres a volley reaches in this weather. */
export const reachOf = (e: Pick<Escape, 'case'>, arms: Arms): number => GUNS[arms].metres * (e.case.rain ? GUNS.rain : 1)
/** What the darts in it have left of its pace. */
export const drugged = (b: Beast): number => 1 - (Math.min(b.darts, b.wild.darts) / b.wild.darts) * (1 - HUNT.drugged)

export const sees = (e: Escape, from: Spot, to: Spot, metres: number): boolean => far(from, to) <= metres && clear(e.ground, from, to)

/** Moves an animal `metres` a second along the way it has; true at the end of it. */
export function goOn(e: Escape, b: Beast, speed: number, who: Walker): boolean {
  if (!b.way.length) { b.pace = 0; return true }
  const from = b.at
  b.at = along(b.at, b.way, (speed * paceOn(e.ground, who, b.at) * drugged(b)) / CONTROL_TICKS)
  const d = far(from, b.at)
  b.pace = d * CONTROL_TICKS
  if (d > 1e-6) b.face = { x: (b.at.x - from.x) / d, y: (b.at.y - from.y) / d }
  return b.way.length === 0
}
/** Moves it toward `goal` by ways of its own, worked out anew now and then; true once there. */
export function goTo(e: Escape, b: Beast, goal: Spot, speed: number, who: Walker, near = 2, own = -1, shun: readonly Shun[] = []): boolean {
  if (far(b.at, goal) <= near) { b.pace = 0; return true }
  if (b.goal === null || far(b.goal, goal) > 5 || e.tick - b.wayAt > 25 || !b.way.length) {
    b.way = wayTo(own >= 0 ? e.ground : groundFor(e, b), who, b.at, goal, own, shun)
    b.goal = goal
    b.wayAt = e.tick
    if (!b.way.length) { b.pace = 0; return false }
  }
  goOn(e, b, speed, who)
  return far(b.at, goal) <= near
}
/** The ground as an animal has it: a shut gate stops all but a tyrannosaur, and one that bolts. */
export const groundFor = (e: Escape, b: Beast): Ground => (b.wild.nature === 'tyrant' || b.mood === 'bolt' ? e.ground : e.closed)
export const walkerOf = (b: Beast): Walker => (b.wild.large ? 'large' : 'small')

export const turnTo = (b: { at: Spot; face: Spot }, to: Spot): void => {
  const d = far(b.at, to)
  if (d > 0.01) b.face = { x: (to.x - b.at.x) / d, y: (to.y - b.at.y) / d }
}
