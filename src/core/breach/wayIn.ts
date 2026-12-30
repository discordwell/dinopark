/**
 * R402: what lives in an area's own way down to its keepers' hall, and what he can do wrong there (data/waysIn.ts has every number). The keepers' rooms and tunnels are never broken into (the
 * owner's, R179), and nothing comes down here either: a head through the boards, a wing past the net, her weight on the roof. Each gives its warning first, and nobody dies of it: whoever is hurt
 * already is no worse for a second one. One tick of it, after he has moved.
 */
import type { BreachState, FirstPersonInput, PlayerState } from '../../contract/breach.ts'
import type { GameEvent } from '../../contract/game.ts'
import type { ActorId, Tick } from '../../contract/ids.ts'
import type { BreachLevel } from '../../contract/level.ts'
import type { PackSpecies } from '../../contract/park.ts'
import type { WayNight } from '../../contract/room.ts'
import { PLAYER } from '../data/breach.ts'
import { TICK_HZ, TICK_SECONDS as DT } from '../data/scale.ts'
import { FEED, NEST, NETS, WAY_LAID, WAY_LIFTS, WAY_LOUD } from '../data/waysIn.ts'
import { distance, type Vec2 } from '../geom/vec2.ts'
import { tickOf } from '../ids.ts'
import { alongTunnel, tunnelMetres } from './tunnelHappens.ts'
import { clearBelow } from './roomPlace.ts'
import { nestAt, onTheWay, sleeperAt, waySpots, type OnTheWay } from './wayPlaces.ts'

const clamp = (n: number): number => Math.max(0, Math.min(1, n))
const ago = (b: Pick<BreachState, 'tick'>, t: Tick | null | undefined): number => (t == null ? Infinity : (b.tick - t) / TICK_HZ)

/** How hard it blows along the nets now, 0 to 1: in a gust nothing there hears him. The same for everybody who asks, by the night's own clock. */
export function gustAt(seed: number, tick: number): number {
  const t = (((tick / TICK_HZ + (seed % 97) * 0.31) % NETS.every) + NETS.every) % NETS.every
  return clamp(t / NETS.swells) * clamp((NETS.blows - t) / NETS.swells)
}

/** On his knees in the burrow, whatever his keys say, and never at a run. */
export function wayInput(level: Pick<BreachLevel, 'rooms'>, b: Pick<BreachState, 'player' | 'rooms'>, input: FirstPersonInput): FirstPersonInput {
  return b.rooms === undefined || b.rooms.move !== undefined || onTheWay(level, b.player)?.way !== 'nest' ? input : { ...input, crouch: true, sprint: false }
}

/** He goes round who sleeps there, by the side it leaves him (seen on the page, 2026-12-27: his face went through one that hung in the middle). `was`: where he stood. */
export function roundSleepers(level: Pick<BreachLevel, 'rooms'>, b: Pick<BreachState, 'rooms'>, was: Vec2, player: PlayerState): PlayerState {
  const here = player.underground === null ? null : onTheWay(level, player)
  if (here === null || here.way === 'feed') return player
  const keeps = WAY_LAID.body[here.way] + PLAYER.radius
  for (const [i, m] of waySpots(here.h).entries()) {
    if (Math.abs(m - here.metres) > 2 || (here.way === 'nets' && b.rooms?.way?.woke[i] != null)) continue
    const { at, side } = sleeperAt(here.h, i), d = distance(player.at, at)
    if (d >= keeps || d >= distance(was, at) - 1e-6) continue
    // Aside from it, toward the middle and past that, as far as it takes and he can stand.
    const off = { x: player.at.x - at.x, z: player.at.z - at.z }, along = off.x * side.x + off.z * side.z, on = Math.max(0, off.x * off.x + off.z * off.z - along * along), by = Math.sqrt(Math.max(0, keeps * keeps - on)) + along, step = Math.min(by, PLAYER.walk * DT)
    const to = { x: player.at.x - side.x * step, z: player.at.z - side.z * step }
    return { ...player, at: clearBelow(here.room, to) ? to : was }
  }
  return player
}

/** Hurt by what is there: as by any bite; hurt already, he is no worse. */
export function bitten(b: BreachState, by: ActorId, at: Vec2, events: GameEvent[]): BreachState {
  events.push({ kind: 'hurt', by, at, ...(b.hurtTold === undefined ? { first: true as const } : {}) })
  return { ...b, hurtTold: b.hurtTold ?? b.tick, hurt: b.hurt ?? { at: b.tick, by } }
}

/** One tick in the way, or out of it: what sleeps there settles, and nobody waits on the boards for a man who has gone. */
export function stepWayIn(level: BreachLevel, b: BreachState, before: PlayerState, events: GameEvent[]): BreachState {
  if (b.rooms === undefined || b.rooms.move !== undefined) return b
  const here = onTheWay(level, b.player), was = b.rooms.way
  if (here === null) {
    if (was === undefined) return b
    const { over: _o, ...rest } = was, idle = was.over === undefined && was.stirs.every((s, i) => s === 0 || was.woke[i] !== null)
    return idle ? b : { ...b, rooms: { ...b.rooms, way: { ...rest, stirs: was.stirs.map((s, i) => (was.woke[i] !== null ? s : Math.max(0, s - NEST.settles * DT))) } } }
  }
  const spots = waySpots(here.h), night: WayNight = was ?? { stirs: spots.map(() => 0), woke: spots.map(() => null), was: here.metres, goes: here.metres > tunnelMetres(here.h) / 2 ? -1 : 1 }
  const moved = distance(before.at, b.player.at) / DT, moves = moved > 0.25, off = here.metres - night.was
  const n: WayNight = { ...night, was: here.metres, goes: Math.abs(off) > 0.01 && Math.abs(off) < 1 ? (off > 0 ? 1 : -1) : night.goes }
  const next = here.way === 'feed' ? onTheBoards(level, b, here, n, moves, events) : asleepThere(level, b, here, n, moves, events)
  return next
}

const withWay = (b: BreachState, way: WayNight): BreachState => ({ ...b, rooms: { ...b.rooms!, way } })

// ---------------------------------------------------------------- those that sleep: along the nets, in the nest

function asleepThere(level: BreachLevel, given: BreachState, here: OnTheWay, n: WayNight, moves: boolean, events: GameEvent[]): BreachState {
  const nets = here.way === 'nets', S = nets ? NETS : NEST, spots = waySpots(here.h), stance = given.player.stance
  const wind = nets ? 1 - (1 - NETS.inGust) * Math.min(1, gustAt(level.seed, given.tick) * 1.6) : 1
  const loud = !moves ? 0 : nets ? WAY_LOUD[stance === 'crouch' ? 'crouch' : stance === 'sprint' ? 'sprint' : 'walk'] * wind : 1
  const at = (i: number): Vec2 => sleeperAt(here.h, i).at
  let b = given, stirs = [...n.stirs], woke = [...n.woke], struck = n.struck, mother = n.mother
  spots.forEach((m, i) => {
    if (nestAt(here.h, i) !== 'asleep') return
    if (woke[i] != null) {
      // A heap that has cried itself out sleeps again; one that let go of its beam is gone for the night.
      if (!nets && ago(b, woke[i]) >= NEST.sleeps) { woke[i] = null; stirs[i] = 0 }
      return
    }
    const gap = Math.abs(m - here.metres), was = stirs[i]!, by = gap > S.near ? 0 : (loud / S.wakes) * (1 - 0.55 * (gap / S.near))
    const now = clamp(was + (by > 0 ? by : -S.settles) * DT)
    stirs[i] = now
    if (was < WAY_LIFTS && now >= WAY_LIFTS) events.push({ kind: 'way', way: here.way, what: 'lifts', at: at(i) })
    if (now < 1) return
    woke[i] = b.tick
    events.push({ kind: 'way', way: here.way, what: 'wakes', at: at(i) })
    // Its scream has the next ones half up; and it carries.
    if (nets) {
      stirs = stirs.map((s, k) => (k !== i && woke[k] == null && Math.abs(spots[k]! - m) <= NETS.rouses ? Math.max(s, NETS.roused) : s))
      b = called(b, here.h.at, NETS.calls)
    }
  })
  // Past him along the way it goes: whoever stands upright is thrown down by its wing.
  if (nets) spots.forEach((m, i) => {
    if (woke[i] == null || Math.abs(ago(b, woke[i]) - PASSES) > DT / 2 || Math.abs(m - here.metres) > NETS.strikes) return
    if (stance === 'crouch') { events.push({ kind: 'way', way: 'nets', what: 'passes', at: b.player.at }); return }
    events.push({ kind: 'way', way: 'nets', what: 'wing', at: b.player.at })
    struck = b.tick
    // As a fall that hurts is (ride.ts).
    events.push({ kind: 'fell', at: b.player.at, metres: 3.2 })
    b = { ...b, hurt: b.hurt ?? { at: b.tick, by: 'fall' } }
  })
  // They are up and cry, and he has crawled on from them: she comes. (Till 2026-12-27 it took a second heap; there is one now, 515, and who sits with them is let be.)
  if (!nets && spots.some((m, i) => woke[i] != null && ago(b, woke[i]) < NEST.sleeps && m - here.metres > NEST.leaves) && ago(b, mother) > NEST.again) {
    mother = b.tick
    events.push({ kind: 'way', way: 'nest', what: 'mother', at: b.player.at })
    b = upAndAbout(called(b, here.h.at, NEST.calls), here)
  }
  // He has gone by them all and woken none: one comes after him.
  const after = n.after ?? (!nets && n.goes < 0 && here.metres < 2.2 && woke.every((w) => w == null) && mother === undefined ? b.tick : undefined)
  if (after !== undefined && n.after === undefined) events.push({ kind: 'way', way: 'nest', what: 'after', at: b.player.at })
  return withWay(b, { ...n, stirs, woke, ...(struck === undefined ? {} : { struck }), ...(mother === undefined ? {} : { mother }), ...(after === undefined ? {} : { after }) })
}
/** Seconds from its letting go to its wing being by him. */
const PASSES = 0.9

/** What hunts near is called to a place, as by the first bark of the horns. */
const called = (b: BreachState, at: Vec2, metres: number): BreachState => ({ ...b, horn: { at, left: 1, next: tickOf(b.tick + 1), metres } })
/** She sleeps no more, and stands by the way he came. */
function upAndAbout(b: BreachState, { zone, room }: OnTheWay): BreachState {
  const z = b.rooms!.zones[zone]!, hatch = room.pens.findIndex((h) => h.stall !== undefined)
  return room.pens[hatch]?.keeps === undefined || z.risen[hatch] !== null ? b : { ...b, rooms: { ...b.rooms!, zones: b.rooms!.zones.map((x, i) => (i === zone ? { ...x, risen: x.risen.map((r, k) => (k === hatch ? b.tick : r)) } : x)) } }
}

// ---------------------------------------------------------------- who walks on the boards

const isPack = (kind: string): kind is PackSpecies => kind === 'velociraptor' || kind === 'dilophosaurus'

function onTheBoards(level: BreachLevel, given: BreachState, here: OnTheWay, n: WayNight, moves: boolean, events: GameEvent[]): BreachState {
  let b = given
  const long = tunnelMetres(here.h), spots = waySpots(here.h), m = here.metres, { stance } = b.player
  const quietNow = here.room.silence === 'nobody' && b.rooms!.zones[here.zone]!.thrownAt !== undefined
  if (n.over === undefined) {
    if (Math.min(m, long - m) < FEED.after || quietNow || spots.length === 0) return withWay(b, n)
    // The nearest of the park's own that hunts and lives.
    const who = b.actors.filter((a) => a.pack !== null && isPack(a.kind) && a.mode !== 'dead' && a.mode !== 'stunned').sort((p, q) => distance(p.at, here.h.at) - distance(q.at, here.h.at) || p.id - q.id)[0]
    if (who === undefined) return withWay(b, n)
    // Toward him, from where he goes.
    const from = Math.max(0, Math.min(long, m + n.goes * FEED.from))
    events.push({ kind: 'way', way: 'feed', what: 'comes', at: alongTunnel(here.h, from).at, by: who.kind as PackSpecies })
    return withWay(b, { ...n, over: { actor: who.id, kind: who.kind as PackSpecies, metres: from, goes: n.goes > 0 ? -1 : 1, knows: 0, does: 'walks', since: b.tick, still: 0, here: 0 } })
  }
  let o = { ...n.over, here: n.over.here + DT }
  const loud = moves ? WAY_LOUD[stance === 'crouch' ? 'crouch' : stance === 'sprint' ? 'sprint' : 'walk'] : 0, gap = Math.abs(o.metres - m)
  const tell = (what: 'head' | 'bites' | 'lets', metres: number): void => void events.push({ kind: 'way', way: 'feed', what, at: alongTunnel(here.h, metres).at, by: o.kind })
  let struck = n.struck
  switch (o.does) {
    case 'gone': break
    case 'walks': {
      const rests = o.spot === -1 && ago(b, o.since) < FEED.rests, knows = rests ? 0 : clamp(o.knows + (gap <= FEED.hears && loud > 0 ? (loud / FEED.wants) * (1 - 0.5 * (gap / FEED.hears)) : 0) * DT - FEED.settles * DT)
      // To and fro over him, a little past him each time.
      const goes = o.goes > 0 && o.metres > Math.min(long - 1, m + 7) ? -1 : o.goes < 0 && o.metres < Math.max(1, m - 7) ? 1 : o.goes
      o = { ...o, knows, goes, metres: Math.max(0, Math.min(long, o.metres + goes * (gap > 6 && (m - o.metres) * goes > 0 ? FEED.keeps : FEED.walks) * DT)) }
      if (o.here > FEED.for || quietNow) { o = { ...o, does: 'gone', since: b.tick }; break }
      if (knows < 1) break
      // Over him and on to the next hole on his way that it is at well before him, so that he sees it there (walked on the page, 2026-12-27: it came down behind his back). With none left before him it goes on listening.
      const pace = Math.max(PLAYER.walk, stance === 'sprint' ? PLAYER.sprint : 0), ahead = spots.map((s, i) => ({ i, off: (s - m) * n.goes })).filter((x) => x.off > FEED.ahead && Math.abs(spots[x.i]! - o.metres) / FEED.runs + FEED.early < x.off / pace).sort((p, q) => p.off - q.off)[0]?.i
      if (ahead === undefined) break
      o = { ...o, does: 'runs', since: b.tick, spot: ahead, still: 0 }
      break
    }
    case 'runs': {
      const to = spots[o.spot!]!, way = to > o.metres ? 1 : -1, left = Math.abs(to - o.metres), step = Math.min(left, FEED.runs * DT)
      o = { ...o, goes: way, metres: o.metres + way * step }
      if (left - step > 0.01) break
      o = { ...o, does: 'head', since: b.tick, still: 0 }
      tell('head', to)
      break
    }
    case 'head': {
      const to = spots[o.spot!]!, off = Math.abs(m - to), t = ago(b, o.since)
      if (t >= FEED.warns && off <= (stance === 'crouch' ? FEED.under : FEED.reach)) {
        tell('bites', to)
        struck = b.tick
        b = bitten(b, o.actor, b.player.at, events)
        o = { ...o, does: 'walks', since: b.tick, spot: -1, knows: 0, still: 0 }
        break
      }
      const quiet = !moves || (stance === 'crouch' && off > 2.6), still = quiet ? o.still + DT : 0
      o = { ...o, still }
      if (t < FEED.warns || (still < FEED.lets && off <= FEED.stays && t < FEED.most)) break
      tell('lets', to)
      o = { ...o, does: 'walks', since: b.tick, spot: -1, knows: 0, still: 0 }
    }
  }
  return withWay(b, { ...n, over: o, ...(struck === undefined ? {} : { struck }) })
}
