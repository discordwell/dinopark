// The one night (`&night=one`; notes/design/round-13/night-rules.md): what it does to a player, by how he plays.
//
// Nights played natively (nightPlay.ts, the page's own session) by a scripted player: `sneak` (src/core/scripted/sneakBot.ts:
// looks, waits, crosses), `runner` (the first-timer, running whenever he can), `shoot` (gunner.ts: upright, and shoots what he sees with the rounds he finds), `stand` (stand.ts: now and again he puts a wall at his back and shoots what comes), or any of batch.ts's (firstTimer, skilled..).
//
// A meeting is a pair of hunters and you within MEET.near metres of each other with nothing walling you apart, or within
// MEET.close however you stand; it ends when it has been farther than MEET.far for MEET.over seconds, or the pair is dead. Each ends:
//   unnoticed: it never lifted its head for you; looked: it noticed something, looked and let it go;
//   lost: it searched for you or came at you, and lost you, with no blow and no shot; fought: you shot at it;
//   hurt: one of it landed a blow on you or a man.
//
// R287, R294: `--places=own` is scripted builders' zoos with gondolas and all of the garden in them, `bare` the same zoos with none of it: what the
// night takes of what he built. `--policy=rider` is the sneaker who rides once where it saves him enough of the way, `rides` one who rides at the
// first station near. `--without=lamp,lines` leaves those out of `own`.
// R326: `--places=coaster` is scripted zoos with a coaster too, `--policy=sender` the sneaker who once lets its train off and goes on his way, `climber` one who looks about from
// the head of its climb first; `--without=coaster` takes it away again.
//
//   node tools/play/one-night.ts --policy=sneak [--places=compact,sprawling,exposed,built] [--seeds=1-10]
//        [--minutes=40] [--jobs=6] [--json] [--trace]
//   --set=hunt.runHeardMetres:24,linger.seconds:60: numbers of PROWLERS (src/core/data/prowl.ts) turned for this run
//   --trace (with --one): a line for each change of what a pair within 60 m knows, and each shot, blow and lever
import { spawn } from 'node:child_process'
import { availableParallelism } from 'node:os'
import type { Actor, BreachState } from '../../src/contract/breach.ts'
import type { BreachAct, GameEvent, GameState } from '../../src/contract/game.ts'
import type { PackId, Seed } from '../../src/contract/ids.ts'
import { IDLE_INPUT } from '../../src/contract/breach.ts'
import { playIsle } from '../../src/core/areas/play.ts'
import { landingZoo } from '../../src/core/areas/zoo.ts'
import { startJourney } from '../../src/core/journey/areas.ts'
import { layLeg, onToLeg } from '../../src/core/journey/legs.ts'
import { withOneNight } from '../../src/core/breach/oneNight.ts'
import { eyeOf, seenShare, topOfYou } from '../../src/core/ground/sight.ts'
import { huntsBySight } from '../../src/core/breach/sight.ts'
import { PROWLERS } from '../../src/core/data/prowl.ts'
import { TICK_HZ } from '../../src/core/data/scale.ts'
import { distance } from '../../src/core/geom/vec2.ts'
import { FRESH_SNEAK, nextSneakStep } from '../../src/core/scripted/sneakBot.ts'
import { FRESH_RIDER, nextRiderStep } from '../../src/core/scripted/riderBot.ts'
import { FRESH_SENDER, nextSenderStep } from '../../src/core/scripted/senderBot.ts'
import { nightOf } from '../../src/core/frontback/night.ts'
import { withoutRides } from '../../src/core/frontback/rides.ts'
import { playRunning } from '../../src/core/running/play.ts'
import { furnished } from '../../src/core/testing/ownZoo.ts'
import { FRESH_MIND, nextBreachStep } from '../../src/core/scripted/breachBot.ts'
import { inTheLight } from '../../src/core/breach/wayLamps.ts'
import { yawOf } from '../../src/core/breach/animals/prowlRounds.ts'
import { atTheDoor } from '../../src/core/testing/cut.ts'
import { NIGHT_PLAYERS } from '../../src/core/testing/night.ts'
import { builtWayPark } from '../../src/core/testing/wayParks.ts'
import { policyNamed, type NightPolicy } from './batch.ts'
import { nightAtTheDoor } from './night.ts'
import { actionsOf, createNightPlay } from './nightPlay.ts'
import { gunner } from './gunner.ts'
import { coatFull, fellCounter, stander, type FromOnePlace } from './stand.ts'

export const MEET = { near: 28, close: 14, far: 40, over: 4 } as const
export type MeetingEnd = 'unnoticed' | 'looked' | 'lost' | 'fought' | 'hurt'
const ENDS: readonly MeetingEnd[] = ['unnoticed', 'looked', 'lost', 'fought', 'hurt']

export interface NightRow {
  readonly place: string
  readonly seed: number
  readonly policy: string
  readonly minutes: number
  readonly ended: string | null
  readonly meetings: Readonly<Record<MeetingEnd, number>>
  readonly hurts: number
  readonly menLost: number
  readonly nightsLost: number
  readonly shots: number
  /** Blows with nothing of the striker's pair heard or seen to have stirred in the three seconds before (no bark, no growl). */
  readonly unwarned: number
  /** Minutes with a hunter within MEET.near, and the share of them spent crouched or standing still. */
  readonly nearMinutes: number
  readonly lowShare: number
  readonly crouchShare: number
  /** Of those minutes, the ones with something the player built, and nothing else, between him and the nearest of them. */
  readonly behindOwn: number
  /** His rides: minutes aboard, times it died between towers, times something went along below, and hurts from the lever until a minute after he got off. */
  readonly ride: { readonly minutes: number; readonly died: number; readonly followed: number; readonly hurts: number } | null
  /** The train let off: at what minute, how many pairs ran with it, how many came to see, the minutes a hunter was within MEET.near while it was out, and hurts from then until a minute after it was home. */
  readonly sent: { readonly at: number; readonly ran: number; readonly came: number; readonly near: number; readonly hurts: number } | null
  /** Seconds from a pair's bark to its first blow, each. */
  readonly barkToBlow: readonly number[]
  /** What he shot from each one place he stood at (stand.ts). */
  readonly from: readonly FromOnePlace[]
}

function sneaker(): NightPolicy {
  return {
    name: 'sneak', sees: 'the whole state', reactionMs: 0,
    play(night, most) {
      let mind = FRESH_SNEAK
      while (!night.over && night.tick < most) {
        const step = nextSneakStep(night.state as BreachAct, NIGHT_PLAYERS.firstTimer, mind)
        mind = step.mind
        night.act(actionsOf(step.input), 1)
      }
    },
  }
}
/** The sneaker who rides his own gondola once (R294). */
function rider(always: boolean): NightPolicy {
  return {
    name: always ? 'rides' : 'rider', sees: 'the whole state', reactionMs: 0,
    play(night, most) {
      let mind = FRESH_RIDER
      while (!night.over && night.tick < most) {
        const step = nextRiderStep(night.state as BreachAct, NIGHT_PLAYERS.firstTimer, mind, always)
        mind = step.mind
        night.act(actionsOf(step.input), 1)
      }
    },
  }
}
/** The sneaker who lets the train of his own coaster off once (R326). */
function sender(climbs: boolean): NightPolicy {
  return {
    name: climbs ? 'climber' : 'sender', sees: 'the whole state', reactionMs: 0,
    play(night, most) {
      let mind = FRESH_SENDER
      while (!night.over && night.tick < most) {
        const step = nextSenderStep(night.state as BreachAct, NIGHT_PLAYERS.firstTimer, mind, climbs)
        mind = step.mind
        night.act(actionsOf(step.input), 1)
      }
    },
  }
}
/** The first-timer who runs whenever he may. */
function runner(): NightPolicy {
  return {
    name: 'runner', sees: 'the whole state', reactionMs: 0,
    play(night, most) {
      let mind = FRESH_MIND
      while (!night.over && night.tick < most) {
        const step = nextBreachStep(night.state as BreachAct, NIGHT_PLAYERS.firstTimer, 'escape', 'firstTimer', mind)
        mind = step.mind
        night.act(actionsOf({ ...IDLE_INPUT, ...step.input, sprint: step.input.moveZ > 0 && !step.input.crouch }), 1)
      }
    },
  }
}

/** `--without=lamp,lines`: kinds of piece, or the gondolas, left out of `own`. */
const LEFT_OUT: readonly string[] = (process.argv.find((a) => a.startsWith('--without='))?.slice(10) ?? '').split(',')

export function startOf(place: string, seed: number | undefined): { readonly act: BreachAct; readonly seed: number } | null {
  // The night across the island (R339): `leg0` its landing, `leg1` the road out of it, `leg2` the next area and so on, of the island a scripted player has built in twenty days.
  const leg = /^leg(\d+)$/.exec(place)
  if (leg !== null) {
    const isle = playIsle(seed ?? 1, landingZoo(seed ?? 1), 'sensible', 20, { desk: 'good' }).isle, first = layLeg(isle, startJourney(isle))
    try { return { act: leg[1] === '0' ? first : onToLeg(isle, first, Number(leg[1])), seed: seed ?? 1 } } catch { return null }
  }
  if (place === 'coaster') {
    const n = seed ?? 1, [who, days] = ([['careful', 11], ['optimiser', 14], ['follower', 16]] as const)[n % 3]!
    const { park } = playRunning(n, who, { days, leaves: true, lines: 'good', coasters: 'good' }).run
    if (!park.coasters?.length) return null
    return { act: withOneNight(atTheDoor(nightOf(LEFT_OUT.includes('coaster') ? { ...park, coasters: [] } : park, n as Seed).act)), seed: n }
  }
  if (place === 'own' || place === 'bare') {
    const n = seed ?? 1, [who, days] = ([['careful', 9], ['optimiser', 12], ['follower', 14]] as const)[n % 3]!
    const { park } = playRunning(n, who, { days, leaves: true, lines: 'good' }).run
    if ((park.lines ?? []).length === 0) return null
    const full = furnished(park), without = LEFT_OUT, his = { ...full, decor: (full.decor ?? []).filter((p) => !without.includes(p.kind)) }
    return { act: withOneNight(atTheDoor(nightOf(place === 'bare' ? withoutRides({ ...park, decor: [] }) : without.includes('lines') ? withoutRides(his) : his, n as Seed).act)), seed: n }
  }
  if (place !== 'built') return nightAtTheDoor(place, seed, { way: 'map', night: 'one' })
  const park = seed === undefined ? null : builtWayPark(seed)
  if (park === null || seed === undefined) return null
  return { act: withOneNight(atTheDoor(park.today)), seed }
}

export function playedNight(policy: NightPolicy, place: string, seedArg: number | undefined, minutes: number): NightRow | null {
  const door = startOf(place, seedArg)
  if (door === null) return null
  const meetings: Record<MeetingEnd, number> = { unnoticed: 0, looked: 0, lost: 0, fought: 0, hurt: 0 }
  const open = new Map<PackId, { worst: number; farSince: number | null }>()
  const barkAt = new Map<PackId, number>()
  const warnedAt = new Map<PackId, number>()
  const barkToBlow: number[] = []
  let [near, low, crouched, shots, unwarned, behind] = [0, 0, 0, 0, 0, 0]
  // The land alone, and with nothing on it but what he built: what is hidden by the second and not by the first is hidden by his.
  const only = (l: BreachAct['level'], own: boolean): BreachAct['level'] => ({ ...l, geometry: { ...l.geometry, colliders: own ? l.geometry.colliders.filter((c) => /^(own|line):/.test(c.id)) : [] } })
  const worlds = door.act.level.own === undefined ? null : { land: only(door.act.level, false), own: only(door.act.level, true) }
  let rode: { ticks: number; died: number; followed: number; hurts: number; off: number } | null = null
  let sent: { at: number; ran: Set<PackId>; came: Set<PackId>; near: number; hurts: number; home: number | null } | null = null
  let last = { x: 0, z: 0 }
  const fell = fellCounter()
  const worse = (pack: PackId | null, how: MeetingEnd): void => {
    const m = pack === null ? undefined : open.get(pack)
    if (m !== undefined) m.worst = Math.max(m.worst, ENDS.indexOf(how))
  }
  const stirred = (b: BreachState, pack: PackId, pair: readonly Actor[]): MeetingEnd => {
    const mind = b.prowl?.find((m) => m.pack === pack)
    if (mind !== undefined) return mind.knows === 'coming' || mind.knows === 'searching' ? 'lost' : mind.knows === 'curious' ? 'looked' : 'unnoticed'
    const att = pair.map((a) => b.attention[a.id])
    return pair.some((a) => a.mode === 'search') || att.some((x) => x?.state === 'hostile') ? 'lost' : att.some((x) => x?.state === 'warning' || (x?.noticed ?? 0) > 0) ? 'looked' : 'unnoticed'
  }
  const onTick = (state: GameState, events: readonly GameEvent[], tick: number): void => {
    if (state.act !== 'breach' || state.breach.opening !== null) return
    fell.tick(state, events, tick)
    const { breach: b, level } = state
    const p = b.player
    const out = p.inside === null && p.underground === null
    const pairs = new Map<PackId, Actor[]>()
    for (const a of b.actors) if (a.pack !== null && a.mode !== 'dead' && huntsBySight(a.kind)) pairs.set(a.pack, [...(pairs.get(a.pack) ?? []), a])
    let any = false
    for (const [pack, pair] of pairs) {
      const d = Math.min(...pair.map((a) => distance(a.at, p.at)))
      const met = open.get(pack)
      if (met === undefined) {
        if (!out || d > MEET.near) continue
        if (d <= MEET.close || pair.some((a) => seenShare(level, eyeOf(level, a), topOfYou(level, p), 0.3) > 0)) open.set(pack, { worst: 0, farSince: null })
        continue
      }
      if (d <= MEET.near) any = true
      met.worst = Math.max(met.worst, ENDS.indexOf(stirred(b, pack, pair)))
      met.farSince = d > MEET.far ? (met.farSince ?? tick) : null
      if (met.farSince !== null && tick - met.farSince >= MEET.over * TICK_HZ) {
        meetings[ENDS[met.worst]!]++
        open.delete(pack)
      }
    }
    for (const pack of [...open.keys()]) if (!pairs.has(pack)) {
      meetings[ENDS[open.get(pack)!.worst]!]++
      open.delete(pack)
    }
    const moved = distance(last, p.at)
    last = p.at
    if (b.player.up?.on === 'cabin') {
      rode ??= { ticks: 0, died: 0, followed: 0, hurts: 0, off: tick }
      rode.ticks++
      rode.off = tick
      if (b.prowl?.some((m) => m.follows !== undefined) === true) rode.followed = 1
    }
    if (b.coasters !== undefined) {
      if (events.some((e) => e.kind === 'coaster' && e.what === 'off')) sent ??= { at: tick, ran: new Set(), came: new Set(), near: 0, hurts: 0, home: null }
      if (sent !== null) {
        if (sent.home === null && events.some((e) => e.kind === 'coaster' && e.what === 'stands')) sent.home = tick
        for (const m of b.prowl ?? []) if (m.runs !== undefined) (m.runs.ran ? sent.ran : sent.came).add(m.pack)
        if (sent.home === null && out && [...pairs.values()].flat().some((a) => distance(a.at, p.at) <= MEET.near)) sent.near++
        if (sent.home === null || tick - sent.home < 60 * TICK_HZ) sent.hurts += events.filter((e) => e.kind === 'hurt').length
      }
    }
    if (rode !== null) for (const e of events) {
      if (e.kind === 'cable' && e.what === 'dies') rode.died++
      if (e.kind === 'hurt' && tick - rode.off < 60 * TICK_HZ) rode.hurts++
    }
    if (any && out) {
      near++
      if (worlds !== null) {
        const most = [...pairs.values()].flat().sort((x, y) => distance(x.at, p.at) - distance(y.at, p.at))[0]!, [eye, top] = [eyeOf(level, most), topOfYou(level, p)]
        if (seenShare(worlds.own, eye, top, 0.3) === 0 && seenShare(worlds.land, eye, top, 0.3) > 0) behind++
      }
      if (p.stance === 'crouch') crouched++
      if (p.stance === 'crouch' || moved < 0.01) low++
    }
    const packOf = (id: unknown): PackId | null => (typeof id === 'number' ? (b.actors[id]?.pack ?? null) : null)
    for (const e of events) {
      if (e.kind === 'prowl' && e.what === 'bark') { barkAt.set(e.pack, tick); warnedAt.set(e.pack, tick) }
      if (e.kind === 'tell') { const pack = packOf(e.by); if (pack !== null) warnedAt.set(pack, tick) }
      if (e.kind === 'shot') {
        shots++
        for (const [pack, m] of open) if (m.worst >= 2) worse(pack, 'fought')
      }
      if (e.kind === 'hurt' || e.kind === 'guardSaves' || (e.kind === 'hit' && e.hit.takenBy === 'player')) {
        const pack = packOf(e.by)
        if (pack === null) continue
        worse(pack, 'hurt')
        const bark = barkAt.get(pack)
        if (bark !== undefined) { barkToBlow.push(Math.round(((tick - bark) / TICK_HZ) * 10) / 10); barkAt.delete(pack) }
        if (!(warnedAt.has(pack) && tick - warnedAt.get(pack)! <= 12 * TICK_HZ)) unwarned++
      }
    }
  }
  let minds: BreachState['prowl'] = undefined
  const trace = (state: GameState, events: readonly GameEvent[], tick: number): void => {
    if (state.act !== 'breach') return
    const { breach: b, level, park } = state
    const at = `${(tick / TICK_HZ).toFixed(1)} s`
    const you = `you ${b.player.stance}${inTheLight(level, park, b, topOfYou(level, b.player), b.tick) ? ' lit' : ''} at ${b.player.at.x.toFixed(0)},${b.player.at.z.toFixed(0)}`
    for (const m of b.prowl ?? []) {
      const was = minds?.find((x) => x.pack === m.pack)
      const near = b.actors.filter((a) => a.pack === m.pack && a.mode !== 'dead').sort((x, y) => distance(x.at, b.player.at) - distance(y.at, b.player.at))[0]
      if (was === undefined || near === undefined || was.knows === m.knows || distance(near.at, b.player.at) > 60) continue
      const off = yawOf(near.at, b.player.at) - near.facing
      console.log(`${at} pair ${m.pack}: ${was.knows} to ${m.knows}, ${near.prowl?.does ?? near.mode} ${distance(near.at, b.player.at).toFixed(1)} m off, facing ${Math.abs((Math.atan2(Math.sin(off), Math.cos(off)) * 180) / Math.PI).toFixed(0)} deg off you, sensed ${m.sensed === undefined ? '-' : `${distance(m.sensed, b.player.at).toFixed(1)} m from you`}; ${you}`)
    }
    minds = b.prowl
    for (const e of events) if (['hurt', 'shot', 'actorDown', 'guardSaves', 'jobPulled', 'reloaded'].includes(e.kind)) console.log(`${at}    * ${e.kind} ${'by' in e ? String(e.by) : ''} ${'hit' in e ? String(e.hit) : ''}; ${you}`)
  }
  const heard = process.argv.includes('--trace') ? (s: GameState, e: readonly GameEvent[], t: number): void => { onTick(s, e, t); trace(s, e, t) } : onTick
  const night = createNightPlay({ start: policy.name === 'stand' ? coatFull(door.act) : door.act, park: place, seed: door.seed, reactionMs: policy.reactionMs ?? 250, out: null, onTick: heard })
  policy.play(night, Math.round(minutes * 60 * TICK_HZ))
  const s = night.end()
  for (const m of open.values()) meetings[ENDS[m.worst]!]++
  const r2 = (n: number): number => Math.round(n * 100) / 100
  return {
    place, seed: door.seed, policy: policy.name, minutes: r2(s.minutes), ended: s.ended, meetings, hurts: s.hurts.length, menLost: s.menLost.length, nightsLost: s.deaths, shots, unwarned,
    behindOwn: r2(behind / TICK_HZ / 60), ride: rode === null ? null : { minutes: r2((rode as { ticks: number }).ticks / TICK_HZ / 60), died: (rode as { died: number }).died, followed: (rode as { followed: number }).followed, hurts: (rode as { hurts: number }).hurts },
    sent: ((x: { at: number; ran: Set<PackId>; came: Set<PackId>; near: number; hurts: number } | null) => (x === null ? null : { at: r2(x.at / TICK_HZ / 60), ran: x.ran.size, came: x.came.size, near: r2(x.near / TICK_HZ / 60), hurts: x.hurts }))(sent),
    nearMinutes: r2(near / TICK_HZ / 60), lowShare: r2(low / Math.max(1, near)), crouchShare: r2(crouched / Math.max(1, near)), barkToBlow, from: fell.row(),
  }
}

export function nightTable(rows: readonly NightRow[]): string {
  const out = [`place | nights | out | minutes (median) | meetings a night | ${ENDS.join(' | ')} | hurts | men | nights lost | shots | no warning | min near, low, crouched | bark to blow (median s) | min behind his own | rides: nights, min, died, followed, hurts | train let off: nights, ran, came, min near, hurts | fell from one place: 1, 2, 3, 4 and more; the third or later by the way of an earlier`]
  const mean = (xs: readonly number[]): string => (xs.reduce((a, b) => a + b, 0) / Math.max(1, xs.length)).toFixed(2)
  const median = (xs: readonly number[]): number => [...xs].sort((a, b) => a - b)[Math.floor(xs.length / 2)] ?? NaN
  for (const place of [...new Set(rows.map((r) => r.place)), 'all']) {
    const mine = place === 'all' ? rows : rows.filter((r) => r.place === place)
    const total = mine.reduce((t, r) => t + ENDS.reduce((n, e) => n + r.meetings[e], 0), 0)
    const share = (e: MeetingEnd): string => `${((mine.reduce((t, r) => t + r.meetings[e], 0) / Math.max(1, total)) * 100).toFixed(0)}%`
    out.push([
      place, mine.length, mine.filter((r) => r.ended === 'escape').length, median(mine.map((r) => r.minutes)).toFixed(1), (total / Math.max(1, mine.length)).toFixed(1), ...ENDS.map(share),
      mean(mine.map((r) => r.hurts)), mean(mine.map((r) => r.menLost)), mean(mine.map((r) => r.nightsLost)), mean(mine.map((r) => r.shots)), mine.reduce((t, r) => t + r.unwarned, 0),
      `${mean(mine.map((r) => r.nearMinutes))}, ${mean(mine.map((r) => r.lowShare))}, ${mean(mine.map((r) => r.crouchShare))}`, median(mine.flatMap((r) => r.barkToBlow)).toFixed(1), mean(mine.map((r) => r.behindOwn)),
      ((rides) => `${rides.length}, ${mean(rides.map((r) => r.minutes))}, ${rides.reduce((t, r) => t + r.died, 0)}, ${rides.reduce((t, r) => t + r.followed, 0)}, ${mean(rides.map((r) => r.hurts))}`)(mine.flatMap((r) => (r.ride === null ? [] : [r.ride]))),
      ((off) => `${off.length}, ${mean(off.map((r) => r.ran))}, ${mean(off.map((r) => r.came))}, ${mean(off.map((r) => r.near))}, ${mean(off.map((r) => r.hurts))}`)(mine.flatMap((r) => (r.sent == null ? [] : [r.sent]))),
      ((from) => `${[1, 2, 3].map((n) => from.filter((x) => x.fell === n).length).join(', ')}, ${from.filter((x) => x.fell > 3).length}; ${from.reduce((t, x) => t + x.again, 0)}`)(mine.flatMap((r) => r.from)),
    ].join(' | '))
  }
  return out.join('\n')
}

export const policyOf = async (name: string): Promise<NightPolicy> => (name === 'sneak' ? sneaker() : name === 'stand' ? stander() : name === 'shoot' ? gunner() : name === 'rider' || name === 'rides' ? rider(name === 'rides') : name === 'sender' || name === 'climber' ? sender(name === 'climber') : name === 'runner' ? runner() : policyNamed(name))
export const seedsOf = (text: string): (number | undefined)[] => text === '-' ? [undefined] : text.split(',').flatMap((part) => {
  const [from, to] = part.split('-').map(Number)
  return to === undefined ? [from!] : Array.from({ length: to - from! + 1 }, (_, i) => from! + i)
})

if (process.argv[1]?.endsWith('/one-night.ts')) {
  const flags = new Map(process.argv.slice(2).map((a) => a.replace(/^--/, '').split('=') as [string, string | undefined]))
  const policy = flags.get('policy') ?? 'sneak'
  const minutes = Number(flags.get('minutes') ?? 40)
  const places = (flags.get('places') ?? 'compact,sprawling,exposed').split(',')
  // --set=hunt.runHeardMetres:24,sure.quick:2: numbers of PROWLERS turned for this run.
  const set = flags.get('set')
  for (const one of (set ?? '').split(',').filter((x) => x !== '')) {
    const [path, value] = one.split(':') as [string, string]
    const keys = path.split('.')
    const last = keys.pop()!
    const table = keys.reduce<Record<string, unknown>>((t, k) => t[k] as Record<string, unknown>, PROWLERS as unknown as Record<string, unknown>)
    if (typeof table[last] !== 'number' || !Number.isFinite(Number(value))) throw new Error(`no number ${path} in PROWLERS`)
    table[last] = Number(value)
  }
  const nights = places.flatMap((place) => seedsOf(flags.get('seeds') ?? '1-10').map((seed) => ({ place, seed })))
  if (flags.has('one')) {
    for (const n of nights) process.stdout.write(JSON.stringify(playedNight(await policyOf(policy), n.place, n.seed, minutes)) + '\n')
  } else {
    const jobs = Number(flags.get('jobs') ?? Math.max(1, availableParallelism() - 1))
    const rows: (NightRow | null)[] = []
    let next = 0
    await Promise.all(Array.from({ length: Math.min(jobs, nights.length) }, async () => {
      while (next < nights.length) {
        const k = next++
        const n = nights[k]!
        rows[k] = await new Promise<NightRow | null>((done) => {
          const child = spawn(process.execPath, [process.argv[1]!, '--one', `--policy=${policy}`, `--minutes=${minutes}`, `--places=${n.place}`, `--seeds=${n.seed ?? '-'}`, ...(set === undefined ? [] : [`--set=${set}`]), `--without=${LEFT_OUT.join(',')}`], { stdio: ['ignore', 'pipe', 'inherit'] })
          let text = ''
          child.stdout.on('data', (d: Buffer) => (text += d.toString()))
          // A night whose process was killed (a machine out of memory) is said, not left out of the table in silence.
          child.on('close', (code, signal) => {
            if (code !== 0) console.error(`${n.place} ${n.seed ?? ''}: its process ended with ${signal ?? code}; this night is not in the table`)
          })
          child.on('close', () => done(text.trim() === '' ? null : (JSON.parse(text) as NightRow | null)))
        })
      }
    }))
    const good = rows.filter((r): r is NightRow => r !== null && r !== undefined)
    if (flags.has('json')) for (const r of good) process.stdout.write(JSON.stringify(r) + '\n')
    process.stdout.write(`${policy}\n${nightTable(good)}\n`)
  }
}
