/**
 * The ten with something of their own to do as the plan draws them (13 "People", R443; core/running/folk.ts says who is about and where): each goes through a small scene of his own, over and over, long enough
 * to watch. Who has nothing yet does it badly, for want of something; at what was built for him he does it well. When that comes to stand, or goes, he walks there before the player's eyes. No mark, no tip, no
 * line at the foot of the page. For the zoo and an area of the island alike, metres of its ground. No page in it.
 */
import { CAMP_DAY } from '../../assets/looks/brochure/assets/camp.day.ts'
import { LOOSE } from '../../assets/looks/brochure/assets/folk.prop.ts'
import { CAMPERS, type Camper } from '../../assets/looks/brochure/assets/person.camp.ts'
import { folkHand } from '../../assets/looks/brochure/folk/index.ts'
import { FOLK_FIGURES, FOLK_PROPS, type FolkFigure, type FolkProp } from '../../assets/looks/brochure/folk/seam.ts'
import { FACING, PLAY_SHAPE } from '../../assets/looks/brochure/garden/index.ts'
import { guestScale } from '../../assets/looks/brochure/guests.ts'
import type { AssetName, ClipName } from '../../contract/asset-names.ts'
import type { EntityView, SoundCue } from '../../contract/view.ts'
import { CAMP_SOUND, campCount, phraseSeconds } from '../../core/data/campSound.ts'
import { isFolkThing, type Folk } from '../../core/data/folk.ts'
import { wayOnFoot } from '../../core/frontback/onFoot.ts'
import type { FbPark, FbPiece } from '../../core/frontback/park.ts'
import { middleOf } from '../../core/frontback/pieces.ts'
import type { FolkOut } from '../../core/running/folk.ts'
import { afar } from '../builder/afar.ts'
import { swayKey, type PlayNow } from '../builder/playParts.ts'

/** They face whoever looks at them, as what is on the page does. */
const TO_VIEW = Math.PI / 4
/** Metres a second he goes on foot, as everybody of the park's does; and running, when an animal is out. */
const GOES = 13, RUNS = 24
/** Pixels round him that are him, at the most, and how high he has to be on the page to be pressed at all. */
const PICK = 26, TALL = 11
/** Seconds he looks up who is pressed. */
const LOOKS = 2.6

export interface At { readonly x: number; readonly z: number }
/** In a scene's own frame, metres of life size: to the right on the page and toward whoever looks, or a thing's own frame; `turn` from the way to the player, or from the thing's front. */
interface Pose extends At { readonly turn: number; readonly clip: ClipName; readonly y?: number }
interface Actor extends Pose { readonly fig: Camper | FolkFigure; /** On a swing: how far his feet are under the place and before it, metres of his own size, and how far he is over, radians. */ readonly below?: number; readonly ahead?: number; readonly tilt?: number }
interface Thing extends At { readonly key: string; readonly asset: AssetName; readonly variant: number; readonly y?: number; readonly turn?: number; readonly tilt?: number; readonly roll?: number; readonly clip?: ClipName; readonly large?: number }
interface Scene { readonly people: readonly Actor[]; readonly things: readonly Thing[] }

const camp = (key: string, variant: number, at: At & Partial<Thing>): Thing => ({ key, asset: 'camp.day', variant, clip: 'on', ...at })
/** A little over their size: from far they and what he does with them are what no other guest has. */
const prop = (what: FolkProp, at: At & Partial<Thing>): Thing => ({ key: what, asset: 'folk.prop', variant: FOLK_PROPS.indexOf(what), clip: 'on', large: 1.3, ...at })

// ---------------------------------------------------------------- what they do, part after part

/** So many seconds of it: in one place, or on the way `to` another. */
interface Step extends Pose { readonly s: number; readonly to?: At }
/** What he does `t` seconds after he came, over and over; which part it is, and how far that has got, 0 to 1. */
function doing(steps: readonly Step[], t: number): { readonly pose: Pose; readonly part: number; readonly far: number } {
  let left = t % steps.reduce((n, s) => n + s.s, 0)
  for (const [part, step] of steps.entries()) {
    if (left < step.s) {
      const far = left / step.s, { to } = step
      return { part, far, pose: to ? { x: step.x + (to.x - step.x) * far, z: step.z + (to.z - step.z) * far, turn: Math.atan2(to.x - step.x, to.z - step.z), clip: step.clip } : step }
    }
    left -= step.s
  }
  return { part: 0, far: 0, pose: steps[0]! }
}
const at = (s: number, clip: ClipName, p: At, turn: number): Step => ({ s, clip, ...p, turn })
const goes = (s: number, from: At, to: At): Step => ({ s, clip: 'walk', ...from, turn: 0, to })

/** The painter at his easel in the wind: it takes the sheet, he goes after it and pins it up again. */
const BRUSH = { x: -0.82, z: 0.42 }, BACK = { x: -1.25, z: 1.1 }, FELL = { x: 2.6, z: 1.7 }
const PAINTS: readonly Step[] = [
  at(7, 'paint', BRUSH, 1.95), goes(0.7, BRUSH, BACK), at(2.4, 'idle', BACK, 2.3), goes(0.7, BACK, BRUSH), at(4, 'paint', BRUSH, 1.95),
  at(0.8, 'idle', BRUSH, 1.2), goes(2, BRUSH, FELL), at(1.3, 'interact', FELL, 0.5), goes(2.2, FELL, BRUSH), at(1.5, 'interact', BRUSH, 1.95),
]
const GUST = 5
/** Where the sheet is while it is off the easel; null: it is on it. */
function sheetAt(part: number, far: number): (At & { readonly y: number; readonly tilt: number; readonly turn: number }) | null {
  if (part < GUST || part > GUST + 4) return null
  const fell = { x: FELL.x + 0.35, z: FELL.z + 0.4, y: 0.04, tilt: -Math.PI / 2, turn: 0.4 }
  const fly = part === GUST ? far * 0.45 : part === GUST + 1 ? 0.45 + far * 0.9 : 1
  if (fly < 1) return { x: 0.1 + (fell.x - 0.1) * fly, z: 0.06 + (fell.z - 0.06) * fly, y: 1.52 * (1 - fly) + 1.3 * Math.sin(fly * Math.PI), tilt: -Math.PI / 2 * fly + 0.9 * Math.sin(fly * 9), turn: fly * 5 }
  // Off the ground with his hands, and back in them.
  if (part === GUST + 2) return far < 0.6 ? fell : { ...fell, y: (far - 0.6) * 2.4, tilt: -0.6 }
  const { pose } = doing(PAINTS.slice(part, part + 1), far * PAINTS[part]!.s * 0.999)
  return { x: pose.x + Math.sin(pose.turn) * 0.42, z: pose.z + Math.cos(pose.turn) * 0.42, y: 1.35, tilt: 0.1, turn: pose.turn }
}

const HERE = { x: 0, z: 0 }, ASIDE = { x: -1.5, z: 0.5 }, RUG = { x: 0.85, z: 0.75 }
/** She looks for the moon by day: here, from a step aside, and in the book. */
const GAZES: readonly Step[] = [at(9, 'gaze', HERE, 0.5), goes(1.4, HERE, ASIDE), at(6.5, 'gaze', ASIDE, -0.5), goes(2, ASIDE, RUG), at(2.8, 'interact', RUG, 1.3), goes(0.9, RUG, HERE)]

const RUNUP = { x: 3.4, z: 1.2 }
/** The kite pulls, comes down, and he runs with it till it is up again. */
const FLIES: readonly Step[] = [at(8, 'fly', HERE, 1.1), at(1.5, 'fly', HERE, 0.9), at(1.6, 'idle', HERE, 0.6), { ...goes(1.7, HERE, RUNUP), clip: 'run' }, at(4.5, 'fly', RUNUP, -1.6), goes(3, RUNUP, HERE)]
const STOVE = { x: -0.1, z: 0.35 }, STOOL = { x: -0.75, z: 0 }
/** One match after another. */
const LIGHTS: readonly Step[] = [at(7, 'strike', STOVE, 1.2), at(1.6, 'idle', STOVE, 0.6), at(6.6, 'strike', STOVE, 1.2), goes(0.8, STOVE, STOOL), at(5, 'sit', STOOL, 0.9), goes(0.8, STOOL, STOVE)]
/** He leads a band that is not there, turns the page, and goes on. */
const LEADS: readonly Step[] = [at(9.6, 'conduct', HERE, -0.95), at(1.7, 'interact', HERE, -0.95), at(7.2, 'conduct', HERE, -0.95), at(2.2, 'idle', HERE, -0.2)]
const TURNS = { x: -2.6, z: 0.9 }
const WRITES: readonly Step[] = [at(5.7, 'write', HERE, 0.5), goes(2.3, HERE, TURNS), at(3.8, 'write', TURNS, 0.2), at(1.2, 'idle', TURNS, 1.2), goes(2.3, TURNS, HERE)]
const BED = { x: 0, z: 0.35 }, OFF = { x: -7.5, z: 1.4 }
/** One can for all of the bed, and back for the next: a long way. */
const CARRIES: readonly Step[] = [at(7.2, 'water', BED, 1.5), at(1, 'idle', BED, 1.2), goes(5.4, BED, OFF), at(1.4, 'idle', OFF, 1.4), goes(6.4, OFF, BED)]
const LEE = { x: 0.35, z: 0.75 }
/** To one side of his pack and to the other: the wind comes round both. */
const RESTS: readonly Step[] = [at(3.4, 'idle', HERE, 0.4), at(4.2, 'gaze', HERE, 0.7), goes(0.9, HERE, LEE), at(2, 'interact', LEE, 1.9), at(3.6, 'idle', LEE, 0.2), goes(0.9, LEE, HERE)]
/** He has it, lets go, and it is down again. */
const LETGO = { x: -0.45, z: -0.45 }
const HOLDS: readonly Step[] = [at(8, 'steady', HERE, 0.75), goes(0.6, HERE, LETGO), at(2.1, 'idle', LETGO, 0.75), goes(0.6, LETGO, HERE), at(1.5, 'interact', HERE, 0.75), at(4, 'steady', HERE, 0.75)]

/** Before anything is built for him. */
const BEFORE: Readonly<Record<Folk, (t: number, out: FolkOut) => Scene>> = {
  painter(t, { nth }) {
    const { pose, part, far } = doing(PAINTS, t), sheet = sheetAt(part, far), stage = Math.min(3, nth)
    return { people: [{ fig: 'painter', ...pose }], things: sheet ? [{ key: 'easel', asset: 'folk.prop', variant: LOOSE.easel, x: 0.1, z: 0 }, { key: 'sheet', asset: 'folk.prop', variant: LOOSE.sheet + stage, ...sheet }] : [camp('easel', CAMP_DAY.easel + stage, { x: 0.1, z: 0 })] }
  },
  gazer: (t) => ({ people: [{ fig: 'gazer', ...doing(GAZES, t).pose }], things: [prop('chart', { x: 1.75, z: 0.55, turn: 0.4 })] }),
  flyer(t) {
    const { pose, part, far } = doing(FLIES, t), down = [0, far * far, 1, 1 - far * 0.55, 0.45 * (1 - far) ** 2, 0][part]!
    return { people: [{ fig: 'child', ...pose }, { fig: 'coat', x: -1.5, z: -0.5, turn: 0.9, clip: 'hold' }], things: [camp('kite', CAMP_DAY.kite, { x: pose.x + 0.2, z: pose.z + 0.1, y: 0.78, roll: -down * 1.32 + 0.1 * Math.sin(t * 2.3) * (1 - down) })] }
  },
  small(t) {
    // Round and round, hand in hand, till his arms have had enough; and she would like to go again.
    const s = t % 15, goes_ = Math.min(s, 9.5), a = 0.4 + 0.62 * goes_ + 0.05 * goes_ * goes_, d = 0.332, rests = s >= 9.5
    const [x, z] = [Math.sin(a), Math.cos(a)]
    return { people: [
      { fig: 'minder', x: -x * d, z: -z * d, turn: rests ? 0.4 : a, clip: rests ? 'idle' : 'swings' },
      { fig: 'small', x: x * d * (rests ? 2.2 : 1), z: z * d * (rests ? 2.2 : 1), turn: a + Math.PI, clip: rests ? 'fly' : 'swung' },
    ], things: [] }
  },
  camper: (t) => ({ people: [{ fig: 'him', ...doing(LIGHTS, t).pose }], things: [prop('stove', { x: 0.45, z: 0.55 }), camp('stool', CAMP_DAY.stool, { x: -0.75, z: -0.04, turn: 0.9 })] }),
  bandmaster: (t) => ({ people: [{ fig: 'bandmaster', ...doing(LEADS, t).pose }], things: [prop('stand', { x: -0.8, z: 0.55, turn: -0.95 })] }),
  reporter: (t) => ({ people: [{ fig: 'reporter', ...doing(WRITES, t).pose }], things: [prop('case', { x: 1, z: -0.55, turn: 0.3 })] }),
  gardener: (t) => ({ people: [{ fig: 'gardener', ...doing(CARRIES, t).pose }], things: [prop('patch', { x: 0.75, z: 0.35 })] }),
  walker: (t) => ({ people: [{ fig: 'walker', ...doing(RESTS, t).pose }], things: [prop('pack', { x: 1, z: 0.1, turn: 0.2 })] }),
  postman(t) {
    const { pose, part, far } = doing(HOLDS, t), lies = [0, 0, Math.min(1, far * 3) ** 2, 1, 1 - far, 0][part]!, turn = 0.75
    return { people: [{ fig: 'postman', ...pose }], things: [{ key: 'bicycle', asset: 'folk.prop', variant: LOOSE.bicycle, x: Math.sin(turn) * 0.58, z: Math.cos(turn) * 0.58, turn: turn + Math.PI, tilt: lies * 1.35, large: 1.17 }] }
  },
}

interface Part { readonly s: number; readonly clip: ClipName; readonly back?: number; readonly turn?: number }
/** At his thing: from his own place on it (folk/seam.ts `places`), so many metres back from what he works at, and there again. */
const THERE: Readonly<Partial<Record<Folk, readonly Part[]>>> = {
  painter: [{ s: 9, clip: 'paint' }, { s: 4, clip: 'idle', back: 0.9 }, { s: 6, clip: 'paint' }, { s: 2.6, clip: 'idle', back: 0.5 }],
  gazer: [{ s: 13, clip: 'peer' }, { s: 4.5, clip: 'gaze', back: 0.35 }],
  bandmaster: [{ s: 14.4, clip: 'conduct' }, { s: 2.4, clip: 'idle', turn: Math.PI }, { s: 9.6, clip: 'conduct' }],
  reporter: [{ s: 12.4, clip: 'phone' }, { s: 3.8, clip: 'write' }],
  gardener: [{ s: 7.2, clip: 'water' }, { s: 2, clip: 'interact', turn: 1.4 }, { s: 1.4, clip: 'idle' }, { s: 7.2, clip: 'water', turn: 2.6 }],
  postman: [{ s: 4, clip: 'steady' }, { s: 2.6, clip: 'interact' }, { s: 5, clip: 'idle', turn: 1.2 }],
}
const FIGURE: Readonly<Record<Folk, Camper | FolkFigure>> = { painter: 'painter', gazer: 'gazer', flyer: 'child', small: 'minder', camper: 'him', bandmaster: 'bandmaster', reporter: 'reporter', gardener: 'gardener', walker: 'walker', postman: 'postman' }
/** Who comes along, and which place there is that one's. */
const ALONG: Readonly<Partial<Record<Folk, { readonly fig: Camper | FolkFigure; readonly place: number }>>> = { flyer: { fig: 'coat', place: 2 }, camper: { fig: 'her', place: 1 } }
/** Before the bandstand two dance round each other: seconds of a turn, how far each is from the middle, and where that is, metres of the thing's own frame. */
const DANCE = { round: 13, apart: 0.36, z: 7.2 } as const
/** The small girl's swing: seconds to and fro, how far it goes when it goes highest, and seconds till then. */
const SWINGS = { beat: 2.1, most: 0.6, grows: 9 } as const
/** Her hip over her feet as she sits, metres (staff.ts sits a figure so high). */
const HIP = 0.53 * folkHand.kits.small.size[1]

/** From the reporter's feet to where the receiver's cord comes in, metres of her own size, in the frame of the box. */
const EAR = [0.067, 1.7, -0.13] as const
/** Which seat of a swing is hers: one no family's child has just now; null: she waits. */
const seatFree = (taken: readonly boolean[]): number | null => (!taken[1] ? 1 : !taken[0] ? 0 : null)
const swayAt = (t: number): number => SWINGS.most * Math.min(1, 0.25 + t / SWINGS.grows) * Math.sin((2 * Math.PI * t) / SWINGS.beat)

/** Everybody of his at his thing, he first. `taken`: the seats of a swing that families have. */
function allThere(who: Folk, piece: FbPiece, t: number, taken: readonly boolean[]): readonly Actor[] {
  if (piece.kind === 'swing') {
    const { bar, rope, seats } = PLAY_SHAPE.swing, k = seatFree(taken)
    if (k === null) return [{ fig: 'minder', x: 0.9, z: 3.6, turn: Math.PI + 0.3, clip: 'idle' }, { fig: 'small', x: 0, z: 3.4, turn: Math.PI, clip: 'fly' }]
    const a = swayAt(t), down = HIP * Math.sin(a) - 0.06
    return [{ fig: 'minder', x: seats[k]!, z: -2.6, turn: 0, clip: 'swings' }, { fig: 'small', x: seats[k]!, z: rope * Math.sin(a), y: bar - rope * Math.cos(a), below: HIP * Math.cos(a) - 0.05, ahead: down, turn: 0, tilt: a, clip: 'ropes' }]
  }
  const he = there(who, piece, t), along = ALONG[who], place = along && isFolkThing(piece.kind) ? folkHand.places[piece.kind][along.place] : undefined
  if (along && place) return [he, { fig: along.fig, x: place.x, y: place.y, z: place.z, turn: place.facing, clip: place.clip }]
  if (who !== 'bandmaster') return [he]
  const a = (t / DANCE.round) * 2 * Math.PI, dx = Math.sin(a) * DANCE.apart, dz = Math.cos(a) * DANCE.apart
  return [he, { fig: 'leads', x: -dx, z: DANCE.z - dz, turn: a, clip: 'dance' }, { fig: 'follows', x: dx, z: DANCE.z + dz, turn: a + Math.PI, clip: 'dance' }]
}

/** Seconds of a step back or forth. */
const STEPS = 0.8
function there(who: Folk, piece: FbPiece, t: number): Actor {
  const place = isFolkThing(piece.kind) ? folkHand.places[piece.kind][0]! : { x: 0, y: 0, z: 0, facing: 0, clip: 'idle' as const }, parts: readonly Part[] = THERE[who] ?? [{ s: 10, clip: place.clip }]
  let left = t % parts.reduce((n, p) => n + p.s, 0), i = 0
  while (left >= parts[i]!.s) left -= parts[i++]!.s
  const part = parts[i]!, was = parts[(i + parts.length - 1) % parts.length]!, k = Math.min(1, left / STEPS), back = (was.back ?? 0) + ((part.back ?? 0) - (was.back ?? 0)) * k
  return { fig: FIGURE[who], x: place.x - Math.sin(place.facing) * back, y: place.y, z: place.z - Math.cos(place.facing) * back, turn: place.facing + (part.turn ?? 0), clip: k < 1 && part.back !== was.back ? 'walk' : part.clip }
}

// ---------------------------------------------------------------- the people of a frame

/** What there is of a ground in the frame. */
export interface FolkNow {
  /** The zoo or an area. */
  readonly on: string
  readonly site: FbPark
  /** Those about on it, and on the island no others. */
  readonly out: readonly FolkOut[]
  /** An animal is out: they run, and are gone. */
  readonly run: boolean
  /** The gate: where they come from and go to. */
  readonly gate: At
  /** The seats of a swing that children of families have just now. */
  readonly seats?: (piece: FbPiece) => readonly boolean[]
}
interface Man { readonly who: Folk; out: FolkOut; x: number; z: number; way: At[]; to: string; /** Seconds since he came to where he is. */ for: number; facing: number; leaves: boolean }

export interface FolkShow {
  /** `g`: what is in view, null: none of it; `life`: seconds its day went on, `seconds` of the player's; `on`: whether a place is on the page. */
  frame(g: FolkNow | null, life: number, seconds: number, half: number, on: (x: number, z: number) => boolean): void
  views(): readonly EntityView[]
  /** Who is under a point of the page. */
  under(p: { readonly x: number; readonly y: number }, page: (x: number, z: number, y: number) => { readonly x: number; readonly y: number } | null): Folk | null
  /** He is pressed, and looks up. */
  looksUp(who: Folk): void
  /** One that is about now, and where he is. */
  find(who: Folk): { readonly out: FolkOut; readonly x: number; readonly z: number; readonly tall: number } | null
  /** The pieces somebody of them is at just now, and the places there that are theirs (folk/seam.ts `places`). */
  has(): ReadonlyMap<number, readonly number[]>
  /** What the children of the garden have set going (playParts.ts), and the small girl on her swing with them. */
  swings(play: PlayNow): PlayNow
  /** What begins to be heard of them in this frame, for a view on this place of the ground, from close by alone and low: the waltz off the bandstand's record, the kettle over the fire. */
  heard(view: At, half: number): readonly SoundCue[]
  /** Where each is, for whoever plays the page by script. */
  where(): readonly { readonly who: Folk; readonly x: number; readonly z: number; readonly walks: boolean; readonly at: string | null }[]
}

const goalOf = (o: FolkOut): string => (o.piece ? `piece:${o.piece.id}:${o.piece.spot}:${o.piece.turn}` : `grass:${Math.round(o.at.x)}:${Math.round(o.at.z)}`)

export function createFolkShow(): FolkShow {
  const men = new Map<Folk, Man>()
  let ground = '', size = 1, large = 1, clock = 0, before = 0, looks: { readonly who: Folk; for: number } | null = null
  /** A place of a piece's own frame on the ground, as large as it is drawn. */
  const over = (p: FbPiece, a: At): At => { const m = middleOf(p), f = FACING[p.turn], c = Math.cos(f), s = Math.sin(f); return { x: m.x + (a.x * c + a.z * s) * large, z: m.z + (a.z * c - a.x * s) * large } }
  const c = Math.cos(TO_VIEW), s = Math.sin(TO_VIEW)
  const onGrass = (o: FolkOut, a: At): At => ({ x: o.at.x + (a.x * c + a.z * s) * size, z: o.at.z + (a.z * c - a.x * s) * size })
  /** Where he goes to be there: at his place on the thing, or the middle of what he has on the grass. */
  const goal = (o: FolkOut): At => (o.piece ? over(o.piece, there(o.who, o.piece, 0)) : onGrass(o, HERE))
  const figure = (key: string, fig: Camper | FolkFigure, p: At & { readonly y: number }, facing: number, clip: ClipName, time: number): EntityView => {
    const old = CAMPERS.indexOf(fig as Camper)
    return { key, asset: old >= 0 ? 'person.camp' : 'person.folk', variant: old >= 0 ? old : FOLK_FIGURES.indexOf(fig as FolkFigure), at: { x: p.x, y: 0.12 + p.y, z: p.z }, facing, clip, clipTime: time, scale: size, length: null, tint: 'none' }
  }
  let seats: NonNullable<FolkNow['seats']> = () => []
  const sceneOf = (m: Man): Scene => (m.out.piece ? { people: allThere(m.who, m.out.piece, m.for, m.out.piece.kind === 'swing' ? seats(m.out.piece) : []), things: [] } : BEFORE[m.who](m.for, m.out))
  /** Where he is drawn now, his feet so high. */
  const hereIs = (m: Man): At & { readonly y: number } => {
    if (m.way.length) return { x: m.x, z: m.z, y: 0 }
    const p = sceneOf(m).people[0]!
    return { ...(m.out.piece ? over(m.out.piece, p) : onGrass(m.out, p)), y: (p.y ?? 0) * large }
  }
  return {
    frame(g, life, seconds, half, on) {
      size = guestScale(half)
      large = afar(half)
      before = clock
      // What they do goes by the player's own seconds, at any speed of the calendar: a kite that pulls three times as fast is no kite.
      clock += life > 0 ? seconds : 0
      if (!g) { men.clear(); ground = ''; return }
      seats = g.seats ?? (() => [])
      const opens = g.on !== ground
      if (opens) { men.clear(); ground = g.on }
      for (const [who, m] of men) if (g.run || !g.out.some((o) => o.who === who)) m.leaves = true; else m.leaves = false
      if (!g.run) for (const o of g.out) {
        const m = men.get(o.who), to = goal(o)
        if (m) { m.out = o; continue }
        // Before the player's eyes he comes in at the gate; else he is there.
        const from = opens || !on(to.x, to.z) ? to : g.gate
        men.set(o.who, { who: o.who, out: o, ...from, way: [], to: from === to ? goalOf(o) : '', for: o.who.length * 3, facing: TO_VIEW, leaves: false })
      }
      for (const [who, m] of men) {
        const to = m.leaves ? g.gate : goal(m.out), key = m.leaves ? 'gate' : goalOf(m.out)
        if (m.to !== key) { m.to = key; m.way = [...(wayOnFoot(g.site, m, to) ?? [to])].map(({ x, z }) => ({ x, z })) }
        if (!on(m.x, m.z) && (m.leaves || !on(to.x, to.z))) { Object.assign(m, to); m.way = [] }
        let left = (m.leaves && g.run ? RUNS : GOES) * life
        if (!m.way.length) { if (m.leaves) men.delete(who); else m.for += life > 0 ? seconds : 0; continue }
        m.for = 0
        while (m.way.length && left > 0) {
          const next = m.way[0]!, d = Math.hypot(next.x - m.x, next.z - m.z)
          if (d > 0.05) m.facing = Math.atan2(next.x - m.x, next.z - m.z)
          if (d <= left) { m.x = next.x; m.z = next.z; m.way.shift(); left -= d } else { m.x += ((next.x - m.x) / d) * left; m.z += ((next.z - m.z) / d) * left; left = 0 }
        }
      }
      if (looks && ((looks.for += seconds) > LOOKS || !men.has(looks.who))) looks = null
    },
    views() {
      const out: EntityView[] = []
      for (const m of men.values()) {
        const key = `folk:${m.who}`, { piece } = m.out
        if (m.way.length) {
          // Up the steps of what was built for him, over the last metres.
          const place = piece && !m.leaves ? there(m.who, piece, 0) : null, off = place ? Math.hypot(m.way.at(-1)!.x - m.x, m.way.at(-1)!.z - m.z) : 0
          const up = place && m.way.length === 1 ? (place.y ?? 0) * large * Math.min(1, Math.max(0, 1 - (off - 1) / 2.5)) : 0
          out.push(figure(key, FIGURE[m.who], { x: m.x, y: up, z: m.z }, m.facing, m.leaves ? 'run' : 'walk', clock))
          if (m.who === 'small') out.push(figure(`${key}:small`, 'small', { x: m.x + Math.cos(m.facing) * 0.8 * size, y: 0, z: m.z - Math.sin(m.facing) * 0.8 * size }, m.facing, m.leaves ? 'run' : 'walk', clock * 1.5))
          continue
        }
        const { people, things } = sceneOf(m), up = looks?.who === m.who
        people.forEach((p, i) => {
          const spot = piece ? over(piece, p) : onGrass(m.out, p), front = piece ? FACING[piece.turn] : TO_VIEW
          const turned = up && i === 0 && p.clip !== 'walk'
          const f = front + p.turn, ahead = (p.ahead ?? 0) * size, stands = { x: spot.x + Math.sin(f) * ahead, z: spot.z + Math.cos(f) * ahead, y: (p.y ?? 0) * large - (p.below ?? 0) * size }
          const one = figure(i ? `${key}:${p.fig}` : key, p.fig, stands, turned ? TO_VIEW : f, turned && p.clip !== 'sit' ? 'idle' : p.clip, p.clip === 'swung' || p.clip === 'swings' ? clock : p.clip === 'ropes' ? m.for : clock + i * 1.3)
          out.push(p.tilt === undefined ? one : { ...one, tilt: p.tilt })
          // The receiver at the reporter's ear, where her pose has that hand.
          if (one.clip === 'phone') { const [x, y, z] = EAR; out.push({ ...one, key: `${key}:receiver`, asset: 'folk.prop', variant: LOOSE.receiver, clip: 'on', facing: front, at: { x: one.at.x + (x * Math.cos(front) + z * Math.sin(front)) * size, y: one.at.y + y * size, z: one.at.z + (z * Math.cos(front) - x * Math.sin(front)) * size } }) }
        })
        for (const t of things) {
          const spot = onGrass(m.out, t)
          out.push({ key: `${key}:${t.key}`, asset: t.asset, variant: t.variant, at: { x: spot.x, y: 0.12 + (t.y ?? 0) * size, z: spot.z }, facing: TO_VIEW + (t.turn ?? 0), ...(t.tilt === undefined ? {} : { tilt: t.tilt }), ...(t.roll === undefined ? {} : { roll: t.roll }), clip: t.clip ?? null, clipTime: clock, scale: size * (t.large ?? 1), length: null, tint: 'none' })
        }
      }
      return out
    },
    under(p, page) {
      let best: Folk | null = null, near = PICK
      for (const m of men.values()) {
        const here = hereIs(m)
        const foot = page(here.x, here.z, here.y), head = page(here.x, here.z, here.y + 1.75 * size)
        if (!foot || !head) continue
        const high = Math.hypot(head.x - foot.x, head.y - foot.y), d = Math.hypot(p.x - (foot.x + head.x) / 2, p.y - (foot.y + head.y) / 2)
        if (high >= TALL && d < Math.min(near, high * (m.way.length ? 1.1 : 0.7))) { near = d; best = m.who }
      }
      return best
    },
    looksUp(who) { looks = { who, for: 0 } },
    find(who) { const m = men.get(who); return m && !m.leaves ? { out: m.out, ...hereIs(m), tall: 1.75 * size } : null },
    has: () => new Map([...men.values()].flatMap((m) => (m.out.piece && !m.leaves ? [[m.out.piece.id, ALONG[m.who] ? [0, ALONG[m.who]!.place] : [0]] as const] : []))),
    swings(play) {
      const m = men.get('small'), piece = m?.out.piece, k = m && !m.way.length && piece?.kind === 'swing' ? seatFree(seats(piece)) : null
      if (!m || !piece || k === null) return play
      const at = swayKey(middleOf(piece)), was = play.sways.get(at) ?? [0, 0]
      return { ...play, sways: new Map([...play.sways, [at, was.map((a, i) => (i === k ? swayAt(m.for) : a))]]) }
    },
    heard(view, half) {
      const { halfM, off, volume: [low, loud] } = CAMP_SOUND.near
      return [...men.values()].flatMap((m): SoundCue[] => {
        const { piece } = m.out, kettle = piece?.kind === 'fireplace'
        if (!piece || m.way.length || (!kettle && piece.kind !== 'bandstand')) return []
        const at = middleOf(piece), near = Math.min(1 - half / halfM, 1 - Math.hypot(at.x - view.x, at.z - view.z) / (half * off)), every = kettle ? CAMP_SOUND.kettle.every : phraseSeconds(0), n = Math.floor(clock / every)
        // Each begins with its own beat: whoever comes near in the middle of one hears the next.
        if (near <= 0 || clock === before || n === Math.floor(before / every)) return []
        const cue = { at: { x: at.x, y: 2, z: at.z }, volume: low + (loud - low) * near }
        return [kettle ? { sound: 'camp.kettle', ...cue } : { sound: 'camp.waltz', ...cue, count: campCount(0, n) }]
      })
    },
    where: () => [...men.values()].map((m) => ({ who: m.who, ...hereIs(m), walks: m.way.length > 0, at: m.out.piece && !m.way.length ? m.out.piece.kind : null })),
  }
}
