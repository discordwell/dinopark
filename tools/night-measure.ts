/**
 * The oracle (05 section 8, section 11 step 1): one night played to its end by a scripted night player,
 * and read tick by tick from the rules' state, never from what the scripted player priced. `playNight`
 * is the one loop; `measureNight` plays it with a reader that only looks, so a night measured and a night
 * played bare are the same night, tick for tick (night-measure.test.ts).
 *
 * What it reads, in 05's terms (src/core/data/measure.ts holds every number):
 * - at stake, each tick from the map: eyes in sight (a hunter pack's animal seen within 48 m), a woken
 *   pack within 48 m (warning, hostile or searching), a large animal beside the way (loose, within a cell),
 *   the big one within 96 m (today: the headline while it is called or striking; rule 8's big one is not built).
 * - decisions: a moment the rules open (the map taken, a job pulled, a rack drawn, a refuge left; a hunter
 *   pack coming into sight or waking toward you; a large animal noticing you; a strike), with the options
 *   the rules give there and each one's cost in seconds, rounds and men; a decision when two or more are
 *   left that no other beats in every cost.
 * - first shot, kills, shots, first night lost (R129 (2)'s `lostNights`), men lost, rounds at the
 *   shelter, ran dry, packs met and passed without a shot, walk and fights in the dark, the headline's strikes.
 * - R139, for every hit on you or a man: the seconds its striker was in the frame in the 3 s before it, by the
 *   actors lane's own measure (tools/actors/frame.ts `lookAt`, which tools/actors/strikes.ts reads), and how long
 *   before it its tell came (the rules' `tell` event).
 */
import type { BreachState, FirstPersonInput } from '../src/contract/breach.ts'
import type { BreachAct, GameEvent, GameState } from '../src/contract/game.ts'
import type { PackId, SiteCell } from '../src/contract/ids.ts'
import { doorOpen, doorRelaysOf, holdSecondsOf, packsInEarshot, rackAt, refugeDark } from '../src/core/breach/power.ts'
import { heldAt, huntsBySight, litAt, sightMetres } from '../src/core/breach/sight.ts'
import { LARGE } from '../src/core/data/animals.ts'
import type { BreachProfile } from '../src/core/data/bot.ts'
import { NIGHT_MEASURE } from '../src/core/data/measure.ts'
import { TICK_HZ } from '../src/core/data/scale.ts'
import { SPECIES } from '../src/core/data/species.ts'
import { advanceGame } from '../src/core/game.ts'
import { lineOfSight } from '../src/core/geom/ray.ts'
import { distance, type Vec2 } from '../src/core/geom/vec2.ts'
import { cellCentreWorld } from '../src/core/ids.ts'
import { FRESH_MIND, nextBreachStep, walkSecondsTo, type BotMind } from '../src/core/scripted/breachBot.ts'
import { NIGHT_PLAYERS } from '../src/core/testing/night.ts'
import { levelColliders } from '../src/level/geometry.ts'
import { lookAt } from './actors/frame.ts'

/** The night players the oracle plays: 05's skilled player and first-timer. */
export type NightPlayer = Extract<BreachProfile, 'skilled' | 'firstTimer'>
export const NIGHT_PLAYERS_MEASURED: readonly NightPlayer[] = ['skilled', 'firstTimer']

const NIGHT_TICKS_MAX = NIGHT_MEASURE.nightMinutesMax * 60 * TICK_HZ

/** One tick as the reader sees it: the act before, the input the player gave, what came of it. */
export interface Tick {
  readonly tick: number
  readonly before: BreachAct
  /** The scripted player's mind after it chose this tick's input (night-trace prints where it aims). */
  readonly mind: BotMind
  readonly input: FirstPersonInput
  readonly after: GameState
  readonly events: readonly GameEvent[]
}

/** Plays the night from `start` to its end (or an hour) by `player`; `read` sees each tick and changes nothing. */
export function playNight(start: BreachAct, player: BreachProfile, read?: (t: Tick) => void): { readonly final: GameState; readonly ticks: number } {
  let state: GameState = start
  let mind: BotMind = FRESH_MIND
  let tick = 0
  while (state.act === 'breach' && tick < NIGHT_TICKS_MAX) {
    const step = nextBreachStep(state, NIGHT_PLAYERS[player], 'escape', player, mind)
    mind = step.mind
    const next = advanceGame(state, { act: 'breach', input: step.input })
    if (!next.ok) throw new Error(`the breach refused a scripted input: ${JSON.stringify(next.refusal)}`)
    read?.({ tick, before: state, mind, input: step.input, after: next.state, events: next.events })
    state = next.state
    tick++
  }
  return { final: state, ticks: tick }
}

/** What one option at a decision costs: seconds, rounds and men (05 section 8). */
export interface Cost {
  readonly s: number
  readonly r: number
  readonly m: number
}

/** The options no other option beats in every cost (a tie in all three keeps both). */
export function undominated(options: readonly Cost[]): readonly Cost[] {
  return options.filter((o) => !options.some((q) => q !== o && q.s <= o.s && q.r <= o.r && q.m <= o.m && (q.s < o.s || q.r < o.r || q.m < o.m)))
}

export type MomentKind = 'goal' | 'eyes' | 'large' | 'strike'

/** R139: one hit on you or a man, and what came before it. */
export interface HitBefore {
  /** Seconds of night (from the cut). */
  readonly t: number
  /** The striker as the view keys it: `actor:<id>` or `headline`. */
  readonly by: string
  /** On a man (a `hit` he took), on you (a `hit` that begins the night again), or a `hurt`: a hit on you while well (Addendum 15). */
  readonly on: 'you' | 'man' | 'hurt'
  /** Seconds the striker was in the frame in the window before the hit. */
  readonly frame: number
  /** Seconds before the hit that the striker's latest tell came, within the window; null for none. */
  readonly tellLead: number | null
  /** Neither a second in the frame nor a tell 1.5 s before (R139's numbers, NIGHT_MEASURE.r139). */
  readonly bare: boolean
}

/** R139's tell (gameplay 0c122134, the name agreed in asks/gameplay.md): the striker as the view keys it, or null. */
function tellBy(e: GameEvent): string | null {
  if (e.kind !== 'tell') return null
  return e.by === 'headline' ? 'headline' : `actor:${e.by}`
}

/** One night's columns. Seconds count from the map taken; minutes from the cut, lost nights included. */
export interface NightRow {
  readonly park: string
  readonly nightSeed: number
  readonly player: NightPlayer
  readonly ending: string
  readonly minutes: number
  readonly mapAt: number
  readonly firstShot: number | null
  readonly shots: number
  readonly kills: number
  /** R129 (2): the first night was lost (a death with nobody left), or the night never ended. */
  readonly lostFirst: boolean
  readonly lostNights: number
  readonly deaths: number
  readonly menLost: number
  /** 05 rule 3, Addendum 15: hits that hurt you (well), and hurts mended before a second hit came. */
  readonly hurts: number
  readonly mends: number
  /** In hand as the player stepped into the shelter, before its refill; null when it never got there armed. */
  readonly roundsAtShelter: number | null
  readonly dry: number
  readonly packsMet: number
  readonly packsPassed: number
  /** Minutes of night from the map, and of them those with each thing at stake and with a decision. */
  readonly perMinute: readonly { readonly eyes: boolean; readonly woken: boolean; readonly large: boolean; readonly big: boolean; readonly decided: boolean }[]
  readonly idleShare: number
  readonly decidedShare: number
  /** The longest stretch from the map with nothing at stake, seconds (the end counts as a stake, as the sim's does). */
  readonly quietSeconds: number
  readonly moments: Readonly<Record<MomentKind, { readonly seen: number; readonly decisions: number }>>
  readonly darkWalkShare: number
  readonly darkShotShare: number
  readonly strikes: number
  /** R139: every hit on you or a man after the opening, with the frame and the tell before it. */
  readonly hits: readonly HitBefore[]
}

const isLarge = (kind: string): boolean => kind in SPECIES && SPECIES[kind as keyof typeof SPECIES].breach.role.kind === 'large'

/** Plays and measures one night. */
export function measureNight(park: string, nightSeed: number, start: BreachAct, player: NightPlayer): NightRow {
  const reader = nightReader(start)
  const { final, ticks } = playNight(start, player, reader.read)
  return reader.row(park, nightSeed, player, final, ticks)
}

/**
 * The reader alone: `read` each tick of a night begun at `start`, then `row` once it has ended. `r139WindowSeconds`
 * widens R139's window only for tools/night-r139.ts, which checks the frame against tools/actors/strikes.ts's 10 s.
 */
export function nightReader(start: BreachAct, r139WindowSeconds: number = NIGHT_MEASURE.r139.windowSeconds): { readonly read: (t: Tick) => void; readonly row: (park: string, nightSeed: number, player: NightPlayer, final: GameState, ticks: number) => NightRow } {
  const level = start.level
  const colliders = levelColliders(level)
  const m = level.cellWorldMetres
  const seconds = (ticks: number): number => ticks / TICK_HZ
  let mapAt = -1
  let firstShot: number | null = null
  let shots = 0
  let kills = 0
  let dry = 0
  let roundsAtShelter: number | null = null
  let strikes = 0
  let lostNights = 0
  let hurts = 0
  let mends = 0
  let walkLit = 0
  let walkDark = 0
  let shotsDark = 0
  const stakeTicks: number[] = []
  const minutes: { eyes: boolean; woken: boolean; large: boolean; big: boolean; decided: boolean }[] = []
  const moments: Record<MomentKind, { seen: number; decisions: number }> = { goal: { seen: 0, decisions: 0 }, eyes: { seen: 0, decisions: 0 }, large: { seen: 0, decisions: 0 }, strike: { seen: 0, decisions: 0 } }
  /** Packs met (an animal of it in sight within eyesMetres) and packs a shot hit or that landed a hit. */
  const met = new Set<PackId>()
  const fought = new Set<PackId>()
  let inEyes = new Set<PackId>()
  const largeNear = new Set<number>()
  /** R139: the acts before the last window's ticks (the latest last), and each striker's latest tell. */
  const windowTicks = Math.round(r139WindowSeconds * TICK_HZ)
  const ring: BreachAct[] = []
  const tellAt = new Map<string, number>()
  const hits: HitBefore[] = []

  const minute = (tick: number): (typeof minutes)[number] => {
    const i = Math.floor(seconds(tick - mapAt) / NIGHT_MEASURE.minuteSeconds)
    while (minutes.length <= i) minutes.push({ eyes: false, woken: false, large: false, big: false, decided: false })
    return minutes[i]!
  }
  const decide = (tick: number, kind: MomentKind, options: readonly Cost[]): void => {
    moments[kind].seen++
    if (undominated(options).length < 2) return
    moments[kind].decisions++
    minute(tick).decided = true
  }

  /**
   * The goal moment (05 rules 6 and 7): every job not yet pulled while the door wants sockets (K of M, any K),
   * every rack with rounds, and home once the door is open. A job costs its walk and pull, and the hunters of
   * the packs its horn calls (`packsInEarshot`, the red lamps) as rounds, less what the rifle holds as men.
   */
  const goals = (b: BreachState): Cost[] => {
    const me = b.player.at
    const rounds = b.armed ? b.rounds : 0
    const out: Cost[] = []
    const open = doorOpen(level, b.relaysOn)
    for (const id of open ? [] : doorRelaysOf(level)) {
      if (b.relaysOn[id]) continue
      const relay = level.relays[id]!
      const packs = new Set(packsInEarshot(b, relay))
      const called = b.actors.filter((a) => a.mode !== 'dead' && a.pack !== null && packs.has(a.pack) && huntsBySight(a.kind) && !heldAt(level, a)).length
      out.push({ s: walkSecondsTo(level, me, [relay.box]) + holdSecondsOf(relay), r: called, m: Math.max(0, called - rounds) })
    }
    for (const s of level.stations) {
      const left = rackAt(level, b, s.cell)
      if (left <= 0 || s.cell === b.player.inside || refugeDark(level, b.relaysOn, s.cell)) continue
      // A rack gives rounds and costs only the walk: as the sim prices it once a gain is no cost (sim.mjs pickGoal).
      out.push({ s: walkSecondsTo(level, me, [cellCentreWorld(s.cell, m)]), r: 0, m: 0 })
    }
    if (open) out.push({ s: walkSecondsTo(level, me, [cellCentreWorld(level.strongpoint, m)]), r: 0, m: 0 })
    return out.filter((o) => Number.isFinite(o.s))
  }

  /** Eyes: shoot (rounds, and men for what the rifle cannot cover), back off (seconds), walk on (a man if it can see you or is awake). */
  const eyesOptions = (b: BreachState, pack: PackId, threat: boolean): Cost[] => {
    const alive = b.actors.filter((a) => a.pack === pack && a.mode !== 'dead').length
    const rounds = b.armed ? b.rounds : 0
    return [
      ...(rounds > 0 ? [{ s: 0, r: alive, m: Math.max(0, alive - rounds) }] : []),
      { s: NIGHT_MEASURE.backOffSeconds, r: 0, m: 0 },
      { s: 0, r: 0, m: threat ? 1 : 0 },
    ]
  }

  /** R139: the hit's striker in the frame over the window, as tools/actors/strikes.ts reads its ring (the act before each tick). */
  const hitBefore = (tick: number, by: number | 'headline', on: HitBefore['on']): HitBefore => {
    const key = by === 'headline' ? 'headline' : `actor:${by}`
    const frame = ring.filter((r) => lookAt(r, key).frame).length / TICK_HZ
    const told = tellAt.get(key)
    const tellLead = told !== undefined && tick - told <= windowTicks ? seconds(tick - told) : null
    const bare = frame < NIGHT_MEASURE.r139.frameSeconds && !(tellLead !== null && tellLead >= NIGHT_MEASURE.r139.tellLeadSeconds)
    return { t: seconds(tick), by: key, on, frame, tellLead, bare }
  }

  const read = ({ tick, before, after, events }: Tick): void => {
    const b = before.breach
    ring.push(before)
    if (ring.length > windowTicks) ring.shift()
    for (const e of events) {
      const told = tellBy(e)
      if (told !== null) tellAt.set(told, tick)
      if (e.kind === 'hit' && e.hit.by !== undefined && b.opening === null) hits.push(hitBefore(tick, e.hit.by, e.hit.takenBy === 'player' ? 'you' : 'man'))
      // A hurt is a hit on you that makes no Hit (Addendum 15): R139 holds for it as for any hit.
      if (e.kind === 'hurt' && b.opening === null) hits.push(hitBefore(tick, e.by, 'hurt'))
    }
    // The rounds in hand as the crossing ends at the shelter, before anything there refills the rifle.
    const home = after.act !== 'breach' || after.breach.phase === 'atStrongpoint' || after.breach.player.inside === level.strongpoint
    if (home && roundsAtShelter === null && b.phase === 'crossing' && b.armed) roundsAtShelter = b.rounds
    if (after.act !== 'breach') return
    const nb = after.breach
    if (nb.armed && nb.rounds === 0 && !(b.armed && b.rounds === 0)) dry++
    const me = nb.player.at
    const lit = litAt(level, me)
    for (const e of events) {
      if (e.kind === 'shot') {
        shots++
        if (mapAt >= 0 && firstShot === null) firstShot = seconds(tick - mapAt)
        if (!lit) shotsDark++
        if (e.hit !== null) {
          const target = nb.actors[e.hit]
          if (target?.pack !== null && target?.pack !== undefined) fought.add(target.pack)
          if (target?.mode === 'dead' && b.actors[e.hit]?.mode !== 'dead') kills++
        }
      }
      if (e.kind === 'hurt') hurts++
      if (e.kind === 'mended') mends++
      if ((e.kind === 'hit' || e.kind === 'hurt') && e.by !== 'headline') {
        const pack = nb.actors[e.by]?.pack
        if (pack !== null && pack !== undefined) fought.add(pack)
      }
      if (e.kind === 'strikeStart') strikes++
      if (e.kind === 'reloaded' && e.nightLost === true) lostNights++
    }
    if (mapAt < 0) {
      if (nb.map !== null && nb.opening === null) mapAt = tick
      else return
    }
    const d = distance(b.player.at, me)
    if (d < 2) {
      if (lit) walkLit += d
      else walkDark += d
    }

    // At stake (05 section 8).
    const alive = nb.actors.filter((a) => a.mode !== 'dead')
    const now = minute(tick)
    const seenPacks = new Set<PackId>()
    let woken = false
    let large = false
    for (const a of alive) {
      const dm = distance(a.at, me)
      if (a.pack !== null && huntsBySight(a.kind)) {
        if (dm <= NIGHT_MEASURE.eyesMetres && lineOfSight(colliders, me, a.at)) seenPacks.add(a.pack)
        const att = nb.attention[a.id]?.state ?? 'ignoring'
        if (dm <= NIGHT_MEASURE.wokenMetres && (att !== 'ignoring' || a.mode === 'search')) woken = true
      } else if (a.pack === null && isLarge(a.kind) && !heldAt(level, a) && dm <= NIGHT_MEASURE.largeBesideMetres) large = true
    }
    const big = (nb.headline.phase === 'called' || nb.headline.phase === 'striking') && distance(nb.headline.at, me) <= NIGHT_MEASURE.bigOneMetres
    if (seenPacks.size > 0) now.eyes = true
    if (woken) now.woken = true
    if (large) now.large = true
    if (big) now.big = true
    if (seenPacks.size > 0 || woken || large || big) stakeTicks.push(tick)

    // Decision moments the rules open, and their options.
    const outside = nb.player.inside === null && nb.player.underground === null
    const leftRefuge = b.player.inside !== null && nb.player.inside === null
    if (tick === mapAt || leftRefuge || events.some((e) => e.kind === 'jobPulled' || e.kind === 'refilled')) decide(tick, 'goal', goals(nb))
    const sees = sightMetres(nb.player, lit)
    const woke = new Set(events.flatMap((e) => (e.kind === 'attention' && e.state !== 'ignoring' ? [nb.actors[e.actor]?.pack ?? null] : [])).filter((p): p is PackId => p !== null))
    for (const pack of new Set([...seenPacks, ...woke])) {
      met.add(pack)
      if (inEyes.has(pack) && !woke.has(pack)) continue
      if (!outside) continue
      const members = alive.filter((a) => a.pack === pack)
      const threat = members.some((a) => (nb.attention[a.id]?.state ?? 'ignoring') !== 'ignoring' || (distance(a.at, me) <= sees && lineOfSight(colliders, me, a.at)))
      decide(tick, 'eyes', eyesOptions(nb, pack, threat))
    }
    inEyes = seenPacks
    for (const a of alive) {
      if (a.pack !== null || !isLarge(a.kind) || heldAt(level, a)) continue
      const near = distance(a.at, me) <= LARGE.sightCells * m
      const noticing = (nb.attention[a.id]?.state ?? 'ignoring') !== 'ignoring' || a.planted !== undefined
      const wasNoticing = (b.attention[a.id]?.state ?? 'ignoring') !== 'ignoring' || b.actors[a.id]?.planted !== undefined
      if (near && !largeNear.has(a.id)) {
        largeNear.add(a.id)
        if (outside) decide(tick, 'large', [{ s: NIGHT_MEASURE.backOffSeconds, r: 0, m: 0 }, { s: 0, r: 0, m: noticing ? 1 : 0 }])
      } else if (near && noticing && !wasNoticing && outside) decide(tick, 'large', [{ s: NIGHT_MEASURE.backOffSeconds, r: 0, m: 0 }, { s: 0, r: 0, m: 1 }])
      if (!near) largeNear.delete(a.id)
    }
    if (events.some((e) => e.kind === 'strikeStart') && outside) {
      const refuges: Vec2[] = level.stations.filter((s) => !refugeDark(level, nb.relaysOn, s.cell)).map((s) => cellCentreWorld(s.cell as SiteCell, m))
      decide(tick, 'strike', [{ s: refuges.length > 0 ? walkSecondsTo(level, me, refuges) : Infinity, r: 0, m: 0 }, { s: 0, r: 0, m: 1 }].filter((o) => Number.isFinite(o.s)))
    }
  }

  const row = (park: string, nightSeed: number, player: NightPlayer, final: GameState, ticks: number): NightRow => {
    const stuck = final.act === 'breach' ? final.breach : null
    const card = final.act === 'ending' ? final.card : null
    const quietEnd = mapAt < 0 ? 0 : ticks
    let quiet = 0
    let last = mapAt
    for (const t of [...stakeTicks, quietEnd]) {
      quiet = Math.max(quiet, t - last)
      last = t
    }
    const n = Math.max(1, minutes.length)
    return {
      park,
      nightSeed,
      player,
      ending: card?.ending ?? 'none',
      minutes: seconds(ticks) / 60,
      mapAt: seconds(mapAt),
      firstShot,
      shots,
      kills,
      lostFirst: card === null || lostNights > 0,
      lostNights,
      deaths: card?.reloads ?? stuck?.reloads ?? 0,
      menLost: card ? card.fates.filter((f) => f.fate === 'died').length : (stuck?.dead ?? []).filter((d) => !level.detail.culled.includes(d)).length,
      hurts,
      mends,
      roundsAtShelter,
      dry,
      packsMet: met.size,
      packsPassed: [...met].filter((p) => !fought.has(p)).length,
      perMinute: minutes,
      idleShare: minutes.filter((x) => !(x.eyes || x.woken || x.large || x.big)).length / n,
      decidedShare: minutes.filter((x) => x.decided).length / n,
      quietSeconds: seconds(quiet),
      moments,
      darkWalkShare: walkDark / Math.max(1, walkDark + walkLit),
      darkShotShare: shotsDark / Math.max(1, shots),
      strikes,
      hits,
    }
  }
  return { read, row }
}
