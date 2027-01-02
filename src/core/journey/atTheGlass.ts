/**
 * R430: they look for him through the glass. He sits in a car that does not go with its door pulled to (shutCar.ts), and a pair that is after him, looks for him or goes by his very door comes up to it: one goes along the
 * window with its nose on it, puts its eye to it and its claws in the door's edge; the other gets up on the bonnet and looks in from there; and after a while they have had enough, one after the other, and the last looks back.
 * Who sits still is not found, whatever they do. Where he stirs they stop and look at him, and it is well as long as he does not do it again; who turns the key, comes up with his gun, or shuts the door before their eyes is found: the
 * glass cracks, and goes, and then there is a head in it, and still the other door, or his gun. A pair that has looked in once does not fall for it a second time. Run after the animals of the tick have moved (acts/breach.ts),
 * for at the car they go where this says. One tick at a time, pure.
 */
import type { Actor, AnimalTickResult, BreachState } from '../../contract/breach.ts'
import type { GameEvent } from '../../contract/game.ts'
import type { AtGlass, JeepEvent, JeepNight } from '../../contract/journey.ts'
import type { BreachLevel } from '../../contract/level.ts'
import type { Does, PairMind } from '../../contract/prowl.ts'
import type { ActorId, Tick } from '../../contract/ids.ts'
import { lampBurns } from '../breach/handLamp.ts'
import { placeOff } from '../breach/animals/ends.ts'
import { calmed, looksAtCar, setLooking, turned } from '../breach/animals/prowl.ts'
import { roundOf, yawOf } from '../breach/animals/prowlRounds.ts'
import { noseOf } from '../data/animals.ts'
import { JEEP } from '../data/journey.ts'
import { AT_WINDOW, ON_BONNET, SCENE_BEATS as B, SCENE_SECONDS, SHUT_CAR as S, type GlassKey } from '../data/shutCar.ts'
import { TICK_HZ, TICK_SECONDS } from '../data/scale.ts'
import { PASSES } from '../data/stirs.ts'
import * as exact from '../geom/exactMath.ts'
import { add, distance, dot, scale, sub, type Spot, type Vec2 } from '../geom/vec2.ts'
import { fitOf, openNear } from '../ground/ways.ts'
import { groundAt, spotOf, topAt } from '../ground/world.ts'
import { tickOf } from '../ids.ts'
import { createRng } from '../rng.ts'
import { byMotor } from './jeepCalls.ts'
import { shutIn, startles } from './shutCar.ts'

type Hits = AnimalTickResult['hits']
const smooth = (t: number): number => { const k = Math.max(0, Math.min(1, t)); return k * k * (3 - 2 * k) }
const mix = (a: number, b: number, k: number): number => a + (b - a) * k
const since = (b: Pick<BreachState, 'tick'>, t: number): number => ((b.tick as number) - t) / TICK_HZ
const forwardOf = (yaw: number): Vec2 => ({ x: -exact.sin(yaw), z: -exact.cos(yaw) })
/** A point of the car's own frame in the world. */
const onCar = (n: Pick<JeepNight, 'at' | 'yaw'>, p: { readonly ahead: number; readonly right: number }): Vec2 => { const a = forwardOf(n.yaw); return add(add(n.at, scale(a, p.ahead)), { x: -a.z * p.right, z: a.x * p.right }) }

// ---------------------------------------------------------------- where each of them is

export interface GlassEye { readonly ahead: number; readonly right: number; readonly high: number; readonly side: -1 | 0 | 1; readonly yaw: number; readonly pitch: number }
export interface GlassPose { readonly ahead: number; readonly right: number; readonly yaw: number; readonly up: number; readonly eye?: GlassEye; readonly moves: boolean }

/** Where its eyes are as it stands there with its head up. */
const ownEye = (k: GlassKey): GlassEye => { const f = 0.95; return { ahead: k.ahead + f * exact.cos(k.yaw), right: k.right - f * exact.sin(k.yaw), high: (k.up === true ? S.bonnet : 0) + 1.55, side: 0, yaw: k.yaw, pitch: 0 } }
/** Its place on its path, `u` seconds into a scene of `SCENE_SECONDS`. */
export function poseAt(path: readonly GlassKey[], u: number): GlassPose {
  const i = path.findIndex((k) => k.t > u), b = path[i < 0 ? path.length - 1 : Math.max(1, i)]!, a = i < 0 ? b : path[Math.max(1, i) - 1]!, k = a === b ? 1 : smooth((u - a.t) / (b.t - a.t))
  const at = { ahead: mix(a.ahead, b.ahead, k), right: mix(a.right, b.right, k), yaw: mix(a.yaw, b.yaw, k), up: a.up === true && b.up === true ? 1 : b.up === true ? k : a.up === true ? 1 - k : 0, moves: exact.hypot2(a.ahead - b.ahead, a.right - b.right) > 0.25 && k > 0.02 && k < 0.98 }
  if (a.eye === undefined && b.eye === undefined) return at
  const [e, f] = [a.eye ?? ownEye(a), b.eye ?? ownEye(b)]
  return { ...at, eye: { ahead: mix(e.ahead, f.ahead, k), right: mix(e.right, f.right, k), high: mix(e.high, f.high, k), side: k < 0.5 ? e.side : f.side, yaw: mix(e.yaw, f.yaw, k), pitch: mix(e.pitch, f.pitch, k) } }
}
/** As it comes for him through the window: back a step, and at the glass; then its head is in. */
const STRIKES: readonly GlassKey[] = [
  { t: 0, ahead: -0.95, right: -2.15, yaw: -0.85 },
  { t: S.found.cracks - 0.12, ahead: -0.95, right: -2.2, yaw: -0.85, eye: { ahead: -0.35, right: -1.45, high: 1.66, side: 0, yaw: -1.1, pitch: -0.05 } },
  { t: S.found.cracks, ahead: -0.9, right: -1.95, yaw: -0.85, eye: { ahead: -0.3, right: -1.12, high: 1.56, side: 0, yaw: -1.25, pitch: 0.1 } },
  { t: S.found.breaks - 0.2, ahead: -0.95, right: -2.2, yaw: -0.85, eye: { ahead: -0.38, right: -1.5, high: 1.68, side: 0, yaw: -1.1, pitch: -0.05 } },
  { t: S.found.breaks, ahead: -0.85, right: -1.9, yaw: -0.85, eye: { ahead: -0.25, right: -1, high: 1.55, side: 0, yaw: -1.3, pitch: 0.1 } },
  { t: S.found.head, ahead: -0.8, right: -1.75, yaw: -0.85, eye: { ahead: -0.12, right: -0.88, high: 1.52, side: 0, yaw: -1.15, pitch: 0.02 } },
  { t: S.found.head + 0.7, ahead: -0.8, right: -1.72, yaw: -0.85, eye: { ahead: -0.02, right: -0.86, high: 1.6, side: -1, yaw: -0.5, pitch: 0 } },
  { t: S.found.bites - 0.15, ahead: -0.8, right: -1.72, yaw: -0.85, eye: { ahead: -0.1, right: -0.9, high: 1.6, side: 0, yaw: -1.45, pitch: 0 } },
  { t: S.found.bites, ahead: -0.75, right: -1.65, yaw: -0.85, eye: { ahead: -0.16, right: -0.72, high: 1.58, side: 0, yaw: -1.5, pitch: 0 } },
]

/** The scene's own seconds, as its paths and beats have them. */
export const sceneAt = (l: AtGlass): number => ((l.gone ?? 0) * SCENE_SECONDS) / l.lasts
/** Where one of them is at the car now and how it holds its head; null: it is not at it. `i`: 0 the one at his window, 1 the other. */
export function atCar(b: Pick<BreachState, 'tick'>, l: AtGlass, i: number): (GlassPose & { readonly gape: number; readonly stares: boolean }) | null {
  const u = sceneAt(l)
  if (l.found !== undefined) {
    const t = since(b, l.found as number)
    if (i === 0) return { ...poseAt(STRIKES, t), gape: t < S.found.cracks ? 0.1 : t < S.found.head ? 0.3 : 0.16 + 0.4 * smooth((t - S.found.bites + 0.5) / 0.35), stares: false }
    return l.gone !== undefined && u > B.up && u < B.down ? { ...poseAt(ON_BONNET, Math.min(u, 7.2)), gape: 0.05, stares: true } : null
  }
  if (l.gone === undefined || u >= (i === 0 ? B.leaves : B.off)) return null
  return { ...poseAt(i === 0 ? AT_WINDOW : ON_BONNET, u), gape: 0.03, stares: l.stares !== undefined }
}

// ---------------------------------------------------------------- who comes, and what of it

const alive = (b: Pick<BreachState, 'actors'>, l: Pick<AtGlass, 'who'>): readonly (Actor | undefined)[] => l.who.map((id) => { const a = b.actors[id as number]; return a === undefined || a.mode === 'dead' || a.pack === null ? undefined : a })
/** The two places a pair goes to, in the order its mind has them: by its ids. */
const inOrder = (who: readonly ActorId[], to: readonly (Spot | null)[]): readonly (Spot | null)[] => who.map((id, i) => ({ id, to: to[i] ?? null })).sort((x, y) => (x.id as number) - (y.id as number)).map((x) => x.to)
const minds = (b: BreachState, pack: AtGlass['pack'], to: (m: PairMind) => PairMind): BreachState => ({ ...b, prowl: b.prowl!.map((m) => (m.pack === pack ? to(m) : m)) })

/** They have him from now on; of one that still has some way to his window, from when it can be there. */
const hasHim = (b: BreachState, n: JeepNight, a: Actor | undefined): Tick => { const far = a === undefined ? 0 : metresRound(n, a.at, onCar(n, STRIKES[0]!)) - 1.5; return tickOf((b.tick as number) + Math.max(0, Math.round((far / S.pace.hops) * TICK_HZ))) }

/** Who comes to the car now, if anybody does: the nearest that has reason to. */
function comes(level: BreachLevel, b: BreachState, n: JeepNight): { readonly m: PairMind; readonly pair: readonly Actor[]; readonly sees: boolean } | null {
  const shuts = n.door?.at === b.tick, seat = onCar(n, JEEP.seat)
  const all = (b.prowl ?? []).flatMap((m) => {
    const pair = b.actors.filter((a) => a.pack === m.pack && a.mode !== 'dead'), d = Math.min(Infinity, ...pair.map((a) => distance(a.at, n.at)))
    if (pair.length === 0 || pair.some((a) => a.busy !== undefined || (a.standoff ?? 0) < 0 || a.kind === 'compy') || roundOf(level, m.pack)?.pen !== undefined || m.knows === 'guarding' || m.knows === 'shy') return []
    const hunts = m.knows === 'coming' || m.knows === 'searching' || m.knows === 'curious' || m.knows === 'following'
    const sees = shuts && hunts && pair.some((a) => distance(a.at, seat) - noseOf(a.kind) <= S.door.nose)
    // What strikes it where it has stopped goes on till its lamps are out: then it is dark and still, and they look.
    // One that has looked in and gone comes to it again only after him, where it has seen him get in; sent there to look about (R256) it has been.
    const at = m.knows === 'coming' ? S.from.coming : m.looked !== undefined ? 0 : m.knows === 'following' ? (n.dead !== undefined && n.struck >= Math.max(...JEEP.smash.dark) ? S.from.looking : 0) : hunts ? S.from.looking : pair[0]!.prowl?.does !== 'sleeps' && m.ends?.how !== 'flees' ? S.from.by : 0
    return sees || d <= at ? [{ m, pair, sees, d }] : []
  })
  return all.sort((x, y) => Number(y.sees) - Number(x.sees) || x.d - y.d || (x.m.pack as number) - (y.m.pack as number))[0] ?? null
}

/** The nearest open ground to a place by the car. */
const openBy = (level: BreachLevel, a: Actor, p: Vec2): Spot => { const at = { ...p, y: groundAt(level, p) }; return openNear(level, fitOf(a.kind), at, 1.6) ?? at }

function begins(level: BreachLevel, b: BreachState, n: JeepNight, id: number, events: GameEvent[]): BreachState {
  const by = comes(level, b, n)
  if (by === null) return b
  const { m, pair, sees } = by, start = [AT_WINDOW[0]!, ON_BONNET[0]!].map((k) => onCar(n, k)), first = [...pair].sort((x, y) => distance(x.at, start[0]!) - distance(y.at, start[0]!) || x.id - y.id)[0]!, who = [first, ...pair.filter((a) => a !== first)].slice(0, 2)
  const [least, most] = pair.length > 1 ? S.lasts.two : S.lasts.one, lasts = mix(least, most, createRng(level.seed).fork(`glass:${m.pack}:${b.tick}`).next())
  const looks: AtGlass = { pack: m.pack, who: who.map((a) => a.id), since: b.tick, lasts, ...(m.looked === undefined ? {} : { knows: true as const }), ...(sees ? { gone: 0, found: hasHim(b, n, first) } : {}) }
  events.push({ kind: 'prowl', pack: m.pack, actor: first.id, at: first.at, what: sees ? 'bark' : 'searches' })
  const to = inOrder(looks.who, sees ? [null, openBy(level, who[1] ?? first, onCar(n, { ahead: 3.4, right: 0.9 }))] : who.map((a, i) => openBy(level, a, start[i]!)))
  // One pair looks; whoever else came with its motor has seen that there is nothing, and goes.
  const rest = b.prowl!.map((x): PairMind => (x.pack !== m.pack && byMotor(x) ? { ...calmed(x), knows: 'givingUp', since: b.tick, looked: b.tick } : x))
  return minds({ ...b, prowl: rest, jeeps: b.jeeps!.map((x, i) => (i === id ? { ...x, looks } : x)) }, m.pack, (x) => ({ ...calmed(x), knows: 'atGlass', since: b.tick, glass: { to, pace: S.pace.trots } }))
}

/** A place in the car's own frame. */
const byCar = (n: Pick<JeepNight, 'at' | 'yaw'>, p: Vec2): { readonly ahead: number; readonly right: number } => { const f = forwardOf(n.yaw), d = sub(p, n.at); return { ahead: dot(d, f), right: dot(d, { x: -f.z, z: f.x }) } }
/**
 * The turns of its way from one place beside the car to another, each in the car's frame: round the car and not through it. (Newcomer C, 2027-01-02: found on his right, it ran straight through the shut jeep he sat in, to the window on the other side.)
 */
function roundCar(n: Pick<JeepNight, 'at' | 'yaw'>, from: Vec2, to: Vec2): readonly Vec2[] {
  const long = JEEP.half.long + S.round, wide = JEEP.half.wide + S.round, [a, b] = [byCar(n, from), byCar(n, to)], inside = (p: typeof a): boolean => Math.abs(p.ahead) < long && Math.abs(p.right) < wide
  // One that is up on it, or stands nearer to it than that already, goes as it goes.
  if (inside(a) || inside(b)) return [to]
  const through = (p: typeof a, q: typeof a): boolean => {
    let [from_, till] = [0, 1]
    for (const [u, d, half] of [[p.ahead, q.ahead - p.ahead, long], [p.right, q.right - p.right, wide]] as const) {
      if (Math.abs(d) < 1e-9) { if (Math.abs(u) >= half) return false; continue }
      const [s, t] = [(-half - u) / d, (half - u) / d]
      from_ = Math.max(from_, Math.min(s, t)); till = Math.min(till, Math.max(s, t))
    }
    return till - from_ > 1e-6
  }
  if (!through(a, b)) return [to]
  const off = (p: typeof a, q: typeof a): number => exact.hypot2(p.ahead - q.ahead, p.right - q.right), corners = [1, -1].flatMap((e) => [1, -1].map((r) => ({ ahead: e * long, right: r * wide })))
  const ways = corners.flatMap((c) => (through(a, c) ? [] : [...(through(c, b) ? [] : [[c, b]]), ...corners.filter((d) => d !== c && !through(c, d) && !through(d, b)).map((d) => [c, d, b])]))
  const metres = (way: readonly (typeof a)[]): number => way.reduce((m, p, i) => m + off(i === 0 ? a : way[i - 1]!, p), 0)
  const way = ways.sort((p, q) => metres(p) - metres(q))[0]
  return way === undefined ? [to] : way.map((p) => onCar(n, p))
}
/** How far it has to go to a place beside the car. */
const metresRound = (n: Pick<JeepNight, 'at' | 'yaw'>, from: Vec2, to: Vec2): number => roundCar(n, from, to).reduce((m, p, i, way) => m + distance(i === 0 ? from : way[i - 1]!, p), 0)

/** A tick of one of them at the car: toward where it has to be, no faster than it can go. */
function moved(level: BreachLevel, b: BreachState, n: JeepNight, a: Actor, p: GlassPose, fast: boolean): Actor {
  // What has some way to go yet looks where it goes.
  const way = p.up > 0 ? [onCar(n, p)] : roundCar(n, a.at, onCar(n, p)), to = way[0]!, gap = distance(a.at, to), hops = p.up > 0 && p.up < 1, far = way.length > 1 || (p.up === 0 && gap > S.faces)
  const step = Math.min(gap, (fast || hops ? S.pace.hops : S.pace.steps) * TICK_SECONDS), at = gap < 1e-6 ? a.at : add(a.at, scale({ x: to.x - a.at.x, z: to.z - a.at.z }, step / gap))
  // Up on the bonnet it stands on that; on its way there and down again it is in the air.
  const feet = p.up > 0 ? topAt(level, n.at) + S.bonnet * p.up + 1.4 * p.up * (1 - p.up) : groundAt(level, at), facing = turned(a.facing, far ? yawOf(a.at, to) : n.yaw + p.yaw, fast ? 420 : 150)
  const does: Does = far && fast ? 'runs' : p.moves || far ? 'walks' : p.eye === undefined ? 'listens' : 'sniffs', { standoff: _s, sensedAt: _a, shown: _w, struck: _t, ...rest } = a
  return { ...rest, at, feet, facing, lies: facing, mode: 'prowl', timer: 0, prowl: { does, since: a.prowl?.does === does ? a.prowl.since : b.tick } }
}

/** Its battery has just given out: whoever lives near comes to look, once he has seen the joke of it (far-11: "door open and lamps on all night, battery flat. The most truthful joke in the game"). */
function called(level: BreachLevel, b: BreachState): BreachState {
  const id = b.jeeps!.findIndex((n) => n.flat !== undefined && n.called !== true && n.dead === undefined && !n.runs), n = b.jeeps![id], K = S.calls
  if (n === undefined) return b
  const t = since(b, n.flat as number), done = (s: BreachState): BreachState => ({ ...s, jeeps: s.jeeps!.map((x, i) => (i === id ? { ...x, called: true as const } : x)) })
  if (t < K.least || (b.tick as number) % 10 !== 0) return b
  if (distance(b.player.at, n.at) > K.by) return t > K.after ? done(b) : b
  // By a little more than the straight way, at the pace of one that hurries where nobody hears it.
  const sent = looksAtCar(level, b, onCar(n, { ahead: 4, right: -1.5 }), K.metres, (metres) => t + (1.2 * metres - PASSES.walksMetres) / PASSES.hurryPace >= K.after)
  return sent === null ? b : sent === 'none' ? done(b) : done({ ...b, prowl: sent })
}

/** What the scene does this tick to the car he sits in, to those that look in, and to him. */
export function atTheGlass(level: BreachLevel, given: BreachState, events: GameEvent[]): { readonly state: BreachState; readonly hits: Hits } {
  if (given.jeeps === undefined || given.prowl === undefined) return { state: given, hits: [] }
  given = called(level, given)
  // A night kept while they were at it opens with him on the road and nobody at the car: they go home.
  const at = given.jeeps!.flatMap((n) => (n.looks === undefined ? [] : [n.looks.pack]))
  if (given.prowl!.some((m) => m.knows === 'atGlass' && !at.includes(m.pack))) given = { ...given, prowl: given.prowl!.map((m) => (m.knows === 'atGlass' && !at.includes(m.pack) ? { ...calmed(m), knows: 'givingUp', since: given.tick } : m)) }
  const shut = shutIn(given), id = given.jeeps!.findIndex((n, i) => n.looks !== undefined || i === shut?.id)
  if (id < 0) return { state: given, hits: [] }
  let b = given
  const put = (to: JeepNight): void => { b = { ...b, jeeps: b.jeeps!.map((n, i) => (i === id ? to : n)) } }
  const n0 = b.jeeps![id]!, say = (what: JeepEvent['what'], at: Vec2 = n0.at): void => void events.push({ kind: 'jeep', id, at, what })
  // His gun, fired in there with the glass whole, has it out of its frame.
  if (shut !== null && n0.broken === undefined && events.some((e) => e.kind === 'shot')) { say('breaks', onCar(n0, S.door.handle)); put({ ...startles(n0), broken: b.tick, ...(n0.looks === undefined ? {} : { looks: { ...n0.looks, gone: n0.looks.gone ?? 0, found: n0.looks.found ?? b.tick } }) }) }
  if (b.jeeps![id]!.looks === undefined) return { state: shut === null || n0.runs ? b : begins(level, b, b.jeeps![id]!, id, events), hits: [] }
  let n = b.jeeps![id]!, l = n.looks!
  const m = b.prowl!.find((x) => x.pack === l.pack), who = alive(b, l), first = who[0] ?? who[1], sits = b.player.jeep?.id === id ? b.player.jeep : undefined
  const over = (): void => { const { looks: _l, holdsOut: _h, ...rest } = n; put(rest) }
  // One of them has fallen, or a bang has them off: what they do about that is their own (animals/prowl.ts).
  if (m === undefined || first === undefined || m.knows !== 'atGlass') { over(); return { state: b, hits: [] } }
  const out = sits === undefined || sits.leaves !== undefined
  if (out) {
    // He is out of it: they are after him, or go to look where they were going.
    if (l.gone === undefined) { over(); return { state: { ...b, prowl: setLooking(level, b.prowl!, l.pack, n.at, who.filter((a): a is Actor => a !== undefined), b.tick, events) }, hits: [] } }
    if (l.found === undefined) { l = { ...l, found: b.tick }; n = { ...n, looks: l }; put(n) }
    if (sits === undefined && b.jeeps![id]!.door?.shut === 0 && since(b, Math.max(l.found as number, (n.door?.at as number | undefined) ?? 0)) >= S.found.stuck) {
      over()
      events.push({ kind: 'prowl', pack: l.pack, actor: first.id, at: first.at, what: 'bark' })
      return { state: minds(b, l.pack, (x) => ({ ...calmed(x), knows: 'coming', since: b.tick, sure: 1, senser: first.id, sensed: spotOf(level, b.player), hadYou: b.tick })), hits: [] }
    }
  }

  // ---- on their way to it
  if (l.gone === undefined) {
    const by = who.map((a, i) => (a === undefined ? Infinity : distance(a.at, onCar(n, (i === 0 ? AT_WINDOW : ON_BONNET)[0]!)))), near = Math.min(...by)
    if (since(b, l.since as number) > S.late) { over(); return { state: minds(b, l.pack, (x) => ({ ...calmed(x), knows: 'givingUp', since: b.tick })), hits: [] } }
    const there = by[0]! < 1.5 || (by[0]! < 5 && who[0]?.prowl?.does === 'listens') || (who[0] === undefined && near < 1.5)
    if (there || (near < 8 && (n.stir ?? 0) >= S.stir.found)) put({ ...n, looks: { ...l, gone: 0 } })
    else if (near < S.pace.last && m.glass!.pace > S.pace.walks) b = minds(b, l.pack, (x) => ({ ...x, glass: { ...x.glass!, pace: S.pace.walks } }))
    return { state: b, hits: [] }
  }

  // ---- at it: whether he gives himself away
  const was = sceneAt(l)
  if (l.found === undefined) {
    const stir = n.stir ?? 0, lamp = (l.lamp ?? 0) + (lampBurns(b) ? TICK_SECONDS : 0), looked = l.stares === undefined ? null : since(b, l.stares as number)
    const found = stir >= S.stir.found || (looked !== null && looked >= S.stir.grace && stir >= S.stir.more) || lamp >= S.lamp || (l.knows === true && l.gone! > 1.2)
    if (found) { l = { ...l, found: hasHim(b, n, who[0]) }; events.push({ kind: 'prowl', pack: l.pack, actor: first.id, at: first.at, what: 'bark' }) }
    else if (looked === null && (stir >= S.stir.stares || (lampBurns(b) && l.lamp === undefined))) { l = { ...l, stares: b.tick }; events.push({ kind: 'prowl', pack: l.pack, actor: first.id, at: first.at, what: 'huh' }) }
    else if (looked !== null && looked >= S.stir.looks && !lampBurns(b)) { const { stares: _s, ...rest } = l; l = rest }
    if (lamp > 0) l = { ...l, lamp }
    // What had them look is behind him: from the end of their first moment on it is counted anew.
    if (!found && l.stares !== undefined && since(b, l.stares as number) < S.stir.grace && n.stir !== undefined) { const { stir: _t, ...rest } = n; n = rest }
    if (l.found === undefined && l.stares === undefined) l = { ...l, gone: l.gone! + TICK_SECONDS }
  }
  n = { ...n, looks: l }

  // ---- what they do there, each thing at its moment
  const u = sceneAt(l), now = (t: number): boolean => l.found === undefined && was < t && u >= t, window = (ahead: number): Vec2 => onCar(n, { ahead, right: -0.95 }), rocks = (hard: number): void => { n = { ...n, rocked: { at: b.tick, hard } } }
  if (who[0] !== undefined) {
    if (B.sniffs.some(now)) events.push({ kind: 'prowl', pack: l.pack, actor: who[0].id, at: who[0].at, what: 'sniff' })
    if (B.breathes.some(now)) say('fogs', window(0.1))
    for (const x of B.breath) if (now(x.t)) n = { ...n, breath: [...(n.breath ?? []).slice(-5), { at: b.tick, ahead: x.ahead }] }
    if (l.found === undefined && u > B.streak.from && (n.streak?.share ?? 0) < 1) n = { ...n, streak: { at: b.tick, share: Math.min(1, (u - B.streak.from) / (B.streak.to - B.streak.from)) } }
    if (B.claws.some(now)) { say('claws', window(-0.6)); rocks(0.4) }
  }
  if (who[1] !== undefined) {
    if (now(B.up)) { say('mounts', onCar(n, { ahead: 1.5, right: 0 })); rocks(1) }
    if (B.steps.some(now)) { say('treads', onCar(n, { ahead: 1.5, right: 0 })); rocks(0.3) }
    if (now(B.down)) { say('dismounts', onCar(n, { ahead: 1.8, right: 1.6 })); rocks(0.8) }
  }
  let hits: Hits = []
  if (l.found !== undefined && !out) {
    const t = since(b, l.found as number), at = (s: number): boolean => t >= s && t - TICK_SECONDS < s
    if (at(S.found.cracks)) { say('cracks', window(-0.1)); rocks(0.8) }
    if (t >= S.found.breaks && n.broken === undefined) { say('breaks', window(-0.1)); rocks(1); n = { ...n, broken: b.tick } }
    if (at(S.found.bites) && who[0] !== undefined) {
      hits = [{ by: who[0].id, at: who[0].at, cause: who[0].cause ?? { kind: 'headline' }, large: false }]
      rocks(0.6)
      put(n)
      over()
      return { state: minds(b, l.pack, (x) => ({ ...calmed(x), knows: 'coming', since: b.tick, sure: 1, senser: who[0]!.id, sensed: spotOf(level, b.player), hadYou: b.tick, looked: b.tick })), hits }
    }
  }
  put(n)

  // ---- where they stand for it; and off, one after the other
  const actors = [...b.actors]
  who.forEach((a, i) => { const p = a === undefined ? null : atCar(b, l, i); if (a !== undefined && p !== null) actors[a.id as number] = moved(level, b, n, a, l.stares === undefined ? p : { ...p, moves: false }, l.found !== undefined) })
  b = { ...b, actors }
  if (l.found !== undefined) return { state: b, hits }
  // Up the road before the car, where he has them in his windscreen; back along it where there is no way.
  const away = (a: Actor, metres: number): Spot => { const front = yawOf(n.at, onCar(n, { ahead: 6, right: -1.6 })), back = front + Math.PI; return placeOff(level, a, spotOf(level, { at: n.at }), metres, [front, front + 0.4, back, front - 0.4, back + 0.5]) ?? openBy(level, a, onCar(n, { ahead: metres / 2, right: -2.5 })) }
  if (now(B.off) && who[1] !== undefined) { const to = away(who[1], S.goes.first); b = minds(b, l.pack, (x) => ({ ...x, glass: { to: inOrder(l.who, [x.glass!.to[l.who[0]! < (l.who[1] ?? -1) ? 0 : 1] ?? null, to]), pace: S.pace.walks } })) }
  const last = who[0] ?? who[1]!, k = who[0] === undefined ? 1 : 0
  if (now(B.leaves) && k === 0) { const to = away(last, S.goes.looksBack); b = minds(b, l.pack, (x) => ({ ...x, glass: { to: inOrder(l.who, [to, x.glass!.to[l.who[0]! < (l.who[1] ?? -1) ? 1 : 0] ?? null]), pace: S.pace.walks } })) }
  // The last of them stops, turns its head to the car, and goes.
  if (u >= B.leaves && (last.prowl?.does === 'listens' || u > B.leaves + 9)) {
    if (l.turns === undefined) { put({ ...b.jeeps![id]!, looks: { ...l, turns: b.tick } }); return { state: b, hits } }
    if (since(b, l.turns as number) < S.goes.looks) return { state: { ...b, actors: b.actors.map((a) => (a.id === last.id ? { ...a, facing: turned(a.facing, yawOf(a.at, n.at), 160) } : a)) }, hits }
    const to = away(last, S.goes.off), other = who[1 - k], ends = { how: 'flees' as const, from: spotOf(level, { at: n.at }), lead: last.id, leg: 0, since: b.tick, to: [to, other === undefined ? null : openBy(level, other, { x: to.x + 1.6, z: to.z + 0.8 })], does: ['listens', 'listens'] as const }
    over()
    b = minds(b, l.pack, (x) => ({ ...calmed(x), knows: 'ending', since: b.tick, ends, looked: b.tick }))
  }
  return { state: b, hits }
}
