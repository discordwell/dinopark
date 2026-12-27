/**
 * R402, over the high land: half way the cabin hangs in the dip of its cable, low over the ground, and something comes under it and looks up (data/chair.ts `UNDER`). It cannot get in; it can strike the floor from under him. What it knows of
 * him goes by his lamp, by the noise of the crank, by a man who stands or goes about; dark, low and still he is nothing to it, and it goes. It growls first, and draws back so that it is heard before every blow; nobody dies of it, and whoever
 * is hurt already is no worse. A pair comes by its ears, as below every gondola (animals/follows.ts); a large animal whose own ground lies there, to its fence (animals/holders.ts). One tick of it, after he has moved.
 */
import type { Actor, BreachState, PlayerState } from '../../contract/breach.ts'
import type { GameEvent } from '../../contract/game.ts'
import type { BreachLevel } from '../../contract/level.ts'
import type { CableEvent, CableNight, ChairNight, UnderChair } from '../../contract/ownPark.ts'
import { SKY, UNDER as U } from '../data/chair.ts'
import { SPECIES } from '../data/species.ts'
import { TICK_HZ, TICK_SECONDS as DT } from '../data/scale.ts'
import { CABIN } from '../data/ownNight.ts'
import { add, distance, forward, type Bounds, type Vec2 } from '../geom/vec2.ts'
import { intoCabin, type Pose } from './cabin.ts'
import { cabinNow } from './cableways.ts'
import { isLift, type LiftLine } from './chair.ts'
import { hatchOfPen, penGround } from './roomPlace.ts'
import { bitten } from './wayIn.ts'

/** The line that is the high land's way, as it is now, with him in its cabin; null: he is not. */
export function inTheLift(level: Pick<BreachLevel, 'own'>, b: Pick<BreachState, 'cables' | 'player'>): { readonly line: number; readonly c: LiftLine; readonly n: CableNight; readonly x: ChairNight } | null {
  const { up } = b.player
  if (up?.on !== 'cabin' || b.cables === undefined) return null
  const c = level.own!.lines![up.line]!, n = b.cables[up.line]!
  return n.chair === undefined || !isLift(c) || n.cabin !== up.cabin ? null : { line: up.line, c, n, x: n.chair }
}
const offBox = (b: Bounds, p: Vec2): number => distance(p, { x: Math.max(b.min.x, Math.min(b.max.x, p.x)), z: Math.max(b.min.z, Math.min(b.max.z, p.z)) })
const alive = (a: Actor): boolean => a.mode !== 'dead' && a.mode !== 'stunned' && a.busy === undefined

/** The large animal of a pen the dip hangs over or beside, up or not to be waked; null where none is. */
function ofThePen(level: BreachLevel, b: Pick<BreachState, 'actors' | 'headline'>, dip: Vec2): Actor | null {
  const near = b.actors.flatMap((a) => {
    const h = a.pack === null && a.pen !== null && alive(a) && (a.mode === 'home' || a.mode === 'feeding') ? hatchOfPen(level, a.pen)?.at : undefined
    if (h === undefined || h.hold === 'out' || h.hold === 'asleep' || !(a.kind in SPECIES) || !['large', 'gentle'].includes(SPECIES[a.kind as keyof typeof SPECIES].breach.role.kind)) return []
    const off = offBox(penGround(level, h), dip)
    return off <= U.penMetres ? [{ a, off }] : []
  })
  return near.sort((p, q) => p.off - q.off || p.a.id - q.a.id)[0]?.a ?? null
}
/** One of a pair that goes along under this line and has come up to the cabin. */
function ofAPair(b: Pick<BreachState, 'actors' | 'prowl'>, line: number, at: Vec2): Actor | null {
  const packs = new Set((b.prowl ?? []).filter((m) => m.knows === 'following' && m.follows?.line === line && m.follows.waits === undefined).map((m) => m.pack))
  return b.actors.filter((a) => a.pack !== null && packs.has(a.pack) && alive(a) && distance(a.at, at) <= U.near).sort((p, q) => distance(p.at, at) - distance(q.at, at) || p.id - q.id)[0] ?? null
}

/** The metres its sound carries to a pair now, whether it calls one, and whether what stood under it is to go its way (animals/follows.ts). */
export function chairHeard(c: LiftLine, n: CableNight, low: boolean): { readonly metres: number; readonly moves: boolean; readonly lets: boolean } {
  const x = n.chair!, past = (x.wound ?? 0) >= 1, lets = x.under?.does === 'gone' && !past
  if (x.does === 'goes' && n.speed > 0.4) return { metres: past || n.run < c.lift.dips - 45 ? U.heard.goes : U.heard.down, moves: true, lets: false }
  if (x.does === 'hangs' && x.winds === true) return { metres: low ? U.heard.quietly : U.heard.winds, moves: true, lets: lets && low }
  return { metres: 0, moves: false, lets }
}

/** Where the large one that has come for it stands: as near under it as its ground goes, its face to it. Null: none has. */
export function chairPlace(level: BreachLevel, chair: { readonly actor: number; readonly at: Vec2 } | undefined, a: Actor): { readonly at: Vec2; readonly toward: Vec2 } | null {
  if (chair === undefined || chair.actor !== a.id || a.pen === null) return null
  const h = hatchOfPen(level, a.pen)?.at
  if (h === undefined) return null
  const { min, max } = penGround(level, h), by = 4.5, within = { x: Math.max(min.x + by, Math.min(max.x - by, chair.at.x)), z: Math.max(min.z + by, Math.min(max.z - by, chair.at.z)) }
  // Straight under it its back would be under the floor: a length off, toward the middle of its own ground.
  const mid = { x: (min.x + max.x) / 2, z: (min.z + max.z) / 2 }, d = Math.max(1e-6, distance(mid, chair.at)), off = distance(within, chair.at) < 5 ? 5 : 0
  return { at: { x: within.x + ((mid.x - chair.at.x) / d) * off, z: within.z + ((mid.z - chair.at.z) / d) * off }, toward: chair.at }
}
/** The same for the animals' step: who it is and where the cabin hangs. */
export function chairOver(level: BreachLevel, b: Pick<BreachState, 'cables' | 'player'>): { readonly actor: number; readonly at: Vec2 } | undefined {
  const here = inTheLift(level, b), u = here?.x.under
  if (here === null || u === undefined || u.pen === undefined || u.does === 'gone' || (here.x.wound ?? 0) >= 1) return undefined
  const { x, z } = cabinNow(here.c, { ...here.n, run: here.c.lift.dips }, here.n.cabin)
  return { actor: u.actor, at: { x, z } }
}

/**
 * Where on the edge it gets hold: on the side he looks to, a hand's breadth clear of the middle of it toward where it stands. He is to see what has hold of him: over the side it stood at he never did (tools/look/lift-frames.ts
 * `claws`, 2026-12-27).
 */
function gripOn(pose: Pose, its: Vec2, his: Pick<PlayerState, 'at' | 'yaw'>): Vec2 {
  const me = intoCabin(pose, his.at), at = intoCabin(pose, its), ahead = intoCabin(pose, add(his.at, forward(his.yaw))), look = { x: ahead.x - me.x, z: ahead.z - me.z }, { half, wall } = CABIN
  const within = (v: number, most: number): number => Math.max(-most, Math.min(most, v))
  if (Math.abs(look.z) >= Math.abs(look.x)) return { x: within(me.x + (at.x >= me.x ? 0.5 : -0.5), half.x - 0.35), z: Math.sign(look.z) * (half.z - wall / 2) }
  return { x: Math.sign(look.x) * (half.x - wall / 2), z: within(me.z + (at.z >= me.z ? 0.4 : -0.4), half.z - 0.35) }
}

/** One tick of what is under it and what it knows, of the sky, and of a blow. `before`: him as he was. */
export function stepUnder(level: BreachLevel, given: BreachState, before: Pick<PlayerState, 'at'>, events: GameEvent[]): BreachState {
  const here = inTheLift(level, given)
  if (here === null) return given
  const { c, n, line } = here, tick = given.tick, pose = cabinNow(c, n, n.cabin), at = { x: pose.x, z: pose.z }, past = (here.x.wound ?? 0) >= 1, { lift } = c
  let b = given, x: ChairNight = here.x
  const say = (what: CableEvent['what'], where: Vec2 = at, y = pose.y): void => void events.push({ kind: 'cable', line, at: { x: where.x, z: where.z, y }, what, ...(x.under === undefined ? {} : { by: x.under.kind }) })
  const kept = (): BreachState => (x === here.x ? b : { ...b, cables: b.cables!.map((m, i) => (i === line ? { ...m, chair: x } : m)) })

  // ---- the sky: over the tower before the dip and over the one after it, and now and then
  const dark = x.sky === undefined ? Infinity : (tick - x.sky) / TICK_HZ, ms = c.masts.flatMap((m) => m.ms.map((q) => (q < lift.starts - 1e-6 ? q + c.long : q))).filter((q) => q < lift.ends), crests = [Math.max(...ms.filter((q) => q < lift.dips), lift.starts + 6), Math.min(...ms.filter((q) => q > lift.dips), lift.ends - 12)]
  const moved = n.speed * DT, over = crests.some((q) => n.run >= q + 1.5 && n.run - moved < q + 1.5), looked = x.under?.came !== undefined && x.under.does !== 'gone' && tick - x.under.came === Math.round(SKY.after * TICK_HZ)
  if ((over && dark > 3) || looked || (x.does === 'goes' && dark !== Infinity && dark >= SKY.every)) { x = { ...x, sky: tick }; say('sky') }

  // ---- who comes
  if (past || x.does === 'stands' || x.does === 'lowers' || x.does === 'there') {
    if (x.under !== undefined && x.under.does !== 'gone' && past) x = { ...x, under: { ...x.under, does: 'gone', since: tick } }
    return kept()
  }
  const comes = (a: Actor, does: UnderChair['does'], knows: number, pen: boolean): void => { x = { ...x, under: { actor: a.id, kind: a.kind, ...(pen ? { pen: a.pen! } : {}), does, since: tick, ...(does === 'looks' ? { came: tick } : {}), knows, calm: 0, blows: x.under?.blows ?? 0 } } }
  if (x.under === undefined && n.run >= crests[0]!) { const a = ofThePen(level, b, cabinNow(c, { ...n, run: lift.dips }, n.cabin)); if (a !== null) comes(a, 'comes', U.begins, true) }
  if (x.does !== 'hangs') return kept()
  if (x.under === undefined || x.under.does === 'gone') {
    // Not before he has heard how still it is.
    const a = (tick - x.since) / TICK_HZ < U.still ? null : ofAPair(b, line, at)
    if (a !== null) { const again = x.under !== undefined; comes(a, 'looks', again ? U.back : U.begins, false); say('looks', a.at, pose.y - 3) }
    return kept()
  }
  const u = x.under, a = b.actors.find((q) => q.id === u.actor)
  const to = (does: UnderChair['does'], more: Partial<UnderChair> = {}): void => { x = { ...x, under: { ...x.under!, ...more, does, since: tick } } }
  if (a === undefined || !alive(a)) { to('gone'); return kept() }
  const near = distance(a.at, at) <= U.near + (u.pen === undefined ? 2 : 4)
  if (u.does === 'comes') { if (near) { to('looks', { came: tick }); say('looks', a.at, pose.y - 2) } return kept() }

  // ---- what it knows of him
  const low = b.player.stance === 'crouch', goes = distance(before.at, b.player.at) / DT > 0.5
  const tells = (x.lit ? U.lit : 0) + (x.winds === true ? (low ? U.quietly : U.winds) : 0) + (low ? 0 : U.stands) + (goes ? U.moves : 0), knows = Math.max(0, Math.min(1, u.knows + (tells > 0 ? tells : -U.settles) * DT)), since = (tick - u.since) / TICK_HZ
  x = { ...x, under: { ...u, knows, calm: knows === 0 ? u.calm + DT : 0 } }
  switch (u.does) {
    case 'looks':
      if (knows >= U.warns) { to('warns'); say('warns', a.at, pose.y - 2) } else if (x.under!.calm >= U.lets) { to('gone'); say('leaves', a.at, pose.y - 2) }
      break
    case 'warns':
      if (knows < U.eases) to('looks')
      else if (knows >= 1 && since >= U.warned) { to('strikes', { grip: gripOn(pose, a.at, b.player) }); say('draws', a.at, pose.y - 2) }
      break
    case 'strikes': {
      if (since < U.draws) break
      say('knock')
      // Down by then, it goes against the boards under him; on his feet he is thrown against the side.
      if (!low) b = bitten(b, a.id, b.player.at, events)
      x = { ...x, wound: Math.min(1, (x.wound ?? 0) + U.shoves), under: { ...x.under!, does: 'looks', since: tick, knows: U.after, calm: 0, blows: u.blows + 1, struck: tick } }
    }
  }
  return kept()
}
