/**
 * The scripted players who cross the island by night (ways.ts says what each does), by themselves: nothing here is Node's, so one and the same plays in Node (ways.ts) and in the page (pageNightHands.ts).
 */
import { IDLE_INPUT, type BreachState, type FirstPersonInput } from '../../src/contract/breach.ts'
import type { BreachAct } from '../../src/contract/game.ts'
import type { ActorId } from '../../src/contract/ids.ts'
import { gunRounds } from '../../src/core/breach/ownHands.ts'
import { PLAYER } from '../../src/core/data/breach.ts'
import { HEIGHTS } from '../../src/core/data/ground.ts'
import { TICK_HZ } from '../../src/core/data/scale.ts'
import { distance } from '../../src/core/geom/vec2.ts'
import { feetOf, fitsAt, floorAt, worldOf } from '../../src/core/ground/world.ts'
import { FRESH_MIND, nextBreachStep, type BotMind } from '../../src/core/scripted/breachBot.ts'
import { FRESH_DRIVER, nextDriverStep, type DriverMind } from '../../src/core/scripted/driverBot.ts'
import { withHands } from '../../src/core/scripted/ownHandsBot.ts'
import { ridesTrolley } from '../../src/core/scripted/ridesTrolley.ts'
import { walksOn } from '../../src/core/scripted/walksOn.ts'
import { NIGHT_PLAYERS } from '../../src/core/testing/night.ts'
import { STAND, hunters, inSight, shoots, standAt } from './stand.ts'

/** `never` is sneak with no finger on the trigger: sneak itself fires at what is on him, a few times a night. */
export type Way = 'sneak' | 'driver' | 'run' | 'shoot' | 'stand' | 'clever' | 'turns' | 'never' | 'sky' | 'skies'
export type WaysIn = BotMind['waysIn']

export const has = (b: BreachState): number => { const g = gunRounds(b); return g.revolver + (g.rifle ?? 0) + (b.hands?.loose ?? 0) }
const free = (b: BreachState): boolean => b.opening === null && b.armed && b.player.inside === null && b.player.underground === null && b.player.up === undefined && b.leaving === undefined && b.rooms?.move === undefined && b.player.jeep === undefined

/** On his feet below ground, at nothing. */
const below = (b: BreachState): boolean => b.player.underground !== null && b.rooms?.move === undefined && b.leaving === undefined

/** Whether a step on he would have to go down to fit, or stands under something now. */
function ducks({ level, breach: b }: BreachAct, input: FirstPersonInput): boolean {
  const w = worldOf(level), yaw = b.player.yaw + input.yawDelta, feet = feetOf(level, b.player)
  return b.player.underground === null && [0, 0.35, 0.7, 1.1].some((m) => { const p = { x: b.player.at.x - Math.sin(yaw) * m, z: b.player.at.z - Math.cos(yaw) * m }, f = floorAt(w, p, feet); return !fitsAt(w, p, f, PLAYER.radius, HEIGHTS.you.stand) && fitsAt(w, p, f, PLAYER.radius, HEIGHTS.you.crouch) })
}

/** R401 (playtest far-9): sneaks and fires at no animal; bitten, he fires once at the sky; `each`: and whenever one comes at him, not oftener than every three seconds. */
function firesUp(each: boolean, rides: boolean, waysIn: WaysIn): (act: BreachAct, still?: number) => FirstPersonInput {
  const hides = player('never', rides, waysIn)
  let done = -1, up = -1
  return (act, still) => {
    const b = act.breach, tick = b.tick as number, input = hides(act, still), bit = (b.hurt?.at as number | undefined) ?? -1
    const comes = each && hunters(b).some((a) => distance(a.at, b.player.at) < 16 && b.prowl?.find((m) => m.pack === a.pack)?.knows === 'coming') && tick - done > 3 * TICK_HZ
    if (up < 0 && free(b) && has(b) > 0 && ((bit > done && tick - bit < 3 * TICK_HZ) || comes)) up = tick
    if (up < 0) return Math.abs(b.player.pitch) > 0.6 ? { ...input, pitchDelta: -b.player.pitch } : input
    if ((b.hands?.shotAt as number | undefined ?? -1) >= up || tick - up > 2 * TICK_HZ || !free(b)) { done = tick; up = -1; return { ...IDLE_INPUT, pitchDelta: -b.player.pitch } }
    return { ...IDLE_INPUT, pitchDelta: 1.2 - b.player.pitch, fire: b.player.pitch > 1 && (tick - up) % 4 < 2 }
  }
}

/** A player: the state in, his hands out. */
export function player(way: Way, rides = false, waysIn?: WaysIn): (act: BreachAct, still?: number) => FirstPersonInput {
  if (way === 'never') { const hides = player('sneak', rides, waysIn); return (act, still) => ({ ...hides(act, still), fire: false, aim: false }) }
  if (way === 'sky' || way === 'skies') return firesUp(way === 'skies', rides, waysIn)
  // One who looks after himself goes some way for a first-aid box he knows of; those who run or shoot their way through take what they come by.
  const MIND: BotMind = { ...FRESH_MIND, ...(waysIn === undefined ? {} : { waysIn }) }, CAREFUL: DriverMind = { ...FRESH_DRIVER, sneak: { ...FRESH_DRIVER.sneak, bot: { ...MIND, cares: 45 } } }
  let drive: DriverMind = CAREFUL, bot: BotMind = MIND, aim: { id: ActorId; since: number } | null = null
  let stand: { faces: number; since: number; hot: number } | null = null, over = -1e9
  const aims = (act: BreachAct, most: number): FirstPersonInput | null => {
    const b = act.breach, seen = free(b) && has(b) > 0 ? inSight(act).filter((a) => distance(a.at, b.player.at) <= most) : [], tick = b.tick as number
    aim = seen.length === 0 ? null : seen.some((a) => a.id === aim?.id) ? aim : { id: seen[0]!.id, since: tick }
    return aim === null ? null : shoots(act, b.actors[aim.id]!, tick - aim.since)
  }
  const loads = (act: BreachAct): FirstPersonInput | null => {
    const b = act.breach, near = Math.min(Infinity, ...hunters(b).map((a) => distance(a.at, b.player.at)))
    if (!free(b) || near < 14 || b.rounds >= 4 || (b.hands?.loose ?? 0) === 0) return null
    const h = withHands(b, { ...IDLE_INPUT }, null)
    return h.open === true || h.swap === true ? h : null
  }
  const sneaks = (act: BreachAct, drives: boolean): FirstPersonInput => { const s = nextDriverStep(act, 0.7, drive, drives); drive = s.mind; return s.input }
  const upright = (act: BreachAct): FirstPersonInput => {
    const step = nextBreachStep(act, NIGHT_PLAYERS.firstTimer, 'escape', 'firstTimer', bot)
    bot = step.mind
    // Upright, but where nobody stands: under a stable's rail he goes down like anyone.
    return walksOn(act) ?? { ...step.input, crouch: step.input.crouch && ducks(act, step.input), sprint: step.input.moveZ > 0 && (way === 'run' || step.input.sprint) }
  }
  /** Till when he goes on upright: the careful feet stood two minutes on one spot, as they do below where something waits over a hatch, and a person would try another way. */
  let rode = -1e9
  let dodge = { yaw: 0, until: -1e9, n: 0 }, bold = -1, read = 0, other = -1, shuns: BotMind['rooms']
  const afresh = (m: BotMind): BotMind => (shuns === undefined ? m : { ...m, rooms: shuns })
  return (act, still = 0) => {
    const b = act.breach, tick = b.tick as number
    // R384: a trolley that stands before him in a tunnel he takes, where that is asked.
    if (b.rooms?.ride !== undefined) rode = tick
    // Off it again he goes on on his feet.
    const ride = rides && (rode === tick || tick - rode > 60 * TICK_HZ) ? ridesTrolley(act) : null
    if (ride !== null) return ride
    // Against a wall where he takes the way to be, upright, he looks at the paper afresh, as one does who sees the wall.
    if (still < 40 * TICK_HZ) read = 0
    else if (still - read > 40 * TICK_HZ) { read = still; bot = afresh(MIND) }
    // A minute on one spot in the open: a step back and to a side, another side each time, as one does before a log (a road, seed 19: its net had no way from beside one, and it pressed on at that for seven minutes).
    if (still > 60 * TICK_HZ && tick > dodge.until + 18 * TICK_HZ && (free(b) || below(b))) dodge = { yaw: b.player.yaw + Math.PI + [0.6, -0.6, 1.3, -1.3][dodge.n % 4]!, until: tick + 1.6 * TICK_HZ, n: dodge.n + 1 }
    if (tick < dodge.until && (free(b) || below(b))) return { ...IDLE_INPUT, moveZ: 1, yawDelta: Math.atan2(Math.sin(dodge.yaw - b.player.yaw), Math.cos(dodge.yaw - b.player.yaw)) }
    // Longer still, at one way in or before a house (the safari lodge, seed 9): he tries another.
    if (still > 160 * TICK_HZ && tick > other && b.rooms !== undefined && b.player.underground === null) {
      other = tick + 120 * TICK_HZ
      const in_ = bot.rooms ?? drive.sneak.bot.rooms
      if (in_ !== undefined && in_.by >= 0) { shuns = { zone: in_.zone, by: -1, shunned: [...(shuns?.shunned ?? []), { by: in_.by, until: tick + 900 * TICK_HZ }] }; bot = afresh(MIND); drive = { ...CAREFUL, sneak: { ...CAREFUL.sneak, bot: afresh(CAREFUL.sneak.bot) } } }
    }
    if (still > 100 * TICK_HZ && tick > bold) { bold = tick + 45 * TICK_HZ; drive = { ...CAREFUL, sneak: { ...CAREFUL.sneak, bot: afresh(CAREFUL.sneak.bot) } }; stand = null; over = tick }
    if (tick < bold) return aims(act, 8) ?? upright(act)
    if (way === 'sneak' || way === 'driver') return sneaks(act, way === 'driver')
    if (way === 'run') return aims(act, 6) ?? upright(act)
    if (way === 'shoot') return aims(act, STAND.litMetres) ?? (walksOn(act) === null ? loads(act) : null) ?? upright(act)
    if (way === 'turns') return (gunRounds(b).rifle !== null && has(b) > 0 ? aims(act, STAND.litMetres) : null) ?? (walksOn(act) === null ? loads(act) : null) ?? sneaks(act, true)
    if (way === 'clever') return (has(b) > 2 ? aims(act, 14) : null) ?? (walksOn(act) === null ? loads(act) : null) ?? sneaks(act, true)
    // With a wall at his back while a hunter is about, for as long as he has rounds.
    if (!free(b) || has(b) === 0) stand = null
    else if (stand === null && tick - over > 60 * TICK_HZ && tick % 15 === 0 && hunters(b).some((a) => distance(a.at, b.player.at) < 40)) { const s = standAt(act, b.player.at); if (s.back >= 100) stand = { faces: s.faces, since: tick, hot: tick } }
    if (stand !== null) {
      const shot = aims(act, STAND.litMetres)
      if (shot !== null) { stand.hot = tick; return shot }
      if (tick - stand.since > 200 * TICK_HZ || (tick - stand.since > 20 * TICK_HZ && tick - stand.hot > 25 * TICK_HZ)) { stand = null; over = tick } else {
        const off = Math.atan2(Math.sin(stand.faces - b.player.yaw), Math.cos(stand.faces - b.player.yaw))
        return loads(act) ?? withHands(b, { ...IDLE_INPUT, yawDelta: Math.max(-0.12, Math.min(0.12, off)) }, null)
      }
    }
    return aims(act, 10) ?? sneaks(act, false)
  }
}
