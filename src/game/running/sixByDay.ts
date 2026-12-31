/**
 * The six keepers through a month, with their things and with each other (R417). Between the rounds each is by his animal's back gate, and what is his lies by him: a lunch tin, a mouth organ, a toy
 * with one horn gone, a book with a pair of glasses on it, a patience, a drawing. They are the things that lie in the cupboards of the island's night (data/keeperChest.ts `whose`). After the first round Okafor takes
 * the tin to where Abara sits, sets it down and goes; for a part of the month two of them sit on a bench with a kettle and two mugs, in each another two; in some Dana and Lindqvist carry one bucket.
 * All of it is seen and nobody speaks of it: no mark, no tip, no line at the foot of the page. In some Lindqvist has his daughter with him.
 *
 * Each is one figure and never two: on his round he is the keeper of the lane (core/running/keepers.ts), and from there he goes where he sits on foot. Where nobody looks he is there at once.
 * For the zoo and an area of the island alike. What he says when he is pressed is core/view/carerWords.ts's. No page in it.
 */
import { KEEPER_SIX, SMALL_ONE } from '../../assets/looks/brochure/assets/person.keeper.ts'
import type { EntityView } from '../../contract/view.ts'
import { STILL_KINDS } from '../../contract/journey.ts'
import { wayOnFoot } from '../../core/frontback/onFoot.ts'
import { CHEST } from '../../core/data/keeperChest.ts'
import { PLAN_LOOK } from '../../core/data/planLook.ts'
import { RUN_KEEPERS } from '../../core/data/running.ts'
import { ROSTER } from '../../core/data/risk.ts'
import { CELL_WORLD_METRES as M } from '../../core/data/scale.ts'
import { W, doorOf, isLane, penEnds, sideOf, xOf, yOf, type FbPark, type FbPen } from '../../core/frontback/park.ts'
import { yardOf } from '../../core/running/carers.ts'
import type { Run } from '../../core/running/state.ts'
import { inSight, stands } from './standing.ts'
import { laneKeeper } from './people.ts'
import { gateCell } from '../builder/backGate.ts'
import { belowViews, doorstep, fromBelow, seenThere } from '../builder/staffway.ts'
import { bridgesOf } from '../../core/frontback/bridge.ts'
import { headroom, onBoards } from '../builder/walkBridge.ts'

const [OKAFOR, , DANA, , ABARA, LINDQVIST] = [0, 1, 2, 3, 4, 5] as const
/** Shares of a month: when two of them sit on the bench; when the tin goes to Abara, and till when it stands there; when the two carry the bucket; and when Lindqvist's daughter is there. A round takes a keeper a good part of it, and so does a walk to somebody else. */
export const PARTS = { bench: [0.37, 0.8], tin: [0.22, 0.82], bucket: [0.83, 1], visit: [0.2, 0.53] } as const
/** Metres a second he goes on foot, as the keeper on his lane; metres from him at which he and the keeper of the lane are one. */
const GOES = 17, ONE = 4
/** Pixels round him that are him, at the most, and how high he has to be on the page to be pressed at all: from farther off a press is for the pen beside him. */
const PICK = 26, TALL = 13
/** Seconds what he says stands over him. */
const SAYS = 9
/** Seconds he stops for it who is pressed on his way, his face to the player; and how much quicker he goes till he has caught up with his round. */
const HALTS = 6, HURRIES = 1.6
/** The share of a month the clock goes on between two frames that is more than a frame. */
const JUMP = 0.06
/** How much larger than he is his thing is drawn: life size it is a dot. */
const THING = 2.1

export interface At { readonly x: number; readonly z: number }
interface Place extends At { readonly facing: number }
/** What stands about him: metres of a figure's own size to his left, before him and up; `turn`: from the way to the player, or as he stands where there is none; `large`: how much larger than he is. */
interface Prop { readonly key: string; readonly asset: 'keeper.day' | 'prop.still'; readonly variant: number; readonly left: number; readonly fore: number; readonly up?: number; readonly turn?: number; readonly large?: number }
type Pose = 'idle' | 'sit' | 'hold'
/** Where he is to be, how he is there, and what is about him. `bench`: he has a seat on one, to which side of its middle, in his own size. `stays`: he lets the round begin without him. */
interface Scene extends Place { readonly pose: Pose; readonly props: readonly Prop[]; readonly carries?: Prop; readonly bench?: number; readonly stays?: boolean }

/** What there is of a ground in the frame. */
export interface Ground {
  /** The zoo or an area. */
  readonly on: string
  readonly site: FbPark
  readonly seed: number
  /** Which month, and how much of it is over, 0 to 1. */
  readonly day: number
  readonly part: number
  /** Keepers on their lanes who are one of the six, where they are drawn. */
  readonly lanes: readonly { readonly who: number; readonly x: number; readonly z: number; readonly facing: number; readonly idle: boolean; /** He is on his way home from the last of his own. */ readonly homeward: boolean }[]
  /** Everything goes its usual way: nothing is out, no evening of his, and the six are not standing at the yard. */
  readonly usual: boolean
  /** Pens whose animal is not there. */
  readonly out: ReadonlySet<number>
  /** Lindqvist's daughter is there (visitAt). */
  readonly visit: boolean
  /** One of them stands somewhere else just now, by his name (carerStands.ts). */
  readonly away: string | null
}

/** The fifteen pairs, dealt so that it is not one man with each of the others in turn. */
const EACH_TWO = ROSTER.flatMap((_, a) => ROSTER.flatMap((_n, b) => (a < b ? [[a, b] as const] : []))), PAIRS = EACH_TWO.map((_, i) => EACH_TWO[(i * 4) % EACH_TWO.length]!)
/** Who sit on the bench that month. */
export const pairOn = (day: number, seed: number): readonly [number, number] => PAIRS[(((day + seed) % 15) + 15) % 15]!
/** The two carry the bucket in every third month. */
export const bucketOn = (day: number, seed: number): boolean => (day + seed) % 3 === 1
const within = (part: number, [from, to]: readonly [number, number]): boolean => part >= from && part < to
/** Lindqvist's daughter comes along for a while in every ninth month. */
export const visitAt = (day: number, seed: number, part: number): boolean => (day + seed) % 9 === 4 && within(part, PARTS.visit)
/** The house of a back gate, about the middle of its pen's edge: half as long as it is along that, how far it comes out over it to either side, and how high it is, metres (gate.keeper). */
const GATE = { along: 11, across: 8, high: 10 }, RISE = Math.tan((PLAN_LOOK.iso.pitchDegrees * Math.PI) / 180), TO_VIEW = Math.PI / 4
/** So far at most he is turned from the player while he stands by his animal, radians. */
const MOST = 1.7
/** Places looked at, from the middle of the lane before the gate: metres along it, and toward the pen. */
const TRIED = [0, 6, -6, 11, -11, 15, -15, 19, -19].flatMap((along) => [4, 0, -5, -10, -15].map((toward) => ({ along, toward }))).sort((a, b) => Math.hypot(a.along, a.toward - 4) - Math.hypot(b.along, b.toward - 4))
const placesIn = new WeakMap<FbPark, Map<number, Place>>()
/** By a pen's back gate, where the player can see him: where the pen lies toward the view the gate's own house had hidden him and all he had with him (looked at, 2026-12-27). He looks at the pen, and never quite away from the player. */
export function placeBy(site: FbPark, pen: FbPen): Place {
  const kept = placesIn.get(site) ?? new Map<number, Place>(), had = kept.get(pen.id)
  placesIn.set(site, kept)
  if (had) return had
  // Served from below, it is before the door inside the fence.
  if (fromBelow(pen)) { const at: Place = { ...doorstep(pen), facing: TO_VIEW }; kept.set(pen.id, at); return at }
  const ends = penEnds(pen), c = cellMid(ends.back >= 0 ? gateCell(site, pen) : ends.front), half = (sideOf(pen) * M) / 2, mid = { x: xOf(pen.corner) * M + half, z: yOf(pen.corner) * M + half }
  // The pen's edge is straight ahead: north, east, south or west.
  const dx = mid.x - c.x, dz = mid.z - c.z, to = Math.abs(dx) - half > Math.abs(dz) - half ? { x: Math.sign(dx), z: 0 } : { x: 0, z: Math.sign(dz) }
  const at = (p: (typeof TRIED)[number]): At => ({ x: c.x + to.x * p.toward + to.z * p.along, z: c.z + to.z * p.toward + to.x * p.along })
  const hidden = (p: (typeof TRIED)[number]): boolean => {
    for (let d = 0; d * RISE < GATE.high; d += 1.5) {
      const v = d * Math.SQRT1_2, toward = p.toward - M / 2 + (to.x + to.z) * v, along = p.along + (to.x + to.z) * v
      if (Math.abs(along) < GATE.along && Math.abs(toward) < GATE.across) return true
    }
    return false
  }
  const free = (p: (typeof TRIED)[number]): boolean => { const q = at(p); return stands(site, q.x, q.z) && inSight(site, q.x, q.z) && !hidden(p) }
  const best = at(TRIED.find(free) ?? TRIED[0]!), away = Math.atan2(mid.x - best.x, mid.z - best.z) - TO_VIEW, turn = Math.atan2(Math.sin(away), Math.cos(away))
  const out: Place = { ...best, facing: TO_VIEW + Math.max(-MOST, Math.min(MOST, turn)) }
  kept.set(pen.id, out)
  return out
}

/** What is his he has out in the first half of a month or in the other, and sometimes in both: but for Abara, who always has the cards. */
const hasOut = (who: number, { day, seed, part }: Pick<Ground, 'day' | 'seed' | 'part'>): boolean => who === ABARA || (day * 2 + who + seed + (part >= 0.5 ? 1 : 0)) % 3 !== 0

/** The one of his animals there that he is with this month. */
export function ownPen(g: Pick<Ground, 'site' | 'out' | 'day'>, who: number): FbPen | undefined {
  const his = g.site.pens.filter((p) => p.carer === who && !g.out.has(p.id))
  return his[g.day % Math.max(1, his.length)]
}
const box = (key: string, fore = 1.15, left = 0.95): Prop => ({ key: `${key}:box`, asset: 'keeper.day', variant: 1, left, fore })
const thing = (who: number, left = 0.95, fore = 1.15, up = 0.345): Prop => ({ key: `thing:${who}`, asset: 'keeper.day', variant: 10 + CHEST.whose[who]!, left, fore, up, turn: 0.3, large: THING })
const stool = (who: number): Prop => ({ key: `stool:${who}`, asset: 'keeper.day', variant: 0, left: 0, fore: -0.06 })
const BUCKET: Prop = { key: 'bucket', asset: 'keeper.day', variant: 2, left: 0.62, fore: 0.2 }
const KETTLE = STILL_KINDS.indexOf('kettle') * 2

/** By his own gate, with what is his. `tin`: the tin is there, and not on its way or by Abara's stool. */
function atGate(g: Ground, who: number, pen: FbPen, tin: boolean): Scene {
  const at = placeBy(g.site, pen)
  if (who === ABARA) return { ...at, pose: 'sit', props: [stool(who), box(`${who}`, 1.05, 0), thing(who, 0, 1.05)] }
  // On his side toward the player: on the other he would stand before it.
  const side = Math.cos(at.facing) >= Math.sin(at.facing) ? 0.95 : -0.95, his = hasOut(who, g) && (who !== OKAFOR || tin) ? [box(`${who}`, 0.35, side), thing(who, side, 0.35)] : []
  return { ...at, pose: 'idle', props: who === LINDQVIST ? [{ ...BUCKET, left: 0.1, fore: 0.85, large: 1.25 }, ...his] : his }
}
/** A seat on the bench by somebody's gate, looking the player's way. `first`: whose place it is, and who has brought it all. */
function onBench(host: Place, first: boolean, stays: boolean): Scene {
  const side = first ? 0.42 : -0.42
  return { x: host.x, z: host.z, facing: Math.PI / 4, pose: 'sit', bench: side, stays, props: first ? [
    { key: 'noon:bench', asset: 'keeper.day', variant: 3, left: -side, fore: -0.02 }, { key: 'noon:kettle', asset: 'prop.still', variant: KETTLE, left: -side, fore: 1.25, turn: 0 },
  ] : [] }
}

/** Where somebody of the six is to be now, on that ground; null: on no page, in his yard. `set`: the tin has been set down by Abara this month. */
export function sceneOf(g: Ground, who: number, set: boolean): Scene | null {
  if (!g.usual) return null
  const own = ownPen(g, who), { day, seed, part } = g
  if (g.visit && who === LINDQVIST && own) return { ...placeBy(g.site, own), pose: 'hold', props: [], stays: true }
  if (within(part, PARTS.bench)) {
    // Whose place it is waits there with the kettle and both mugs; the other comes over once he has fed his own.
    const two = pairOn(day, seed), host = two.find((w) => ownPen(g, w))
    if (two.includes(who) && host !== undefined) return onBench(placeBy(g.site, ownPen(g, host)!), who === host, part >= RUN_KEEPERS.rounds[1])
  }
  const abara = ownPen(g, ABARA)
  if (who === OKAFOR && own && abara && !set && within(part, PARTS.tin)) {
    const at = placeBy(g.site, abara), [fx, fz] = [Math.sin(at.facing), Math.cos(at.facing)]
    // He comes up from behind, and Abara does not look round.
    return { x: at.x - fx * 4.4 + fz * 2.2, z: at.z - fz * 4.4 - fx * 2.2, facing: at.facing, pose: 'idle', props: [], carries: { ...thing(OKAFOR, 0.05, 0.42, 0.72), large: 1.5 } }
  }
  if (bucketOn(day, seed) && (who === DANA || who === LINDQVIST) && within(part, PARTS.bucket)) {
    const from = ownPen(g, LINDQVIST)
    if (from) {
      const at = placeBy(g.site, from), left = who === DANA ? 1 : -1, facing = at.facing
      return { x: at.x + Math.cos(facing) * 1.35 * left, z: at.z - Math.sin(facing) * 1.35 * left, facing, pose: 'hold', props: who === LINDQVIST ? [{ ...BUCKET, left: 0.8, fore: 0.3, up: 0.12, large: 1.25 }] : [] }
    }
  }
  return own ? atGate(g, who, own, !abara || part < PARTS.tin[0] || part >= PARTS.tin[1]) : null
}

const cellUnder = (p: At): number => Math.floor(p.z / M) * W + Math.floor(p.x / M)
/** Metres a second he goes up on the boards of a bridge or down from them, wherever on its square he comes from: as if he had been there all along he jumped eleven. */
const CLIMBS = 14
interface Man extends At { x: number; z: number; facing: number; way: At[]; to: string; moves: boolean; /** He goes with the keeper of the lane. */ lane: boolean; /** He came to where he is by the staff path, and goes under a bridge; from the walk he goes over it. */ under: boolean; /** How far off his way he is drawn, up on the boards of a bridge; null: he has just come. */ up: { readonly x: number; readonly y: number; readonly z: number } | null; idle: boolean; /** He has stopped to speak. */ halts: boolean }
interface Says { readonly who: string; readonly text: string }
export interface SixByDay {
  /** `g`: what is in view, null: none of it; `life`: seconds its day went on, `seconds` of the player's; `on`: whether a place is on the page. */
  frame(g: Ground | null, life: number, seconds: number, half: number, on: (x: number, z: number) => boolean): void
  views(half: number, time: number): readonly EntityView[]
  /** Which of them is under a point of the page, by his place in ROSTER. */
  at(p: { readonly x: number; readonly y: number }, page: (x: number, z: number, y: number) => { readonly x: number; readonly y: number } | null): number | null
  /** The pen he stands by, if it is his animal's. */
  by(who: number): number | null
  /** He is pressed, and says that; or no longer. */
  speaks(who: number, says: Says | null): void
  /** Somebody else is pressed. */
  hush(): void
  says(): { readonly who: string; readonly text: string; readonly at: { readonly x: number; readonly z: number; readonly y: number } } | null
  /** Where each is, for whoever plays the page by script. */
  where(): readonly { readonly who: string; readonly x: number; readonly z: number; readonly moves: boolean }[]
}

const sizeAt = (half: number): number => Math.min(PLAN_LOOK.guestScale, Math.max(1.7, half / PLAN_LOOK.guestLifeSizeBelow))
const cellMid = (cell: number): At => ({ x: (xOf(cell) + 0.5) * M, z: (yOf(cell) + 0.5) * M })

export function createSixByDay(): SixByDay {
  const men = new Map<number, Man>()
  let ground: Ground | null = null, scenes = new Map<number, Scene>(), tall = 1.75, last = { on: '', day: -1, at: 0 }, set = false
  let talk: { readonly who: number; readonly says: Says; for: number } | null = null
  const clear = (): void => { men.clear(); scenes.clear(); talk = null }
  return {
    frame(g, life, seconds, half, on) {
      ground = g
      tall = 1.75 * sizeAt(half)
      if (!g) return clear()
      // As the page opens, comes to another ground, or the clock has been put on, everybody is where he is by then.
      const now = g.day + g.part, opens =g.on !== last.on || now < last.at || now - last.at > JUMP
      if (opens) clear()
      if (opens || g.day !== last.day) set = opens && g.part >= 0.5
      last = { on: g.on, day: g.day, at: now }
      scenes = new Map()
      // On the square of a bridge it is as it was before he came to it: one on his way along the staff path had been on its boards at once, eleven metres off.
      for (const m of men.values()) { const c = cellUnder(m); if (m.lane) m.under = true; else if (!bridgesOf(g.site).has(c)) m.under = isLane(g.site.kind[c]!) }
      for (const who of ROSTER.keys()) {
        if (ROSTER[who] === g.away) { men.delete(who); continue }
        const k = g.lanes.find((l) => l.who === who), scene = sceneOf(g, who, set), house = yardOf(g.site)
        // On his round he is on his round. Home from it he stays by his animal, if that is where he is to be.
        const round = k && (!k.homeward || !scene) && !scene?.stays ? k : undefined
        if (scene && !round) scenes.set(who, scene)
        const goal: Place | null = round ?? scene, to = round ? 'lane' : scene ? `${Math.round(scene.x)}:${Math.round(scene.z)}` : 'home'
        let m = men.get(who)
        if (!m) {
          if (!goal) continue
          // Before the player's eyes he comes from the lane he is on, or out of the yard.
          const door = house && cellMid(doorOf(house)), from: At = opens ? goal : k ?? (on(goal.x, goal.z) && door ? door : goal)
          men.set(who, (m = { x: from.x, z: from.z, facing: goal.facing, way: [], to: '', moves: false, lane: round !== undefined, under: round !== undefined, up: null, idle: true, halts: false }))
        }
        m.halts = talk?.who === who && talk.for < HALTS && (m.halts || m.moves)
        if (m.halts) { Object.assign(m, { way: [], to: '', lane: false, moves: false, facing: TO_VIEW }); continue }
        if (round) {
          const d = Math.hypot(round.x - m.x, round.z - m.z)
          if (m.lane || d < ONE || (!on(m.x, m.z) && !on(round.x, round.z))) { Object.assign(m, { x: round.x, z: round.z, facing: round.facing, way: [], to, lane: true, moves: !round.idle, idle: round.idle }); continue }
        }
        m.lane = false
        const goalAt = goal ?? (house ? cellMid(doorOf(house)) : m)
        if (m.to !== to || (round && !m.way.length)) {
          m.to = to
          m.way = [...(wayOnFoot(g.site, m, goalAt) ?? [goalAt])].map(({ x, z }) => ({ x, z }))
        }
        // The last step to a keeper who goes on himself is to where he is now.
        if (round && m.way.length) m.way[m.way.length - 1] = { x: round.x, z: round.z }
        if (!on(m.x, m.z) && !on(goalAt.x, goalAt.z)) { m.x = goalAt.x; m.z = goalAt.z; m.way = [] }
        let left = GOES * (round ? HURRIES : 1) * life
        m.moves = m.way.length > 0
        while (m.way.length && left > 0) {
          const next = m.way[0]!, d = Math.hypot(next.x - m.x, next.z - m.z)
          if (d > 0.05) m.facing = Math.atan2(next.x - m.x, next.z - m.z)
          if (d <= left) { m.x = next.x; m.z = next.z; m.way.shift(); left -= d } else { m.x += ((next.x - m.x) / d) * left; m.z += ((next.z - m.z) / d) * left; left = 0 }
        }
        if (m.way.length) continue
        m.moves = false
        if (!goal) { men.delete(who); continue }
        m.facing = goal.facing
        if (who === OKAFOR && scene?.carries) set = true
      }
      for (const m of men.values()) {
        const on = m.lane || m.under ? { x: m.x, y: 0, z: m.z } : onBoards(g.site, { x: m.x, y: 0, z: m.z }), to = { x: on.x - m.x, y: on.y, z: on.z - m.z }, was = m.up
        const far = was ? Math.hypot(to.x - was.x, to.y - was.y, to.z - was.z) : 0, k = !was || far <= CLIMBS * life ? 1 : (CLIMBS * life) / far
        m.up = k === 1 || !was ? to : { x: was.x + (to.x - was.x) * k, y: was.y + (to.y - was.y) * k, z: was.z + (to.z - was.z) * k }
      }
      if (talk) {
        talk.for += seconds
        if (talk.for >= SAYS || !men.has(talk.who)) talk = null
      }
    },
    views(half, time) {
      const g = ground, size = sizeAt(half), out: EntityView[] = []
      if (!g) return out
      const prop = (p: Prop, at: Place, carried = false): void => {
        const s = Math.sin(at.facing), c = Math.cos(at.facing), l = p.left * size, f = p.fore * size
        out.push({ key: `six:${p.key}`, asset: p.asset, variant: p.variant, at: { x: at.x + c * l + s * f, y: 0.12 + (p.up ?? 0) * size, z: at.z - s * l + c * f }, facing: p.turn === undefined ? at.facing : TO_VIEW + p.turn, clip: p.asset === 'prop.still' ? 'on' : null, clipTime: time, scale: size * (p.large ?? 1), length: null, tint: 'none', ...(carried ? { carried } : {}) })
      }
      for (const [who, m] of men) {
        const scene = scenes.get(who), there = scene !== undefined && !m.moves && !m.lane && !m.halts
        if (!seenThere(g.site, m.x, m.z)) { out.push(...belowViews(g.site, `six:${who}`, m, { variant: KEEPER_SIX + who, clip: m.moves ? 'walk' : 'idle', clipTime: time + who * 1.3 }, size)); continue }
        const aside = there ? (scene.bench ?? 0) * size : 0, at: Place ={ x: m.x + Math.cos(m.facing) * aside, z: m.z - Math.sin(m.facing) * aside, facing: m.facing }
        // Under a bridge by the staff path, and over it as the guests go.
        const low = m.lane || m.under, { x, y, z } = m.up ?? { x: 0, y: 0, z: 0 }, over = { x: at.x + x, y, z: at.z + z }
        out.push({
          key: `six:${who}`, asset: 'person.keeper', variant: KEEPER_SIX + who, at: { x: over.x, y: over.y + 0.12, z: over.z }, facing: at.facing,
          clip: there ? scene.pose : m.moves ? 'walk' : 'idle', clipTime: time + who * 1.3, scale: size * (low ? headroom(g.site, at.x, at.z, size).size ?? 1 : 1), length: null, tint: 'none',
        })
        if (there) for (const p of scene.props) prop(p, at)
        if (scene?.carries && !there) prop(scene.carries, at, true)
      }
      const l = men.get(LINDQVIST), a = men.get(ABARA), abara = ownPen(g, ABARA)
      // She stands before him with the bucket, and he has her by the hood.
      if (g.visit && g.usual && l && !l.moves && !l.lane) {
        const she: Place = { x: l.x + Math.sin(l.facing) * 0.62 * size + Math.cos(l.facing) * 0.1 * size, z: l.z + Math.cos(l.facing) * 0.62 * size - Math.sin(l.facing) * 0.1 * size, facing: l.facing }
        out.push({ key: 'six:small', asset: 'person.keeper', variant: SMALL_ONE, at: { x: she.x, y: 0.12, z: she.z }, facing: she.facing, clip: 'hold', clipTime: time * 1.4, scale: size, length: null, tint: 'none' })
        prop({ ...BUCKET, left: 0, fore: 0.34, up: 0.1, large: 0.9 }, she)
      }
      // The tin, where it was set down: by the stool, whether Abara has seen it or not.
      if (set && g.usual && abara && within(g.part, PARTS.tin)) {
        const at = a && !a.moves && !a.lane && scenes.get(ABARA)?.pose === 'sit' ? { ...a } : placeBy(g.site, abara)
        prop({ ...thing(OKAFOR, -0.85, 0.1, 0), key: 'tin' }, at)
      }
      return out
    },
    at(p, page) {
      let best: number | null = null, near = PICK
      for (const [who, m] of men) {
        if (ground && !seenThere(ground.site, m.x, m.z)) continue
        const foot = page(m.x, m.z, 0), head = page(m.x, m.z, tall)
        if (!foot || !head) continue
        const high = Math.hypot(head.x - foot.x, head.y - foot.y), d = Math.hypot(p.x - (foot.x + head.x) / 2, p.y - (foot.y + head.y) / 2)
        // Whoever walks is some way on by the time the button goes down.
        if (high >= TALL && d < Math.min(near, high * (m.moves ? 1.1 : 0.7))) { near = d; best = who }
      }
      return best
    },
    by(who) { const g = ground, m = men.get(who), pen = g && ownPen(g, who); if (!m || m.moves || m.lane || !pen) return null; const at = placeBy(g.site, pen); return Math.hypot(at.x - m.x, at.z - m.z) < 8 ? pen.id : null },
    speaks(who, says) { talk = says && men.has(who) ? { who, says, for: 0 } : null },
    hush() { talk = null },
    says() {
      const m = talk && men.get(talk.who)
      return m && talk ? { who: talk.says.who, text: `${talk.says.who}: “${talk.says.text}”`, at: { x: m.x, z: m.z, y: tall + 0.4 } } : null
    },
    where: () => [...men].map(([who, m]) => ({ who: ROSTER[who]!, x: m.x, z: m.z, moves: m.moves })),
  }
}

/** The keepers of the zoo's lanes, or an area's, who are one of the six, `frac` of a tick past the run's own. */
export const lanesOf = (run: Run, frac: number): Ground['lanes'] => run.keepers.flatMap((k) => (k.who === undefined ? [] : [{
  who: k.who, ...laneKeeper(run, k, frac), idle: run.tick < k.feedUntil, homeward: run.tick >= k.feedUntil && !k.route.some((r, i) => i > k.i && r.feeds >= 0),
}]))
