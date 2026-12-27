/**
 * A small escape as it stands: the animals out, the units that answer, the people about, what has been heard. One value
 * changed in place, a tenth of a second at a time, by step.ts alone. It is a function of its case (cases.ts) and the
 * orders with their ticks: the same ones give the same escape on every machine.
 */
import type { SpeciesId } from '../../contract/park.ts'
import { CONTROL_TICKS, GRAZER, GUESTS, NOISE, SENSES, type Wild } from '../data/control.ts'
import type { FbPark } from '../frontback/park.ts'
import { powInt } from '../geom/exactMath.ts'
import type { Rng } from '../rng.ts'
import { clear, far, paceOn, wayTo, along, type Ground, type Shun, type Spot, type Walker } from './ground.ts'

export type { Spot } from './ground.ts'

export type Arms = 'stun' | 'lethal'
export type UnitKind = 'keepers' | 'team' | 'helicopter'
/** What the escape asks: see cases.ts. */
export type CaseKind = 'first' | 'hunter' | 'runner' | 'pair' | 'large' | 'rain' | 'two'

/** One escape as it goes in: which pens are open, and the weather. */
export interface Case {
  readonly kind: CaseKind
  readonly pens: readonly number[]
  readonly rain: boolean
  readonly seed: number
  /** On the island: seconds the nearest men are off by the road where no station stands here, and 0 where men stand. Absent in the zoo. */
  readonly road?: number
}

/** Where a unit is sent: an animal by its number, or a place on the ground. */
export type Aim = { readonly beast: number } | { readonly spot: Spot }
export type Order =
  | { readonly kind: 'send'; readonly unit: number; readonly aim: Aim }
  | { readonly kind: 'arms'; readonly arms: Arms }
  | { readonly kind: 'evacuate' }
export interface TimedOrder {
  readonly tick: number
  readonly order: Order
}

/**
 * What an animal is about. `wake`: standing at its gate. `seek`: going to what it heard or to people. `listen`: head up at
 * a new sound. `search`: looking round where the sound was. `creep`: coming up under cover. `chase`. `maul`: over someone.
 * `shy`: running for cover. `lurk`: lying still in it. `show`: one of a pair standing where men see it. `graze`. `startle`:
 * head up, about to run. `run`: running, away or through. `look`: a runner looking back. `follow`: behind the keepers.
 * `slowed`: a large one on its feet and drugged. `asleep`. `hurt`: running home shot. `in`: walking in at its own gate.
 */
export type Mood = 'wake' | 'seek' | 'listen' | 'search' | 'creep' | 'chase' | 'maul' | 'shy' | 'lurk' | 'show' | 'graze' | 'startle' | 'run' | 'look' | 'follow' | 'slowed' | 'asleep' | 'hurt' | 'in'
/** How its part ended: in its pen again by itself or led, carried home asleep, home but shot, dead, or out of the park. */
/** How fast one goes as it is shot at: standing, walking, running. The chance goes by it (ARMS.hit). */
export type Gait = 0 | 1 | 2
export type Fate = 'home' | 'carried' | 'shot' | 'dead' | 'gone'

export interface Heard {
  readonly at: Spot
  readonly tick: number
  readonly kind: NoiseKind
  /** The unit that made it, or -1. */
  readonly by: number
  readonly weight: number
}

export interface Beast {
  readonly id: number
  readonly pen: number
  readonly name: string
  readonly species: SpeciesId
  readonly wild: Wild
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
  goal: Spot | null
  way: Spot[]
  wayFor: Spot | null
  wayAt: number
  heard: Heard | null
  /** What frightened it, and until when it is easily frightened again. */
  fright: Spot | null
  nervousTo: number
  /** The guest it is after, or the keepers, and the tick it last saw them. */
  prey: number
  preyUnit: number
  preyAt: number
  /** Men it knows of, by unit: where, and when it saw them last. Under -1 less the unit: when it last ran one of them over. */
  readonly knows: Map<number, { at: Spot; tick: number }>
  /** Engines it has been to look at, by unit: until when it takes no notice. */
  readonly bored: Map<number, number>
  /** 1 at first: how near it lets men come, as a share. */
  nerve: number
  had: number
  /** How often running it has been put up again, and when last: hunted, it leaves the hunters behind and comes round to the people. */
  put: number
  putAt: number
  /** Why it walks home by itself, once it does: nobody left to hear, tired or fed, or all was quiet by its open gate. Told on the screen; no rule reads it. */
  homeFor: 'nobody' | 'enough' | 'gate' | null
  darts: number
  rounds: number
  /** The tick the darts take it, or -1. */
  downAt: number
  wakesAt: number
  thinkAt: number
  /** On the screen: seen now, else where and when it was last seen or heard. */
  seen: boolean
  shown: Spot
  shownAt: number
  callAt: number
  fate: Fate | null
  /** One of a pair: the one that shows itself. */
  decoy: boolean
  /** Where people will say it happened (R349): where it hurt somebody, else the farthest from its gate it came. No rule of the escape reads it. */
  mark: Spot
  marked: boolean
  /** It went home behind a keeper's feed, nobody having shot at it (R399). */
  led?: true
  /** The unit whose last dart or round it was, and the one that roped it, loaded it or walked it home, or -1 (R412: who brought it home is said by name). No rule reads them. */
  tookBy: number
  fetchedBy: number
}

export type UnitMode = 'post' | 'board' | 'ride' | 'down' | 'stand' | 'walk' | 'load' | 'lead' | 'lift' | 'fly' | 'back' | 'fill'

export interface Unit {
  readonly id: number
  readonly kind: UnitKind
  /** The building it answers from, and its door (the helicopter's pad). */
  readonly building: number
  readonly post: Spot
  at: Spot
  face: Spot
  /** Where the truck or the cart stands while the people are on foot. */
  truck: Spot
  readonly men: number
  down: number
  mode: UnitMode
  until: number
  aim: Aim | null
  /** Where its truck stops for the place it is sent to; null until it has worked that out. */
  stop: Spot | null
  way: Spot[]
  wayFor: Spot | null
  wayAt: number
  covered: boolean
  readyAt: number
  /** The animal it is loading or leading, or -1. */
  beast: number
  /** The helicopter: ticks left over the ground. */
  fuel: number
  grounded: boolean
  /** Men from another area, on the road: the tick they are at the halt. 0 for those who are here. */
  comesAt: number
  noiseAt: number
  moved: number
  used: boolean
  /** Volleys it has fired, and those that hit: told afterwards by who was in it (R412); no rule reads them. */
  fired: number
  hits: number
}

/** `clear`: getting away from what is out, `hide`: getting or keeping behind something from it, `freeze`: stock still. */
export type GuestMood = 'stroll' | 'leave' | 'run' | 'clear' | 'hide' | 'freeze' | 'hurt' | 'safe'
export interface Guest {
  readonly id: number
  at: Spot
  face: Spot
  mood: GuestMood
  place: Spot
  way: Spot[]
  until: number
  screamAt: number
  /** The refuge they make for, or -1. */
  door: number
  sentHome: boolean
  /** How near what is out was when he last did something about it, metres; Infinity: he has not heard of it. */
  knew: number
}

export type NoiseKind = 'engine' | 'idle' | 'shot' | 'dart' | 'rotor' | 'scream'

/** What happened in a tick, for the picture and the sound; no rule reads it. */
export type Happening =
  | { readonly kind: 'noise'; readonly noise: NoiseKind; readonly at: Spot; readonly metres: number; readonly by: number }
  | { readonly kind: 'shot'; readonly unit: number; readonly from: Spot; readonly to: Spot; readonly arms: Arms; readonly hit: boolean; readonly beast: number; readonly gait: Gait }
  | { readonly kind: 'guestHurt'; readonly at: Spot; readonly beast: number }
  | { readonly kind: 'manHurt'; readonly at: Spot; readonly unit: number }
  | { readonly kind: 'call'; readonly at: Spot; readonly beast: number; readonly why: 'unseen' | 'hears' | 'startle' | 'charge' | 'dart' | 'die' }
  | { readonly kind: 'seen'; readonly beast: number }
  | { readonly kind: 'lost'; readonly beast: number }
  | { readonly kind: 'asleep'; readonly beast: number }
  | { readonly kind: 'done'; readonly beast: number; readonly fate: Fate; readonly at: Spot }
  | { readonly kind: 'arrive'; readonly unit: number; readonly at: Spot }
  | { readonly kind: 'safe'; readonly at: Spot }

export interface Escape {
  readonly park: FbPark
  readonly case: Case
  readonly ground: Ground
  readonly rng: Rng
  tick: number
  readonly beasts: Beast[]
  readonly units: Unit[]
  readonly guests: Guest[]
  /** Where people are safe: the gate in, and the guest shelters. */
  readonly doors: readonly Spot[]
  /** Where people gather, for those who walk in. */
  readonly crowd: Spot
  arms: Arms
  evacuated: boolean
  evacuatedAt: number
  readonly orders: TimedOrder[]
  menHurt: number
  guestsHurt: number
  sentHome: number
  /** Those of them who were paid for it: nobody is, once nothing is loose any more. */
  paidOut: number
  billM: number
  nextComing: number
  events: Happening[]
  clearAt: number
  over: boolean
}

export const secondsOf = (e: Escape): number => e.tick / CONTROL_TICKS
/** How much of a sight or a sound is left in this weather. */
export const weather = (e: Escape): number => (e.case.rain ? SENSES.rain : 1)
/** Out and about: not asleep, not on its way home behind the keepers, not over. */
export const loose = (b: Beast): boolean => b.fate === null && b.mood !== 'asleep' && b.mood !== 'follow'
export const armed = (u: Unit): boolean => u.men > u.down
/** Nobody of ours can be sent any more, nor is anybody on the way. */
export const nobodyLeft = (e: Pick<Escape, 'units'>): boolean => e.units.every((u) => !armed(u) || (u.grounded && u.comesAt <= 0))
export const onFoot = (u: Unit): boolean => u.kind !== 'helicopter' && (u.mode === 'stand' || u.mode === 'walk' || u.mode === 'down' || u.mode === 'load' || (u.mode === 'lead' && u.beast >= 0))
export const inAir = (u: Unit): boolean => u.mode === 'fly' || u.mode === 'back'
/** The share of a look within which he is seen: less for one who hides or does not move. */
export const showsAs = (g: Guest): number => (g.mood === 'freeze' ? GUESTS.still : g.mood === 'hide' && !g.way.length ? GUESTS.hidden : 1)
export const about = (g: Guest): boolean => g.mood !== 'safe' && g.mood !== 'hurt'

export const between = (rng: Rng, [low, high]: readonly [number, number]): number => low + (high - low) * rng.next()

/** Metres of the trees they lie in that men look out of (ground.ts `clear`). */
export const LOOKS_OUT = 18
/** Whether `who`, at `from`, sees `to` within `metres` in this weather. Someone standing in trees is seen from close by only. */
export function sees(e: Escape, from: Spot, to: Spot, metres: number, own = 0): boolean {
  return far(from, to) <= metres * weather(e) && clear(e.ground, from, to, own)
}

/** A sound: drawn as a ring, and in the head of every animal it reaches (minds.ts hears it). */
export const makeNoise = (e: Escape, noise: NoiseKind, at: Spot, by: number, hears: (b: Beast, heard: Heard, metres: number) => void): void => {
  const metres = NOISE[noise].metres * (noise === 'rotor' ? 1 : weather(e))
  e.events.push({ kind: 'noise', noise, at, metres, by })
  for (const b of e.beasts) {
    if (!loose(b)) continue
    const d = far(b.at, at)
    if (d <= metres) hears(b, { at, tick: e.tick, kind: noise, by, weight: 1 - d / metres }, d)
  }
}

/** Moves an animal `metres` a second toward `goal`, by ways of its own; true once there. */
export function goTo(e: Escape, b: Beast, goal: Spot, speed: number, who: Walker, near = 2, shun: readonly Shun[] = [], own = -1): boolean {
  if (far(b.at, goal) <= near) {
    b.pace = 0
    return true
  }
  if (b.wayFor === null || far(b.wayFor, goal) > 7 || e.tick - b.wayAt > 25 || b.way.length === 0) {
    b.way = wayTo(e.ground, who, b.at, goal, own, shun)
    b.wayFor = goal
    b.wayAt = e.tick
    if (b.way.length === 0) { b.pace = 0; return true }
  }
  const from = b.at
  const drugged = b.downAt >= 0 ? Math.max(0.25, (b.downAt - e.tick) / 45) : b.wild.large ? powInt(GRAZER.drugged, b.darts) : 1
  const pace = speed * paceOn(e.ground, who, b.at) * drugged
  b.at = along(b.at, b.way, pace / CONTROL_TICKS)
  const d = far(from, b.at)
  b.pace = d * CONTROL_TICKS
  if (d > 1e-6) b.face = { x: (b.at.x - from.x) / d, y: (b.at.y - from.y) / d }
  return far(b.at, goal) <= near || b.way.length === 0
}
export const turnTo = (b: { at: Spot; face: Spot }, to: Spot): void => {
  const d = far(b.at, to)
  if (d > 0.01) b.face = { x: (to.x - b.at.x) / d, y: (to.y - b.at.y) / d }
}

