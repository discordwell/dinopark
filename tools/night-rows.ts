// Usage: node tools/night-rows.ts <spec>... [--players skilled,firstTimer] [--held 05|published] [--json]
// Round twelve (the gameplay lane, 05's steps 3 to 6): one row a night for the brief's columns, played by
// the scripted night players: ended, minutes, men lost (members dead for good, through lost nights), rounds
// left at the shelter's door, ran dry, nights lost, seconds to the first shot after the map, kills, shots, short
// (hits sooner than 05 rule 2's window, Row.short), unwarned (large hits with no call, horn or warning first,
// Row.unwarned), R139's hits with too little warning (Row.r139), the median warning (Row.warnMedian), hits by a
// striker never in your frame this attack and how far off it began (Row.unframed), seconds of each walk back. A spec
// is a reference park (compact, sprawling, exposed, or `ref` for all three) or `fb:<player>:<rounds>:<seed>`,
// a park of the builder's scripted player converted by `nightOf` (`six` for 05's three six-round parks:
// follower 1, optimiser 30, careful 60). The scripted minds decide where they walk; the counts read the rules.
// --held 05 plays 05's four held decisions their way (ALL_05, through `holding05`); the default, as published (HELD_05).
// A comma list sets some: --held noFlares. Columns hurt and mend (05 rule 3, Addendum 15): hits that hurt you, and
// hurts mended (a station or a quiet stretch) before a second hit brought a man's scene.
import type { BreachAct, GameState } from '../src/contract/game.ts'
import type { BreachProfile } from '../src/core/data/bot.ts'
import { TICK_HZ } from '../src/core/data/scale.ts'
import { advanceGame } from '../src/core/game.ts'
import { cellCentreWorld } from '../src/core/ids.ts'
import { findPath } from '../src/core/geom/nav.ts'
import { distance, type Vec2 } from '../src/core/geom/vec2.ts'
import { levelColliders, levelNav } from '../src/level/geometry.ts'
import { PLAYER } from '../src/core/data/breach.ts'
import { FODDER, STRIKE_WARNING } from '../src/core/data/animals.ts'
import { NIGHT_PRINT } from '../src/core/data/look.ts'
import type { ActorId } from '../src/contract/ids.ts'
import { SPECIES } from '../src/core/data/species.ts'
import type { SpeciesId } from '../src/contract/park.ts'
import { lineOfSight } from '../src/core/geom/ray.ts'
import { litAt, sightMetres } from '../src/core/breach/sight.ts'
import type { Held05 } from '../src/contract/level.ts'
import { ALL_05, HELD_05 } from '../src/core/data/held.ts'
import { holding05 } from '../src/core/breach/held.ts'
import { seedOf } from '../src/core/ids.ts'
import { FRESH_MIND, nextBreachStep, type BotMind } from '../src/core/scripted/breachBot.ts'
import { cutAt } from '../src/core/testing/cut.ts'
import { NIGHT_PLAYERS } from '../src/core/testing/night.ts'
import type { ReferenceParkName } from '../src/core/testing/referenceParks.ts'
import { buildReferencePark } from './test-door/parks.ts'
import { nightOf } from '../src/core/frontback/night.ts'
import type { FbPark } from '../src/core/frontback/park.ts'
import { playGame } from '../src/core/frontback/play.ts'
import type { PlayerName } from '../src/core/frontback/players.ts'

const args = process.argv.slice(2)
const json = args.includes('--json')
const playersArg = args.includes('--players') ? (args[args.indexOf('--players') + 1] ?? '') : 'skilled,firstTimer'
const profiles = playersArg.split(',') as BreachProfile[]
const heldArg = args.includes('--held') ? (args[args.indexOf('--held') + 1] ?? '') : 'published'
const held: Held05 =
  heldArg === '05' ? ALL_05 : heldArg === 'published' ? HELD_05 : { ...HELD_05, ...Object.fromEntries(heldArg.split(',').map((k) => [k, true])) }
const specs = args.filter((a, i) => !a.startsWith('--') && args[i - 1] !== '--players' && args[i - 1] !== '--held')
const NIGHT_TICKS_MAX = 60 * 60 * TICK_HZ

function expand(spec: string): string[] {
  if (spec === 'ref') return ['compact', 'sprawling', 'exposed']
  if (spec === 'six') return ['fb:follower:6:1', 'fb:optimiser:6:30', 'fb:careful:6:60']
  return [spec]
}

function start(spec: string): BreachAct {
  const fb = /^fb:([a-zA-Z]+):(\d+):(\d+)$/.exec(spec)
  if (fb) {
    const [, player, rounds, seed] = fb as unknown as [string, PlayerName, string, string]
    let at: FbPark | null = null
    const game = playGame(Number(seed), player, (_p, _a, after) => {
      if (after.round >= Number(rounds) && at === null) at = after
    })
    const cut = nightOf(at ?? game.park, seedOf(Number(seed)))
    if (cut.act.act !== 'breach') throw new Error(`${spec} gave no night`)
    return holding05(cut.act, held)
  }
  return holding05(cutAt(buildReferencePark(spec as ReferenceParkName)).act, held)
}

interface Row {
  readonly park: string
  readonly profile: BreachProfile
  readonly ended: string
  readonly minutes: number
  readonly menLost: number
  /** 05 rule 3, Addendum 15: hits that hurt you; hurts mended before a second hit; men's scenes. */
  readonly hurt: number
  readonly mended: number
  readonly saves: number
  readonly roundsLeft: number | null
  readonly dry: number
  readonly nightsLost: number
  readonly firstShot: number | null
  readonly kills: number
  readonly shots: number
  /** R131 (4): for each lost night, seconds from the door back to where you fell, sprinting while it lasts, then walking. */
  readonly walksBack: readonly number[]
  /**
   * Round thirteen (05 step 6, actors' ask): hits that landed sooner than 05 rule 2's window (`FODDER.pounce`: 3 s
   * where you stood lit, 1.5 s dark) after the striker first stood in your view or gave its tell (crouched), this
   * attack. Driven to none.
   */
  readonly short: number
  /**
   * Round fourteen (05 step 7, the brief): hits by a large animal that landed with no call, horn or warning first:
   * by the big one with no `bigOneCalls` since it was last home, or by a large animal that never warned you
   * (its attention 'warning') before it struck. The contain walk's strike is chosen, so not counted. Driven to none.
   */
  readonly unwarned: number
  /**
   * R139 (round fourteen): hits on you or a man whose striker, in the three seconds before (`STRIKE_WARNING.windowSeconds`),
   * was in your frame (half `NIGHT_PRINT.fovDegrees` of your look, nothing between) under a second, and gave no tell
   * a tell's time (1.5 s) before. Driven to none.
   */
  readonly r139: number
  /** R139's hits, each: the second it landed, its striker and the kind, its seconds in the frame of the three before, and since its tell. */
  readonly bare: readonly { readonly s: number; readonly by: ActorId | 'headline'; readonly kind: string; readonly framed: number; readonly told: number | null }[]
  /** R139: each hit's warning, seconds: the more of its seconds in your frame of the three before, and the seconds since its tell (to 3). */
  readonly warnings: readonly number[]
  /** Look's ask (23:06Z): for each hit whose striker was never in your frame this attack, metres from you where its attack began. */
  readonly unframed: readonly number[]
}

/** R139: the striker stands in your frame: within half the print's field of view of your look, nothing between. */
function inFrame(act: BreachAct, at: Vec2): boolean {
  const p = act.breach.player
  if (distance(at, p.at) <= 1e-6 || p.inside !== null || p.underground !== null) return false
  const bearing = Math.atan2(-(at.x - p.at.x), -(at.z - p.at.z))
  const off = Math.abs(Math.atan2(Math.sin(bearing - p.yaw), Math.cos(bearing - p.yaw)))
  return off <= (NIGHT_PRINT.fovDegrees * Math.PI) / 360 && lineOfSight(levelColliders(act.level), p.at, at)
}

const median = (xs: readonly number[]): number | null => {
  if (xs.length === 0) return null
  const s = [...xs].sort((a, b) => a - b)
  const m = Math.floor(s.length / 2)
  return s.length % 2 === 1 ? (s[m] as number) : ((s[m - 1] as number) + (s[m] as number)) / 2
}

/** A large animal (05 rule 9), by an actor's kind. */
const isLarge = (kind: string | undefined): boolean => kind !== undefined && kind in SPECIES && SPECIES[kind as SpeciesId].breach.role.kind === 'large'

/** An animal coming at you this attack: from its stalk to its landing; back to anything else, the attack is over. */
const ATTACKING = new Set(['stalk', 'crouch', 'leap', 'charge', 'swing'])

/** The striker stands in your view: within `FODDER.viewDegrees` of your line of look, in your sight's reach, nothing between. */
function inView(act: BreachAct, at: Vec2): boolean {
  const p = act.breach.player
  const gap = distance(at, p.at)
  if (gap <= 1e-6 || gap > sightMetres(p, litAt(act.level, p.at))) return false
  const bearing = Math.atan2(-(at.x - p.at.x), -(at.z - p.at.z))
  const off = Math.abs(Math.atan2(Math.sin(bearing - p.yaw), Math.cos(bearing - p.yaw)))
  return off <= (FODDER.viewDegrees * Math.PI) / 180 && lineOfSight(levelColliders(act.level), p.at, at)
}

/** Seconds to cover `metres` sprinting while the sprint lasts, then walking (R131 (4), round thirteen: "the pace a person keeps"). */
function paceSeconds(metres: number): number {
  const sprinted = Math.min(metres, PLAYER.sprint * PLAYER.sprintSeconds)
  return sprinted / PLAYER.sprint + (metres - sprinted) / PLAYER.walk
}

function play(park: string, act: BreachAct, profile: BreachProfile): Row {
  let state: GameState = act
  let mind: BotMind = FRESH_MIND
  let tick = 0
  let mapAt: number | null = null
  let firstShot: number | null = null
  let menLost = 0
  let hurt = 0
  let mended = 0
  let saves = 0
  let nightsLost = 0
  let dry = 0
  let kills = 0
  let shots = 0
  let roundsLeft: number | null = null
  const walksBack: number[] = []
  let short = 0
  let unwarned = 0
  let bigCalled = false
  const largeWarned = new Set<ActorId>()
  const firstSeen = new Map<ActorId, number>()
  let r139 = 0
  const bare: { s: number; by: ActorId | 'headline'; kind: string; framed: number; told: number | null }[] = []
  const warnings: number[] = []
  const unframed: number[] = []
  /** R139, per striker ('headline' the big one): the ticks it stood in your frame, its last tell, its attack's start. */
  const framedTicks = new Map<ActorId | 'headline', number[]>()
  const toldAt = new Map<ActorId | 'headline', number>()
  const attack = new Map<ActorId | 'headline', { from: number; seen: boolean }>()
  const W = STRIKE_WARNING
  while (state.act === 'breach' && tick < NIGHT_TICKS_MAX) {
    const b = state.breach
    const step = nextBreachStep(state, NIGHT_PLAYERS[profile], 'escape', profile, mind)
    mind = step.mind
    const next = advanceGame(state, { act: 'breach', input: step.input })
    if (!next.ok) throw new Error(JSON.stringify(next.refusal))
    // A striker lands and turns back to feeding in one tick: its hits are read against the attack before this tick's modes.
    for (const e of next.events) {
      if (e.kind === 'tell') toldAt.set(e.by, tick)
      // 05 rule 3, Addendum 15: a hit on you well is a 'hurt' and lands as a hit does; R139 reads both.
      if (e.kind === 'hurt') hurt++
      if (e.kind === 'mended') mended++
      if (e.kind === 'guardSaves') saves++
      const struck = e.kind === 'hit' ? e.hit.by : e.kind === 'hurt' ? e.by : undefined
      if (struck !== undefined) {
        const by = struck
        const inWindow = (framedTicks.get(by) ?? []).filter((t) => tick - t < W.windowSeconds * TICK_HZ).length / TICK_HZ
        const told = toldAt.get(by)
        const sinceTell = told === undefined ? 0 : Math.min(W.windowSeconds, (tick - told) / TICK_HZ)
        warnings.push(Math.max(inWindow, sinceTell))
        if (inWindow < W.framedSeconds - 1e-6 && sinceTell < W.tellSeconds - 1e-6) {
          r139++
          const kind = by === 'headline' ? (state.level.bigOne?.species ?? 'headline') : (b.actors[by]?.kind ?? '?')
          bare.push({ s: Math.round(tick / TICK_HZ), by, kind, framed: inWindow, told: told === undefined ? null : (tick - told) / TICK_HZ })
        }
        const a = attack.get(by)
        if (a !== undefined && !a.seen) unframed.push(Math.round(a.from))
      }
      if (e.kind === 'bigOneCalls') bigCalled = true
      if (e.kind === 'hit' && e.by === 'headline' && b.phase !== 'contain' && !bigCalled) unwarned++
      if (e.kind === 'hit' && typeof e.by === 'number' && isLarge(b.actors[e.by]?.kind)) {
        if (!largeWarned.has(e.by)) unwarned++
        largeWarned.delete(e.by)
      }
      if (e.kind === 'hit' && typeof e.hit.by === 'number') {
        const seen = firstSeen.get(e.hit.by)
        const window = litAt(state.level, b.player.at) ? FODDER.pounce.litSeconds : FODDER.pounce.darkSeconds
        if (seen === undefined || (tick - seen) / TICK_HZ < window - 1e-6) short++
      }
      if (e.kind === 'shot') {
        shots++
        if (firstShot === null && mapAt !== null) firstShot = (tick - mapAt) / TICK_HZ
      }
      if (e.kind === 'actorDown') kills++
      if (e.kind === 'hit' && e.hit.takenBy !== 'player' && e.hit.died) menLost++
      if (e.kind === 'reloaded' && e.lost !== undefined) menLost++
      if (e.kind === 'reloaded' && e.nightLost === true) {
        nightsLost++
        // R131 (4): the way back from the door to where you fell, on the nav grid, at the pace a person keeps:
        // a sprint while it lasts (PLAYER.sprintSeconds), then a walk.
        const path = findPath(levelNav(state.level), cellCentreWorld(state.level.door, state.level.cellWorldMetres), b.player.at)
        const metres = path === null ? 0 : path.reduce((sum, p, i) => sum + (i === 0 ? 0 : distance(path[i - 1] as Vec2, p)), 0)
        walksBack.push(Math.round(paceSeconds(metres)))
      }
    }
    if (next.state.act === 'breach') {
      const nextAct = next.state
      if (nextAct.breach.headline.phase === 'away') bigCalled = false
      nextAct.breach.attention.forEach((att, id) => {
        if (att.state === 'warning' && isLarge(nextAct.breach.actors[id]?.kind)) largeWarned.add(id as ActorId)
      })
      const h = nextAct.breach.headline
      const strikers: { id: ActorId | 'headline'; at: Vec2; on: boolean }[] = [
        ...nextAct.breach.actors.map((a) => ({ id: a.id, at: a.at, on: ATTACKING.has(a.mode) || a.mode === 'alert' })),
        { id: 'headline' as const, at: h.at, on: h.phase === 'striking' || h.phase === 'contain' },
      ]
      for (const s of strikers) {
        if (!s.on) {
          attack.delete(s.id)
          continue
        }
        const framed = inFrame(nextAct, s.at)
        if (framed) framedTicks.set(s.id, [...(framedTicks.get(s.id) ?? []).filter((t) => tick - t < W.windowSeconds * TICK_HZ), tick])
        const a = attack.get(s.id)
        attack.set(s.id, { from: a?.from ?? distance(s.at, nextAct.breach.player.at), seen: (a?.seen ?? false) || framed })
      }
      for (const a of nextAct.breach.actors) {
        if (!ATTACKING.has(a.mode)) firstSeen.delete(a.id)
        else if (!firstSeen.has(a.id) && (a.mode === 'crouch' || inView(nextAct, a.at))) firstSeen.set(a.id, tick)
      }
    }
    if (next.state.act !== 'breach' && roundsLeft === null) roundsLeft = b.rounds
    if (next.state.act === 'breach') {
      const nb = next.state.breach
      if (mapAt === null && nb.opening === null) mapAt = tick
      if (nb.armed && nb.rounds === 0 && !(b.armed && b.rounds === 0)) dry++
      if (nb.player.inside === state.level.strongpoint && b.player.inside !== state.level.strongpoint) roundsLeft = b.rounds
    }
    state = next.state
    tick++
  }
  const ended = state.act === 'ending' ? state.card.ending : 'none'
  return { park, profile, ended, minutes: tick / TICK_HZ / 60, menLost, hurt, mended, saves, roundsLeft, dry, nightsLost, firstShot, kills, shots, walksBack, short, unwarned, r139, bare, warnings, unframed }
}

const pad = (s: string | number, n: number): string => String(s).padEnd(n)
if (!json) console.log(`${pad('park', 20)}${pad('player', 11)}${pad('ended', 8)}${pad('min', 6)}${pad('men', 4)}${pad('hurt', 5)}${pad('mend', 5)}${pad('left', 5)}${pad('dry', 4)}${pad('lost', 5)}${pad('1st', 6)}${pad('kills', 6)}${pad('shots', 6)}${pad('short', 6)}${pad('unwrn', 6)}${pad('r139', 5)}${pad('warn', 5)}${pad('unframed m', 12)}back s`)
for (const spec of specs.flatMap(expand)) {
  const act = start(spec)
  for (const profile of profiles) {
    const r = play(spec, act, profile)
    if (json) console.log(`JSON ${JSON.stringify(r)}`)
    else console.log(`${pad(r.park, 20)}${pad(r.profile, 11)}${pad(r.ended, 8)}${pad(r.minutes.toFixed(1), 6)}${pad(r.menLost, 4)}${pad(r.hurt, 5)}${pad(r.mended, 5)}${pad(r.roundsLeft ?? '-', 5)}${pad(r.dry, 4)}${pad(r.nightsLost, 5)}${pad(r.firstShot === null ? '-' : r.firstShot.toFixed(0), 6)}${pad(r.kills, 6)}${pad(r.shots, 6)}${pad(r.short, 6)}${pad(r.unwarned, 6)}${pad(r.r139, 5)}${pad(median(r.warnings)?.toFixed(1) ?? '-', 5)}${pad(r.unframed.join(',') || '-', 12)}${r.walksBack.join(',')}`)
  }
}
