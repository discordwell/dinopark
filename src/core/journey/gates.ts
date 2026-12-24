/**
 * The gates between the legs of the journey (R339): an area's own, which its hall's all-clear opens, and those at a road's far ends, which
 * stand open. He walks through by himself, the leaves come together behind him, and nothing on this side of them can reach him any more:
 * what is after him runs to them. The next leg begins once it is laid (legs.ts).
 */
import type { BreachState, FirstPersonInput } from '../../contract/breach.ts'
import type { BreachAct, GameEvent } from '../../contract/game.ts'
import type { Goal, Journey, LeftArea } from '../../contract/journey.ts'
import type { BreachLevel } from '../../contract/level.ts'
import { litAt } from '../breach/sight.ts'
import { outAtTheGate } from '../breach/mapNight.ts'
import { goesOn } from '../breach/gateLeave.ts'
import { gateFrame, gateParted } from '../breach/gateWay.ts'
import { movePlayer } from '../breach/player.ts'
import { preyOf, stepPackAnimals } from '../breach/animals/pack.ts'
import { LEG_GATE } from '../data/journey.ts'
import { PLAYER } from '../data/breach.ts'
import { TOWN_GATE } from '../data/mapNight.ts'
import { TICK_HZ, TICK_SECONDS } from '../data/scale.ts'
import { killedByHome } from '../breach/ending.ts'

/** Which way out of the leg he has just gone, if any: the road out of an area, or a road's end. Null: none; and never the town's gate, which ends the night. */
export function wentThrough(level: BreachLevel, b: BreachState): Goal | 'road' | null {
  const { road } = level
  if (road === undefined) return outAtTheGate(level, b) ? 'road' : null
  for (const e of road.ends) {
    if (e.to === null || e.to === 'town') continue
    const { across, out } = gateFrame({ town: { cell: level.door, at: e.at, gate: { at: e.at, yaw: e.yaw } } }, b.player.at)
    if (Math.abs(across) <= TOWN_GATE.gap.half && out <= -LEG_GATE.pastMetres && out > -8) return e.to
  }
  return null
}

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
  events.push({ kind: 'gatePassed', at: b.player.at }, { kind: 'gateCloses', at: b.player.at })
  const journey: Journey = {
    ...j, through: { to, at: b.tick },
    ...(leg.kind === 'area' ? { done: [...j.done, leg.area], past: [...j.past, leftAs({ ...act, breach: b }, leg.area)] } : {}),
  }
  return { ...act, journey, breach: { ...b, holding: null, noises: [], map: b.map === null ? null : { ...b.map, raisedSeconds: 0, circle: null } } }
}

/** One tick between the leaves and the next leg: his feet and his eyes are his own, and what he left goes on behind steel. */
export function stepThrough(act: BreachAct, input: FirstPersonInput, events: GameEvent[]): BreachState {
  const { level, breach: b, journey } = act
  const before = b.player
  // Out of an area as out by the town's gate: the shut leaves' body, which stays when they are open, does not hold him.
  const mine = { ...input, sprint: false }, { way } = level
  const player = way !== undefined && journey!.through!.to === 'road' ? goesOn({ ...level, way }, before, gateParted(b), (b.tick - journey!.through!.at) / TICK_HZ, mine)
    : { ...movePlayer(level, before, mine, TICK_SECONDS).player, cooldown: Math.max(0, before.cooldown - 1) }
  if (Math.floor(player.walkedMetres / PLAYER.strideMetres) > Math.floor(before.walkedMetres / PLAYER.strideMetres)) events.push({ kind: 'footstep', stance: player.stance })
  const animals = stepPackAnimals(level, { tick: b.tick, player, from: before.at, shotFrom: null, shotHit: null, noises: [], actors: b.actors, attention: b.attention, headline: b.headline, walkedCells: 0, unarmed: !b.armed, doorGrace: false, lit: litAt(level, player.at), helpless: true }, b.fight, preyOf(b))
  if (b.tick - journey!.through!.at === Math.round(LEG_GATE.shutSeconds * 0.8 * TICK_HZ)) events.push({ kind: 'gateSlams', at: player.at })
  return { ...b, player, noises: [], actors: animals.actors, attention: animals.attention, headline: animals.headline }
}
