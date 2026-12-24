/**
 * The gates between the legs of the journey (R339): an area's own, which its hall's all-clear opens, and those at a road's far ends, which
 * stand open. He walks through by himself, the leaves come together behind him, and nothing on this side of them can reach him any more:
 * what is after him runs to them. He stands there as long as he likes; as he goes on along the road it grows dark, and the next leg begins once
 * it is laid (legs.ts).
 */
import type { BreachState, FirstPersonInput } from '../../contract/breach.ts'
import type { BreachAct, GameEvent } from '../../contract/game.ts'
import type { SiteCell } from '../../contract/ids.ts'
import type { Goal, Journey, LeftArea, RoadEnd } from '../../contract/journey.ts'
import type { BreachLevel } from '../../contract/level.ts'
import type { WayLevel } from '../../contract/way.ts'
import { add, forward, type Vec2 } from '../geom/vec2.ts'
import { shapeBounds, type Collider } from '../geom/shapes.ts'
import { litAt } from '../breach/sight.ts'
import { gateIsOpen, outAtTheGate } from '../breach/mapNight.ts'
import { gateFrame } from '../breach/gateWay.ts'
import { after, fromGateFrame, heavy, heldBack, reach } from '../breach/gateLeave.ts'
import { movePlayer } from '../breach/player.ts'
import { preyOf, stepPackAnimals } from '../breach/animals/pack.ts'
import { LEG_GATE } from '../data/journey.ts'
import { PLAYER } from '../data/breach.ts'
import { TOWN_GATE } from '../data/mapNight.ts'
import { TICK_HZ, TICK_SECONDS } from '../data/scale.ts'
import { killedByHome } from '../breach/ending.ts'

const opened = new WeakMap<BreachLevel, BreachLevel>()
/**
 * The level as his own feet find it: an area's gate, once its leaves stand in the piers, lets him through on foot, and nothing else. Its body stays for what hunts
 * him, which is so left on the other side.
 */
export function underHisFeet(level: BreachLevel, b: BreachState): BreachLevel {
  if (level.onward !== true || level.road !== undefined || !gateIsOpen(b)) return level
  const had = opened.get(level)
  if (had !== undefined) return had
  // The leaves, as the rules have them and as they are drawn; the piers they run into stand.
  const inTheGap = ({ shape }: Collider): boolean => { const { min, max } = shapeBounds(shape); return Math.abs(gateFrame(level.way!, { x: (min.x + max.x) / 2, z: (min.z + max.z) / 2 }).across) < TOWN_GATE.gap.half }
  const open: BreachLevel = { ...level, parted: new Set(level.geometry.colliders.filter((c) => /^(seen:)?way:gate[:#]/.test(c.id) && inTheGap(c)).map((c) => c.id)) }
  opened.set(level, open)
  return open
}

/** Which way out of the leg he has just gone, if any: the road out of an area, or a road's end. Null: none; and never the town's gate, which ends the night. */
export function wentThrough(level: BreachLevel, b: BreachState): Goal | 'road' | null {
  const { road } = level
  if (road === undefined) return outAtTheGate(level, b) && gateFrame(level.way!, b.player.at).out <= -LEG_GATE.pastMetres ? 'road' : null
  for (const e of road.ends) {
    if (e.to === null || e.to === 'town') continue
    const { across, out } = gateFrame(asWay(e), b.player.at)
    if (Math.abs(across) <= TOWN_GATE.gap.half && out <= -LEG_GATE.pastMetres && out > -8) return e.to
  }
  return null
}

const asWay = (e: Pick<RoadEnd, 'at' | 'yaw'>): Pick<WayLevel, 'town'> => ({ town: { cell: 0 as SiteCell, at: e.at, gate: { at: e.at, yaw: e.yaw } } })
/** The gate he went through to `to`, in whose frame he and what is behind it are told apart. */
const gateTo = (level: BreachLevel, to: Goal | 'road'): Pick<WayLevel, 'town'> => { const e = level.road?.ends.find((x) => x.to === to); return e === undefined ? level.way! : asWay(e) }

/** The area as he leaves it, for the morning after. */
export function leftAs({ level, park, breach }: BreachAct, area: LeftArea['area']): LeftArea {
  const moat = new Set(park.pens.filter((p) => p.tier === 3).map((p) => p.id as number))
  const pens = level.animals.filter((a) => a.state !== 'held' && !moat.has(a.pen as number)).map((a) => a.pen as number)
  const grounds = (park.grounds ?? []).filter((g) => g.out && g.head > 0).map((g) => g.id)
  const dead = new Map<number, number>()
  for (const { cause: c, count } of killedByHome({ level, breach })) {
    const home = c.kind === 'ground' ? c.ground : c.kind === 'fence' || c.kind === 'stun' ? (c.pen as number) : null
    if (home !== null) dead.set(home, (dead.get(home) ?? 0) + count)
  }
  // Only who fell here: a hit of an earlier leg lies before this one's first tick.
  const fallen = breach.hits.filter((h) => h.died && h.takenBy !== 'player' && h.tick >= 0).map((h) => ({ name: park.detail.find((m) => m.id === h.takenBy)?.name ?? '', at: h.fell?.at ?? null }))
  return { area, broken: [...new Set([...pens, ...grounds])], dead: [...dead].map(([home, count]) => ({ home, count })), fallen }
}

/** He is through: the journey with what he leaves behind written down. */
export function through(act: BreachAct, b: BreachState, to: Goal | 'road', events: GameEvent[]): BreachAct {
  const j = act.journey!
  const { leg } = j
  const gate = gateTo(act.level, to).town.gate.at, by = after(act.level, b, gate)
  events.push({ kind: 'gatePassed', at: b.player.at }, { kind: 'gateCloses', at: gate })
  const journey: Journey = {
    ...j, through: { to, at: b.tick, ...(by === undefined ? {} : { after: by }) },
    ...(leg.kind === 'area' ? { done: [...j.done, leg.area], past: [...j.past, leftAs({ ...act, breach: b }, leg.area)] } : {}),
  }
  return { ...act, journey, breach: { ...b, holding: null, noises: [], map: b.map === null ? null : { ...b.map, raisedSeconds: 0, circle: null } } }
}

/** One tick between the leaves and the next leg: his feet and his eyes are his own, and what he left goes on behind steel. */
export function stepThrough(act: BreachAct, input: FirstPersonInput, events: GameEvent[]): BreachAct {
  const { level, breach: b } = act, journey = act.journey!, gone = journey.through!
  const before = b.player, way = gateTo(level, gone.to), out = (p: Vec2): number => gateFrame(way, p).out
  const { player: went } = movePlayer(underHisFeet(level, b), before, { ...input, sprint: false }, TICK_SECONDS)
  // The leaves are behind him: he does not go back through them.
  const player = { ...went, ...(out(went.at) > -LEG_GATE.back ? { at: before.at } : {}), cooldown: Math.max(0, before.cooldown - 1) }
  if (Math.floor(player.walkedMetres / PLAYER.strideMetres) > Math.floor(before.walkedMetres / PLAYER.strideMetres)) events.push({ kind: 'footstep', stance: player.stance })
  const animals = stepPackAnimals(level, { tick: b.tick, player, from: before.at, shotFrom: null, shotHit: null, noises: [], actors: b.actors, attention: b.attention, headline: b.headline, walkedCells: 0, unarmed: !b.armed, doorGrace: false, lit: litAt(level, player.at), helpless: true }, b.fight, preyOf(b))
  // Nor does anything come out after him.
  const actors = animals.actors.map((a) => (a.mode === 'dead' ? a : { ...a, at: heldBack(way, a.at, a.kind) }))
  const headline = level.bigOne === undefined ? animals.headline : { ...animals.headline, at: heldBack(way, animals.headline.at, level.bigOne.species) }
  if (b.tick - gone.at === Math.round(LEG_GATE.shutSeconds * 0.8 * TICK_HZ)) events.push({ kind: 'gateSlams', at: way.town.gate.at })
  if (gone.after !== undefined && b.tick - gone.at === Math.round(LEG_GATE.hitSeconds * TICK_HZ)) {
    const by = gone.after, kind = by === 'headline' ? level.bigOne!.species : actors[by]!.kind
    events.push({ kind: 'gateStruck', at: fromGateFrame(way, 0, 0.4), by, heavy: heavy(b, by), from: fromGateFrame(way, 0, reach(kind)) })
  }
  // On: away from the gate by his own feet, or against something that stands in the way of them.
  const away = out(player.at) < out(before.at) - 0.01 || (input.moveZ > 0 && out(add(player.at, forward(player.yaw))) < out(player.at) - 0.5)
  const goes = gone.goes === undefined && b.tick - gone.at >= LEG_GATE.shutSeconds * TICK_HZ && out(player.at) <= -LEG_GATE.onMetres && away
  return {
    ...act, ...(goes ? { journey: { ...journey, through: { ...gone, goes: b.tick } } } : {}),
    breach: { ...b, player, noises: [], actors, attention: animals.attention, headline },
  }
}
