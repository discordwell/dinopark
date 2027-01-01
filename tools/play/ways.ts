/**
 * The night across the island by seven ways of getting through it, on the same islands: what each costs, how many rounds each finds and needs, how often he
 * begins again (docs/play/wise-1's table; home/hunted, R372).
 *
 *   node tools/play/ways.ts <sneak|driver|clever|run|shoot|stand|turns|never|sky|skies> <seed> [days=16] [minutes=120] [--trace] [--states=DIR] [--roads=DIR] [--from=FILE]
 *
 * sneak and driver are journey.ts's. run: upright, running whenever he can, shoots only what is on him. shoot: gunner.ts's, upright, shoots what he
 * sees with the rounds he has found. stand: stand.ts's, his back to a wall now and again, with the rounds he has found and no others. clever: sneaks
 * and drives, and shoots a hunter within 14 m that he sees while he has more than two rounds. turns: a playtester's way (far-5): hides till he has the
 * carbine, and from there on shoots whatever hunter he sees, going on as he did. A row of JSON a night. ISLES: a folder the islands are kept in.
 * --roads keeps the night as it stands at the end of each area (WAY-SEED-LEG.v8); --from plays the one road that comes after such a night, and ends with it, or with his death on it.
 * --lamp=on gives him the hand lamp from the first and has it burn all night, --lamp=found from the siren of his second area on, where he might have found one (R381); without it he has none, for no scripted player looks behind a machine.
 * --in=own|pens: into each area's hall by its own way down, minding what lives there if he is one who sneaks (R402, src/core/scripted/mindsTheWay.ts), or never by it; without it, by whichever way costs him least. `own` in a row: what he met there.
 * With --states the last half minute before each death is kept too, a state every two seconds (ways-WAY-SEED-diesK-SECONDS.json), and the tick before it (-00).
 */
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs'
import { deserialize, serialize } from 'node:v8'
import { IDLE_INPUT, type BreachState, type FirstPersonInput } from '../../src/contract/breach.ts'
import type { BreachAct, GameEvent } from '../../src/contract/game.ts'
import type { ActorId } from '../../src/contract/ids.ts'
import { advanceBreach } from '../../src/core/acts/breach.ts'
import { playIsle } from '../../src/core/areas/play.ts'
import type { Isle } from '../../src/core/areas/state.ts'
import { landingZoo } from '../../src/core/areas/zoo.ts'
import { withOneNight } from '../../src/core/breach/oneNight.ts'
import { looseNow } from '../../src/core/breach/looseRounds.ts'
import { gunRounds } from '../../src/core/breach/ownHands.ts'
import { TICK_HZ } from '../../src/core/data/scale.ts'
import { collidersIn } from '../../src/core/geom/colliders.ts'
import { distance } from '../../src/core/geom/vec2.ts'
import { feetOf, fitsAt, floorAt, worldOf } from '../../src/core/ground/world.ts'
import { PLAYER } from '../../src/core/data/breach.ts'
import { HEIGHTS } from '../../src/core/data/ground.ts'
import { legOver } from '../../src/core/journey/clock.ts'
import { packHolds, aidAt } from '../../src/core/breach/power.ts'
import { BINDING } from '../../src/core/data/ownHands.ts'
import { cellCentreWorld } from '../../src/core/ids.ts'
import { cutJourney, layingOf, nextLeg } from '../../src/core/journey/legs.ts'
import { FRESH_MIND, nextBreachStep, type BotMind } from '../../src/core/scripted/breachBot.ts'
import { FRESH_DRIVER, nextDriverStep, type DriverMind } from '../../src/core/scripted/driverBot.ts'
import { withHands } from '../../src/core/scripted/ownHandsBot.ts'
import { walksOn } from '../../src/core/scripted/walksOn.ts'
import { ridesTrolley } from '../../src/core/scripted/ridesTrolley.ts'
import { mindsTheWay } from '../../src/core/scripted/mindsTheWay.ts'
import { inTheLift } from '../../src/core/breach/underChair.ts'
import { onTheWay } from '../../src/core/breach/wayPlaces.ts'
import { inATunnel } from '../../src/core/breach/aloft.ts'
import { atTheDoor } from '../../src/core/testing/cut.ts'
import { NIGHT_PLAYERS } from '../../src/core/testing/night.ts'
import { STAND, hunters, inSight, shoots, standAt } from './stand.ts'

/** One who looks after himself goes some way for a first-aid box he knows of; those who run or shoot their way through take what they come by. */
const IN = process.argv.find((a) => a.startsWith('--in='))?.slice(5) as BotMind['waysIn'], MIND: BotMind = { ...FRESH_MIND, ...(IN === undefined ? {} : { waysIn: IN }) }
const CAREFUL: DriverMind = { ...FRESH_DRIVER, sneak: { ...FRESH_DRIVER.sneak, bot: { ...MIND, cares: 45 } } }

/** `--arch=open`: the bars of his yards' arches stand up from the first (R465), for the comparison. */
const ARCH = process.argv.find((a) => a.startsWith('--arch='))?.slice(7)

/** `never` is sneak with no finger on the trigger: sneak itself fires at what is on him, a few times a night. */
type Way = 'sneak' | 'driver' | 'run' | 'shoot' | 'stand' | 'clever' | 'turns' | 'never' | 'sky' | 'skies'

export function isleOf(seed: number, days: number): Isle {
  const dir = process.env.ISLES, file = `${dir}/${seed}-${days}.v8`
  if (dir && existsSync(file)) return deserialize(readFileSync(file)) as Isle
  const { isle } = playIsle(seed, landingZoo(seed), 'sensible', days, { desk: 'good' })
  if (dir) { mkdirSync(dir, { recursive: true }); writeFileSync(`${file}.${process.pid}`, serialize(isle)); renameSync(`${file}.${process.pid}`, file) }
  return isle
}

const has = (b: BreachState): number => { const g = gunRounds(b); return g.revolver + (g.rifle ?? 0) + (b.hands?.loose ?? 0) }
/** Not a live round in either gun, whatever his coat holds. */
const clicks = (b: BreachState): boolean => { const g = gunRounds(b); return g.revolver + (g.rifle ?? 0) === 0 }
/** The loose rounds of this leg he has not taken. */
const leftLying = ({ level, breach: b }: BreachAct): number => looseNow(level, b).reduce((m, r) => m + (b.hands?.taken.includes(r.id) === true ? 0 : r.rounds), 0)
const free = (b: BreachState): boolean => b.opening === null && b.armed && b.player.inside === null && b.player.underground === null && b.player.up === undefined && b.leaving === undefined && b.rooms?.move === undefined && b.player.jeep === undefined

/** On his feet below ground, at nothing. */
const below = (b: BreachState): boolean => b.player.underground !== null && b.rooms?.move === undefined && b.leaving === undefined

/** Whether a step on he would have to go down to fit, or stands under something now. */
function ducks({ level, breach: b }: BreachAct, input: FirstPersonInput): boolean {
  const w = worldOf(level), yaw = b.player.yaw + input.yawDelta, feet = feetOf(level, b.player)
  return b.player.underground === null && [0, 0.35, 0.7, 1.1].some((m) => { const p = { x: b.player.at.x - Math.sin(yaw) * m, z: b.player.at.z - Math.cos(yaw) * m }, f = floorAt(w, p, feet); return !fitsAt(w, p, f, PLAYER.radius, HEIGHTS.you.stand) && fitsAt(w, p, f, PLAYER.radius, HEIGHTS.you.crouch) })
}

/** Where he is with the road's jeep, for a line of the trace. */
function atTheJeepNow({ breach: b }: BreachAct): string {
  const n = b.jeeps?.[0], s = b.player.jeep, ago = (t: number): number => Math.round((b.tick - t) / TICK_HZ)
  if (n === undefined) return 'no jeep'
  if (s === undefined) return n.dead !== undefined ? `on foot, ${distance(n.at, b.player.at).toFixed(0)} m from it, stopped ${ago(n.dead as number)} s ago` : `on foot, ${distance(n.at, b.player.at).toFixed(0)} m from it, ${n.runs ? 'running' : 'not started'}`
  if (s.leaves !== undefined) return 'getting down'
  if (n.dead !== undefined) return `in it, stopped ${ago(n.dead as number)} s ago`
  if (!n.runs) return `in it ${ago(s.since as number)} s, at the key`
  return `drives at ${(n.road?.pace ?? 0).toFixed(1)}${n.met !== undefined && n.met.gone !== true ? ', something stands across' : ''}${n.sill !== undefined ? ', one at the window' : ''}`
}
/** The dressings that are left on this leg, the nearest first. */
function dressings({ level, breach: b }: BreachAct): readonly { readonly what: string; readonly m: number }[] {
  const off = (p: { readonly x: number; readonly z: number }): number => Math.round(distance(p, b.player.at))
  return [...looseNow(level, b).filter((r) => r.what === 'roll' && b.hands?.taken.includes(r.id) !== true).map((r) => ({ what: 'roll', m: off(r.at) })), ...(level.lie ?? []).flatMap((d, k) => (packHolds(level, b, k) ? [{ what: 'pack', m: off(d.at) }] : [])), ...level.stations.filter((x) => x.aid === true && aidAt(level, b, x.cell)).map((x) => ({ what: 'box', m: off(cellCentreWorld(x.cell, level.cellWorldMetres)) }))].sort((x, y) => x.m - y.m)
}

/** R401 (playtest far-9): sneaks and fires at no animal; bitten, he fires once at the sky; `each`: and whenever one comes at him, not oftener than every three seconds. */
function firesUp(each: boolean, rides: boolean): (act: BreachAct, still?: number) => FirstPersonInput {
  const hides = player('never', rides)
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
export function player(way: Way, rides = false): (act: BreachAct, still?: number) => FirstPersonInput {
  if (way === 'never') { const hides = player('sneak', rides); return (act, still) => ({ ...hides(act, still), fire: false, aim: false }) }
  if (way === 'sky' || way === 'skies') return firesUp(way === 'skies', rides)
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

export function playNight(seed: number, days: number, way: Way, most: number, say: (text: string) => void = () => {}, keep?: string, roads?: string, from?: string, watch?: (act: BreachAct, events: readonly GameEvent[], tick: number) => void, lamp?: string, trolley = false, /** What he does in place of what the way has him do. */ rather: (act: BreachAct, said: FirstPersonInput) => FirstPersonInput = (_, said) => said) {
  const isle = isleOf(seed, days), cut = cutJourney(isle)
  if (cut === null) return { way, seed, days, ended: 'no night' }
  let act: BreachAct = from !== undefined ? nextLeg(isle, deserialize(readFileSync(from)) as BreachAct) : { ...withOneNight(atTheDoor(cut.act), { built: cut.built, how: layingOf(isle, cut.act.journey!) }), journey: cut.act.journey! }
  /** The last half minute, a state every two seconds; how long he has bled with nothing after him that he knew of, and of that with a dressing in his coat. */
  let past: BreachAct[] = [], calm = { bled: 0, had: 0 }
  let plays = player(way, trolley), ticks = 0, stood = { at: act.breach.player.at, since: 0 }
  const by: Record<string, number> = {}, whose = (e: { by?: unknown }): string => { const a = typeof e.by === 'number' ? act.breach.actors[e.by] : undefined, k = e.by === 'headline' ? 'the big one' : a === undefined ? String(e.by) : a.pack === null ? `large ${a.kind}` : a.kind; by[k] = (by[k] ?? 0) + 1; return k }
  const hunts = new Map<number, { readonly since: number; readonly sprung: boolean }>(), ended: Record<string, number> = {}
  const n = { /** Through a keepers' gate or the small door of a pen, in or out; ticks in his keepers' tunnels. */ pens: 0, tunnel: 0, fired: 0, hit: 0, found: 0, hurts: 0, saves: 0, again: 0, dry: 0, /** Ticks armed with both guns empty; loose rounds left lying, over all the legs. */ unloaded: 0, leftLying: 0, armed: 0, still: 0, low: 0, below: 0, jeep: 0, near: 0, chased: 0, bled: 0, dressed: 0, comes: 0, men: 0, /** Pairs that went about him knowing his gun; of those, that were on him from where they lay; pairs that came as ever. */ plans: 0, sprung: 0, plain: 0, /** In his tunnels: how often a pair followed him to a way in, one of it was in there, and it bit him there; how often one over a grate growled down at him. */ followed: 0, inThere: 0, bitThere: 0, growled: 0, /** Iron grates that gave under something heavy, that came down, and came down on him; holes he climbed by. */ gives: 0, brokeIn: 0, brokeOn: 0, climbed: 0, fell3: 0, /** Ticks over 25 ms and over 60 ms, and the longest. */ slow: 0, stalls: 0, longest: 0 }, down: Record<string, number> = {}, legs: Record<string, unknown>[] = []
  const lies = (a: BreachAct): number => looseNow(a.level, a.breach).reduce((m, r) => m + r.rounds, 0) + a.level.stations.reduce((m, x) => m + ((x as { rounds?: number }).rounds ?? 0), 0)
  let leg = { ticks: 0, hurts: 0, again: 0, fired: 0, found: 0, came: has(act.breach), lay: lies(act), again0: 0 }
  let atJeep: number | undefined
  /** Where the feet stand a minute: what is round him there, and the state itself, for the page (`?state=look-states/ways-WAY-SEED-n.json`). */
  let kept = 0
  const stands = (a: BreachAct, name: string): void => {
    const { at } = a.breach.player, feet = feetOf(a.level, a.breach.player), r = 1.6
    const by = [...new Set(collidersIn(worldOf(a.level).set, { min: { x: at.x - r, z: at.z - r }, max: { x: at.x + r, z: at.z + r } }, (c) => c.blocksMove).map((c) => `${c.id}${c.band === undefined ? '' : ` ${c.band.from.toFixed(1)}..${c.band.to.toFixed(1)}`}`))]
    say(`  stands ${name}-${kept} at ${at.x.toFixed(2)},${at.z.toFixed(2)} feet ${feet.toFixed(2)} among ${by.slice(0, 12).join(' | ')}`)
    if (keep !== undefined) { mkdirSync(keep, { recursive: true }); writeFileSync(`${keep}/ways-${name}-${kept}.json`, JSON.stringify(a)) }
    kept++
  }
  const how = (e: { by?: unknown }): string => {
    const b = act.breach, a = typeof e.by === 'number' ? b.actors[e.by] : undefined, m = b.prowl?.find((x) => x.pack === a?.pack), left = dressings(act)
    return `${atTheJeepNow(act)}; ${m === undefined ? 'no pair' : `${m.leads !== undefined ? 'sprung' : m.knows} ${Math.round((b.tick - (m.since as number)) / TICK_HZ)} s`}; ${b.player.stance}; ${b.hurt === undefined ? 'whole' : `hurt ${Math.round((b.tick - (b.hurt.at as number)) / TICK_HZ)} s, ${Math.round(calm.bled / TICK_HZ)} s of them calm`}, ${b.hands?.roll === true ? 'a roll' : 'no roll'}${calm.had > 0 ? ` (could wind it for ${Math.round(calm.had / TICK_HZ)} s)` : ''}; rounds ${has(b)}; dressings left ${left.slice(0, 3).map((x) => `${x.what} ${x.m} m`).join(', ') || 'none'}`
  }
  const where = (a: BreachAct): string => `${Math.round(a.breach.player.at.x)},${Math.round(a.breach.player.at.z)}`
  const name = (a: BreachAct): string => { const l = a.journey!.leg; return l.kind === 'area' ? l.area : 'road' }
  const done = (): void => { const lying = leftLying(act); n.leftLying += lying; legs.push({ leg: name(act), lying, minutes: Math.round(leg.ticks / TICK_HZ / 6) / 10, hurts: leg.hurts, again: leg.again, fired: leg.fired, found: leg.found, came: leg.came, lay: leg.lay, left: has(act.breach) }) }
  /** The minute of the night, and the leg, in which one of his men was heard of (menHeard.ts). */
  const men: string[] = []
  /** What he met in the areas' own ways down, how often he went in by one, and the seconds he was in them. */
  const own: Record<string, number> = {}
  const row = (ended_: string | null) => ({ own, menHeard: men, by, hunts: ended, way, seed, days, ended: ended_, areas: cut.act.journey!.areas.length, minutes: Math.round(ticks / TICK_HZ / 6) / 10, ...n, down, downAll: Object.values(down).reduce((x, y) => x + y, 0), left: has(act.breach), legs })
  n.men = act.breach.withYou.length
  for (; ticks < most * 60 * TICK_HZ; ticks++) {
    const before = has(act.breach), said = rather(act, plays(act, ticks - stood.since)), input = IN === 'own' && (way === 'sneak' || way === 'driver' || way === 'clever' || way === 'never') ? mindsTheWay(act, said) : said, t0 = performance.now(), next = advanceBreach(act, input), took = performance.now() - t0
    if (took > 25) n.slow++
    if (took > 60) n.stalls++
    n.longest = Math.max(n.longest, Math.round(took))
    if (!next.ok) throw new Error('the rules refused a step')
    leg.ticks++
    if (onTheWay(act.level, act.breach.player) !== null || inTheLift(act.level, act.breach) !== null) own.seconds = Math.round(((own.seconds ?? 0) + 1 / TICK_HZ) * 1000) / 1000
    let shots = 0, again = false
    const bit = next.events.some((e) => e.kind === 'hurt' || e.kind === 'guardSaves' || e.kind === 'reloaded') || act.breach.hurt?.at === act.breach.tick - 1
    for (const e of next.events as readonly { kind: string; hit?: unknown; by?: string; actor?: number }[]) {
      if (e.kind === 'way') { const k = (e as unknown as { way: string; what: string }), at = `${k.way} ${k.what}`; own[at] = (own[at] ?? 0) + 1 }
      // By the high land's cable: the brake let go, what came under him and did, and the way in as with the others'.
      if (e.kind === 'cable' && inTheLift(act.level, act.breach) !== null) { const { what } = e as unknown as { what: string }; if (what !== 'tooth') { own[`cable ${what}`] = (own[`cable ${what}`] ?? 0) + 1; if (what === 'lands') own['in by cable'] = (own['in by cable'] ?? 0) + 1 } }
      if (e.kind === 'keeperGate' && (e as unknown as { below?: true }).below !== true) n.pens++
      if (e.kind === 'wentDown' && onTheWay(act.level, next.state.act === 'breach' ? next.state.breach.player : act.breach.player) !== null) { const at = `in by ${onTheWay(act.level, (next.state as BreachAct).breach.player)!.way}`; own[at] = (own[at] ?? 0) + 1 }
      if (e.kind === 'shot') { shots++; if (e.hit !== null) n.hit++ }
      if (e.kind === 'actorDown' && e.by === 'you') { const k = act.breach.actors[e.actor!]?.kind ?? '?'; down[k] = (down[k] ?? 0) + 1 }
      if (e.kind === 'hurt') { n.hurts++; leg.hurts++; say(`${name(act)} ${Math.round(leg.ticks / TICK_HZ)} s hurt by ${whose(e)} at ${where(act)}: ${how(e)}`) }
      if (e.kind === 'guardSaves') { n.saves++; say(`${name(act)} ${Math.round(leg.ticks / TICK_HZ)} s a man for ${whose(e)}: ${how(e)}`) }
      if (e.kind === 'hit' && (e as { hit: { takenBy?: string } }).hit.takenBy === 'player') {
        say(`${name(act)} ${Math.round(leg.ticks / TICK_HZ)} s killed by ${whose(e)}: ${how(e)}`)
        if (keep !== undefined) { mkdirSync(keep, { recursive: true }); [...past, act].forEach((a, k) => writeFileSync(`${keep}/ways-${way}-${seed}-dies${n.again}-${String((past.length - k) * 2).padStart(2, '0')}.json`, JSON.stringify(a))) }
      }
      if (e.kind === 'mended') n.dressed++
      if (e.kind === 'manHeard') men.push(`${(ticks / TICK_HZ / 60).toFixed(1)} ${name(act)}`)
      if (e.kind === 'leap') n.comes++
      if (e.kind === 'grateGives') n.gives++
      if (e.kind === 'climbsHole') { n.climbed++; say(`${name(act)} ${Math.round(leg.ticks / TICK_HZ)} s climbs by a hole at ${where(act)}`) }
      if (e.kind === 'breaksIn') { n.brokeIn++; if ((e as { him?: boolean }).him === true) n.brokeOn++; say(`${name(act)} ${Math.round(leg.ticks / TICK_HZ)} s something heavy breaks in, he at ${where(act)}`) }
      if (e.kind === 'reloaded') { n.again++; leg.again++; again = true; say(`${name(act)} ${Math.round(leg.ticks / TICK_HZ)} s begins again, was at ${where(act)}`) }
    }
    n.fired += shots; leg.fired += shots
    if (next.state.act !== 'breach') { done(); return row(next.state.act === 'ending' ? (next.state.card.out ?? next.state.card.ending) : next.state.act) }
    { const minds = act.breach.prowl; next.state.breach.prowl?.forEach((m, k) => { const w = minds?.[k]; if (m.inside === undefined || w?.pack !== m.pack) return; if (w.inside === undefined) { n.followed++; say(`${name(act)} ${Math.round(leg.ticks / TICK_HZ)} s followed to ${m.inside.by}`) } if (m.inside.went !== undefined && w.inside?.went === undefined) n.inThere++ })
      if (next.events.some((e) => e.kind === 'hurt') && minds?.some((m) => m.inside?.went !== undefined) === true) n.bitThere++
      n.growled += next.events.filter((e) => e.kind === 'growlsDown').length }
    { const then: BreachAct = next.state, was = act.breach.prowl, now = then.breach.prowl; now?.forEach((m, k) => { const w = was?.[k]; if (w === undefined || w.pack !== m.pack || w.knows === m.knows) return; if (m.knows === 'shy' && m.gun?.plan !== undefined) n.plans++; if (w.knows === 'coming') { const h = hunts.get(m.pack); if (h !== undefined) { const alive = (x: BreachState): number => x.actors.filter((a) => a.pack === m.pack && a.mode !== 'dead').length, lost = [alive(act.breach), alive(then.breach)], how = `${h.sprung ? 'sprung' : 'plain'} ${bit ? 'bit' : lost[1]! < lost[0]! || m.knows === 'shy' ? 'shot' : `lost`}`; ended[how] = (ended[how] ?? 0) + 1; hunts.delete(m.pack) } }
      if (m.knows === 'coming') hunts.set(m.pack, { since: ticks, sprung: m.leads !== undefined })
      if (m.knows === 'coming') { if (m.leads !== undefined) { n.sprung++; say(`${name(act)} ${Math.round(leg.ticks / TICK_HZ)} s sprung ${m.gun?.plan ?? '?'} from ${Math.min(...then.breach.actors.filter((a) => a.pack === m.pack && a.mode !== 'dead').map((a) => distance(a.at, act.breach.player.at))).toFixed(0)} m`) } else n.plain++ } }) }
    if (n.fell3 === 0 && (next.state.breach.hands?.fell ?? 0) >= 3) n.fell3 = Math.round(ticks / TICK_HZ / 6) / 10
    if (from !== undefined && again) { done(); return row('again') }
    act = next.state
    if (ARCH === 'open' && act.breach.rooms !== undefined && act.breach.rooms.arches === undefined && act.level.land?.below !== undefined) act = { ...act, breach: { ...act.breach, rooms: { ...act.breach.rooms, arches: act.level.land.below.mouths.map(() => 1) } } }
    if (lamp !== undefined && (lamp === 'on' || act.journey!.seen.length > 2 || (act.journey!.seen.length === 2 && act.level.relays.every((x) => act.breach.relaysOn[x.id] === true))) && act.breach.hands !== undefined && act.breach.hands.lamp?.on !== true) act = { ...act, breach: { ...act.breach, hands: { ...act.breach.hands, lamp: { on: true, at: act.breach.tick, told: true } } } }
    watch?.(act, next.events, ticks)
    const b = act.breach, gained = has(b) - before + shots
    if (!again && gained > 0 && b.opening === null) { n.found += gained; leg.found += gained }
    if (b.hurt !== undefined) n.bled++
    if (b.hurt === undefined || again) calm = { bled: 0, had: 0 }
    else if (b.tick - Math.max(b.hurt.at, b.hurt.mindedAt ?? 0) >= BINDING.quietSeconds * TICK_HZ) calm = { bled: calm.bled + 1, had: calm.had + (b.hands?.roll === true ? 1 : 0) }
    if (b.jeeps?.[0]?.dead !== undefined && b.tick - (b.jeeps[0].dead as number) === 20 * TICK_HZ) say(`${name(act)} ${Math.round(leg.ticks / TICK_HZ)} s ${new Set(hunters(b).filter((a) => distance(a.at, b.jeeps![0]!.at) < 30).map((a) => a.pack)).size} pairs at the jeep, he is ${distance(b.player.at, b.jeeps[0].at).toFixed(0)} m off`)
    if (ticks % (2 * TICK_HZ) === 0) past = [...past.slice(-14), act]
    if (b.jeeps?.[0] !== undefined && (b.player.jeep !== undefined) !== (atJeep !== undefined)) { say(`${name(act)} ${Math.round(leg.ticks / TICK_HZ)} s ${b.player.jeep !== undefined ? 'gets in' : `down after ${Math.round((ticks - atJeep!) / TICK_HZ)} s`}${b.hurt === undefined ? '' : ', hurt'}${b.hands?.roll === true ? ', a roll' : ''}, ${b.jeeps[0].bitten ?? 0} bites at the window`); atJeep = b.player.jeep !== undefined ? ticks : undefined }
    if (b.armed) { n.armed++; if (has(b) === 0) n.dry++; if (clicks(b)) n.unloaded++ }
    if (b.player.underground !== null) n.below++
    else if (inATunnel(act.level, b.player)) n.tunnel++
    else if (b.player.jeep !== undefined) n.jeep++
    if (hunters(b).some((a) => distance(a.at, b.player.at) < 20)) n.near++
    if (b.prowl?.some((m) => (m as { does?: string }).does === 'hunts' || (m as { hunt?: unknown }).hunt !== undefined)) n.chased++
    // Stuck: the scripted feet find no way on. What came before it counts, and the row says where.
    if (distance(b.player.at, stood.at) > 9) stood = { at: b.player.at, since: ticks }
    if (ticks - stood.since === 60 * TICK_HZ) stands(act, `${way}-${seed}`)
    if (ticks % (30 * TICK_HZ) === 0 && ticks - stood.since > 40 * TICK_HZ) say(`${name(act)} ${Math.round(leg.ticks / TICK_HZ)} s stands ${Math.round((ticks - stood.since) / TICK_HZ)} s at ${b.player.at.x.toFixed(1)},${b.player.at.z.toFixed(1)} yaw ${b.player.yaw.toFixed(2)} ${b.player.stance} stopped ${(b.player.stoppedMetres ?? 0).toFixed(1)} below ${b.player.underground !== null} inside ${b.player.inside !== null} near ${hunters(b).filter((a) => distance(a.at, b.player.at) < 30).map((a) => `${a.kind.slice(0, 4)} ${distance(a.at, b.player.at).toFixed(0)} ${a.mode}/${a.prowl?.does ?? ''}`).join('; ')}`)
    if (ticks - stood.since > 7 * 60 * TICK_HZ || leg.ticks > 30 * 60 * TICK_HZ) { done(); return { ...row('stuck'), stuckAt: [Math.round(b.player.at.x), Math.round(b.player.at.z)], below: b.player.underground !== null, rooms: (JSON.stringify(b.rooms) ?? "").slice(0, 600) } }
    if (!legOver(act)) continue
    done()
    if (from !== undefined) return row('road')
    if (roads !== undefined && act.journey!.leg.kind === 'area') { mkdirSync(roads, { recursive: true }); writeFileSync(`${roads}/${way}-${seed}-${legs.length}.v8`, serialize(act)) }
    act = nextLeg(isle, act)
    plays = player(way, trolley)
    stood = { at: act.breach.player.at, since: ticks }
    leg = { ticks: 0, hurts: 0, again: 0, fired: 0, found: 0, came: has(act.breach), lay: lies(act), again0: 0 }
  }
  done()
  return row(null)
}

if (process.argv[1]?.endsWith('play/ways.ts')) {
  const flag = (name: string): string | undefined => process.argv.find((x) => x.startsWith(`--${name}=`))?.slice(name.length + 3)
  const [, , way = 'sneak', seed = '1', days = '16', minutes = '120'] = process.argv.filter((x) => !x.startsWith('--')), r = playNight(Number(seed), Number(days), way as Way, Number(minutes), process.argv.includes('--trace') ? (text) => console.error(text) : undefined, flag('states'), flag('roads'), flag('from'), undefined, flag('lamp')) as Record<string, unknown>
  for (const k of ['bled', 'dry', 'unloaded', 'armed', 'below', 'tunnel', 'jeep', 'near', 'chased']) if (typeof r[k] === 'number') r[k] = Math.round((r[k] as number) / TICK_HZ / 6) / 10
  console.log(JSON.stringify(r))
}
