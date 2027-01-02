/**
 * lane/pack, 2026-12-19. The second fight (notes/design/round-6/pack.md; 07 rule 18 and section 12), chosen only at the test
 * door: a round before the leap wounds, one in the leap kills, and either way the pair runs; then it keeps its distance in
 * view and follows, and comes in only on easy prey (the rifle empty, or you hurt). The owner, motive and never text:
 * "Wounding them and not killing is a strat, and not just because you're short on ammo." "They'll retreat quickly." "they're
 * not eager to get into a fight and would prefer easy prey". "The problem with smart enemies is that if the player doesn't
 * see it it doesn't matter."
 *
 * `stepPackAnimals` is `stepAnimals` itself unless the night's fight is 'wound'. Under it, the turned pairs that run, keep or
 * rise are stepped here and passed to the hunt's rules as down, so no sight clock, horn, shot or broken truce of today's
 * rules reaches them; a pair that comes in is handed back to those rules whole, as a pair that has turned on you by sight,
 * so R154's second in the frame and R139 hold for it as for any other. Every number is WOUND's (src/core/data/animals.ts).
 *
 * R162 (2026-12-19, the coordinator's, from this lane's table): restraint is the choice. (1) A kill ends its pair's caution:
 * the mate does not run; it comes round into your frame, stands there a second and cries, shows its warning and comes,
 * whatever the rifle holds (`WOUND.mateAvenges`). (2) A follower has teeth only where it was seen or heard: it rises only if
 * it stood in your frame (R139's own test, step.ts `framedAfter`) or its pair made a sound in the last `WOUND.seenSeconds`.
 *
 * R167 (2026-12-19, the coordinator's, from this lane's table: a first-timer stranded empty at a station's door, a follower
 * rising each time it stepped out, for ever): prey behind a shut door is not easy. A following pair whose comings in a
 * station's door refused `WOUND.refusedComings` times running gives you up for `WOUND.givesUpSeconds`: it stands, turns, its
 * eyes go out, and it walks back to its food; then it follows again. A mate crying for a kill is refused by nothing.
 */
import type { Actor, ActorAttention, AnimalTickInput, AnimalTickResult, BreachState, Fight, Framed, PackEvent, Turned } from '../../../contract/breach.ts'
import type { BreachAct } from '../../../contract/game.ts'
import type { ActorId, PackId } from '../../../contract/ids.ts'
import type { BreachLevel } from '../../../contract/level.ts'
import { FODDER, HUNTER_SIGHT, SMALL, STRIKE_WARNING, TRUCE, WOUND } from '../../data/animals.ts'
import { NIGHT_PRINT } from '../../data/look.ts'
import { PLAYER } from '../../data/breach.ts'
import { TICK_HZ, TICK_SECONDS } from '../../data/scale.ts'
import { openBetween } from '../../ground/sight.ts'
import { distance, type Vec2 } from '../../geom/vec2.ts'
import { levelColliders } from '../../../level/geometry.ts'
import { huntsBySight } from '../sight.ts'
import { feedingSpot, indexInPack, speedOf } from './spawn.ts'
import { framedAfter, IGNORING, stepAnimals, walkPointOn } from './step.ts'
import * as exact from '../../geom/exactMath.ts'
import { underGround } from '../aloft.ts'

/** What makes you easy prey this tick (pack.md): the rifle holds no round, or you are hurt or were hit a moment ago. */
export interface Prey {
  readonly empty: boolean
  readonly hurt: boolean
}

/** The night's prey as the state has it, after this tick's shot (acts/breach.ts reads it once). */
export function preyOf(b: Pick<BreachState, 'rounds' | 'armed' | 'hurt' | 'hits' | 'tick'>): Prey {
  const last = b.hits[b.hits.length - 1]
  const hitLately = last !== undefined && (b.tick as number) - (last.tick as number) <= Math.round(WOUND.hitSeconds * TICK_HZ)
  return { empty: b.armed && b.rounds === 0, hurt: (WOUND.risesWhileHurt && b.hurt !== undefined) || hitLately }
}

/**
 * The second fight chosen for a night (the test door's `&fight=wound`): its field, and R164's racks (each station's
 * `woundRounds` in place of `rounds`).
 */
export function withFight(act: BreachAct, fight: Fight): BreachAct {
  const stations = act.level.stations.map(({ woundRounds, ...s }) => ({ ...s, rounds: woundRounds ?? s.rounds }))
  return { ...act, level: { ...act.level, stations }, breach: { ...act.breach, fight } }
}

/** A raptor or dilophosaurus of a pair: what the second fight wounds and turns. Compies, large animals and the big one keep their rules. */
export const pairHunter = (a: Actor): boolean => a.pack !== null && huntsBySight(a.kind) && !(SMALL.kinds as readonly string[]).includes(a.kind)

/** Turned and stepped here (running, keeping or rising), not by the hunt's rules. */
const ownStep = (a: Actor): boolean => a.mode !== 'dead' && a.turned !== undefined && a.turned.phase !== 'in'

/** A follower's attention: it has looked up and watches you, and nothing in it turns it (no sure first shot at it either). */
const WATCHING: ActorAttention = { state: 'ignoring', seconds: 0, by: null, noticed: TICK_SECONDS }

export function stepPackAnimals(level: BreachLevel, input: AnimalTickInput, fight: Fight | undefined, prey: Prey): AnimalTickResult {
  if (fight !== 'wound') return stepAnimals(level, input)
  const shot = input.shotHit === null ? undefined : input.actors[input.shotHit]
  const turns = shot !== undefined && shot.mode !== 'dead' && shot.busy === undefined && pairHunter(shot)
  // A round in the leap, or on one already wounded, kills; before the leap it wounds.
  const kills = turns && (shot.mode === 'leap' || shot.damaged === true)
  // R162 (1): a kill ends its pair's caution: the mate does not run; it cries where you see it and comes.
  const avenged = kills && WOUND.mateAvenges && (WOUND.avengesLeap || shot.mode !== 'leap')
  const shown = input.actors.map((a) => {
    if (turns && a.id === shot.id) return kills ? a : { ...a, rounds: a.rounds + 1 }
    return ownStep(a) ? { ...a, mode: 'dead' as const } : a
  })
  const r = stepAnimals(level, { ...input, actors: shown })
  // Those passed as down come back as they were; each is stepped below.
  const actors: Actor[] = r.actors.map((a, i) => (shown[i]?.mode === 'dead' && input.actors[i]?.mode !== 'dead' ? (input.actors[i] as Actor) : a))
  const attention: ActorAttention[] = [...r.attention]
  const tick = input.tick
  const why = new Map<PackId, 'wounded' | 'killed' | 'saw'>()
  if (turns && shot.pack !== null) {
    if (!kills) actors[shot.id] = { ...(actors[shot.id] as Actor), rounds: shot.rounds, damaged: true }
    if (!avenged) why.set(shot.pack, kills ? 'killed' : 'wounded')
    // 07 rule 18's "every pair of its zone", read as the pairs awake to you near by: they saw what the rifle does.
    if (WOUND.witnessesTurn !== 'none') {
      for (const a of input.actors) {
        if (a.pack === null || why.has(a.pack) || a.pack === shot.pack || a.mode === 'dead' || !pairHunter(a) || a.busy !== undefined || a.turned?.avenges !== undefined) continue
        // R167: one that has given you up keeps to it.
        const keeping = a.turned !== undefined && (a.turned.phase === 'keep' || a.turned.phase === 'run' || a.turned.phase === 'quit' || a.turned.phase === 'gone')
        const awake = (input.attention[a.id]?.state ?? 'ignoring') !== 'ignoring' || a.mode === 'alert' || a.mode === 'stalk' || a.mode === 'crouch' || a.mode === 'leap' || a.turned !== undefined
        // R169 (2): only a pair you could see turn turns (either of its animals).
        const seen = WOUND.witnessesTurn === 'all' || seenTurning(level, input.player, a.at)
        if (!keeping && awake && seen && distance(a.at, input.player.at) <= WOUND.witnessMetres) why.set(a.pack, 'saw')
      }
    }
  }
  // The pairs stepped here, a pair at a time.
  for (const [pack, members] of packsOf(input.actors.filter((a) => ownStep(a) && !(turns && a.pack === shot.pack)))) {
    // R167 (1): one that has given you up is stepped on its own; the rest of the pair as a pair.
    const given = members.filter(givenUp)
    for (const [a, att] of [...given.map((a) => stepGivenUp(level, input, a)), ...stepPair(level, input, pack, members.filter((a) => !givenUp(a)), prey)]) {
      actors[a.id] = a
      attention[a.id] = att
    }
  }
  for (const a of actors) {
    if (a.turned?.phase !== 'in' || a.mode === 'dead' || a.busy !== undefined) continue
    // R167 (1): a coming in that finds you behind a station's door is refused there (a mate crying for a kill is not).
    const turned: Turned = input.player.inside !== null && a.turned.avenges === undefined ? { ...a.turned, shut: true } : a.turned
    // A pair that came in and that the hunt has let go of (lost you, gave up, or its hostility ran out) falls back to following.
    if ((attention[a.id]?.state ?? 'ignoring') !== 'ignoring') {
      actors[a.id] = turned === a.turned ? a : { ...a, turned }
      continue
    }
    const refused = turned.shut === true ? (turned.refused ?? 0) + 1 : 0
    // R167 (1): refused twice running, it gives you up for a time; it stands where it is, facing you, and is seen go.
    const quits = refused >= WOUND.refusedComings && WOUND.givesUpSeconds > 0
    actors[a.id] = quits ? quitting(a, tick) : keeping(a, tick, refused)
    attention[a.id] = WATCHING
  }
  // R162 (1): the dead one's mate: it goes where you will see it, to cry and come.
  if (avenged && shot.pack !== null) {
    for (const a of input.actors) {
      const now = actors[a.id] as Actor
      if (a.pack !== shot.pack || a.id === shot.id || now.mode === 'dead' || now.busy !== undefined) continue
      actors[a.id] = crying(now, shot.id, tick)
      attention[a.id] = WATCHING
    }
  }
  // The pair the round met, and those that saw it: they turn from you and run.
  for (const a of input.actors) {
    if (a.pack === null || !why.has(a.pack)) continue
    const now = actors[a.id] as Actor
    if (now.mode === 'dead' || now.busy !== undefined) continue
    // Actors' ask (16:42Z): the one the round wounded stands buckled for `WOUND.staggerSeconds` before it runs.
    actors[a.id] = turns && !kills && a.id === shot.id ? staggered(now, tick) : running(level, input, now, tick)
    attention[a.id] = WATCHING
  }
  sendHomeOverMost(input, actors, attention)
  return { ...r, actors, attention }
}

/** Turned and with you: running, keeping, crying, rising or coming in; not given you up. */
const walksWith = (a: Actor): boolean => a.mode !== 'dead' && a.turned !== undefined && !givenUp(a)

/**
 * R169 (2): no more than `WOUND.followersMost` pairs walk with you at once. Over it, the farthest of the pairs keeping their
 * distance go home for good (`quitting` with no `until`: it stays `gone` at its food, out of the hunt, until a round turns
 * it again), as many as it is over by and as many as are keeping: one rising or coming in is not called off, and one
 * running goes once it keeps. Measured in round five (notes/design/round-6/pack-table.md): one that was a pair of the night
 * again at its food hunted the player afresh, and the first-timer lost more nights with the cap than without it.
 */
function sendHomeOverMost(input: AnimalTickInput, actors: Actor[], attention: ActorAttention[]): void {
  const walking = packsOf(actors.filter(walksWith))
  const over = walking.size - WOUND.followersMost
  if (over <= 0) return
  const gap = (pair: readonly Actor[]): number => Math.min(...pair.map((a) => distance(a.at, input.player.at)))
  const keeping = [...walking].filter(([, pair]) => pair.every((a) => a.turned?.phase === 'keep' && a.busy === undefined))
  keeping.sort(([p, x], [q, y]) => gap(y) - gap(x) || (p as number) - (q as number))
  for (const [, pair] of keeping.slice(0, over)) {
    for (const a of pair) {
      actors[a.id] = quitting(a, input.tick, false)
      attention[a.id] = WATCHING
    }
  }
}

/** The actors of each pack, by pack, in id order. */
function packsOf(actors: readonly Actor[]): Map<PackId, Actor[]> {
  const out = new Map<PackId, Actor[]>()
  for (const a of actors) if (a.pack !== null) out.set(a.pack, [...(out.get(a.pack) ?? []), a])
  return out
}

/** Without what the hunt keeps while it hunts you (its frame, its tell, its strike, a search, a standoff). */
function plain(a: Actor): Actor {
  // 09 rule 10: a pair that turns drops the place a job woke it to (`feedsAt`), so one sent home goes to its own home.
  const { shown: _s, struck: _k, framed: _f, toldAt: _t, searchAt: _a, standoff: _o, feedsAt: _w, sent: _q, ...rest } = a
  return rest
}

const turnedNow = (phase: Turned['phase'], tick: AnimalTickInput['tick']): Turned => ({ phase, since: tick })

/** It turns from you and runs, the wounded at its hurt pace. */
function running(level: BreachLevel, input: AnimalTickInput, a: Actor, tick: AnimalTickInput['tick']): Actor {
  return away(level, input, { ...plain(a), mode: 'flee', timer: WOUND.runSeconds, turned: turnedNow('run', tick) })
}

/** Wounded this tick: it runs as the rest of its pair, after it has stood buckled where the round met it. */
function staggered(a: Actor, tick: AnimalTickInput['tick']): Actor {
  return { ...plain(a), mode: 'flee', timer: WOUND.runSeconds + WOUND.staggerSeconds, turned: turnedNow('run', tick) }
}

function keeping(a: Actor, tick: AnimalTickInput['tick'], refused = 0): Actor {
  return { ...plain(a), mode: 'wander', timer: 0, turned: { ...turnedNow('keep', tick), ...refusedSo(refused) } }
}

/** R167 (1): the comings in refused running, carried through a follower's keeping, rising and coming in (none: the key gone). */
const refusedSo = (refused: number | undefined): Pick<Turned, 'refused'> => (refused === undefined || refused === 0 ? {} : { refused })

/** R167 (1): refused at the door twice running: it gives you up, standing where it is, facing you, until it is seen go. */
function quitting(a: Actor, tick: AnimalTickInput['tick'], returns = true): Actor {
  if (!returns) return { ...plain(a), mode: 'wander', timer: 0, turned: { phase: 'quit', since: tick } }
  const until = ((tick as number) + Math.round(WOUND.givesUpSeconds * TICK_HZ)) as AnimalTickInput['tick']
  return { ...plain(a), mode: 'wander', timer: 0, turned: { phase: 'quit', since: tick, until } }
}

const givenUp = (a: Actor): boolean => a.turned?.phase === 'quit' || a.turned?.phase === 'gone'

/**
 * R167 (1): one tick of one that has given you up. Standing (`quit`), it faces you, its eyes on you, as long as a rise shows
 * its warning (`TRUCE.warnBeforeAttackSeconds`: its going is shown as long as its coming); then (`gone`) it turns, its eyes
 * out, and walks back to its food and stands there. Its time up, it is a follower again. Found in round four's table
 * (sprawling 9, the first-timer): one that stood until it had been a second in your frame stood the whole time at the
 * door of a player who stayed inside, and rose there again the moment it was a follower, for an hour.
 */
function stepGivenUp(level: BreachLevel, input: AnimalTickInput, a: Actor): [Actor, ActorAttention] {
  const tick = input.tick
  const t = a.turned as Turned
  const p = input.player
  if (t.until !== undefined && (tick as number) >= (t.until as number)) return [keeping(a, tick), WATCHING]
  if (t.phase === 'quit') {
    const stood = ((tick as number) - (t.since as number)) / TICK_HZ
    if (stood < TRUCE.warnBeforeAttackSeconds - TICK_SECONDS / 2) return [{ ...a, facing: yawTo(a.at, p.at) }, WATCHING]
    return [{ ...a, turned: { ...t, phase: 'gone', since: tick }, facing: yawTo(p.at, a.at) }, IGNORING]
  }
  // Actors' ask (20:35Z): it stands while it turns from you, then walks home, at a walk, so it is seen leave.
  if ((tick as number) - (t.since as number) < Math.round(WOUND.goneTurnSeconds * TICK_HZ)) return [a, IGNORING]
  const pack = level.packs.find((k) => k.id === a.pack)
  const home = pack === undefined ? a.at : feedingSpot(level, pack, indexInPack(level, a), tick)
  const walk = PLAYER.walk * (a.damaged === true ? WOUND.hurtPace : 1)
  const w = distance(a.at, home) <= 0.25 ? null : walkPointOn(level, a.at, home, walk)
  return [w === null ? a : { ...a, ...w }, IGNORING]
}

/** R162 (1): its mate killed, it stops where it is and will cry once it has stood a second in your frame. */
function crying(a: Actor, dead: ActorId, tick: AnimalTickInput['tick']): Actor {
  return { ...plain(a), mode: 'wander', timer: 0, turned: { phase: 'cry', since: tick, avenges: dead } }
}

/** R162 (2): it stood in your frame within `WOUND.seenMetres`, or its pair was heard (each phase begins with a sound), lately. */
function seenLately(a: Actor, tick: AnimalTickInput['tick']): boolean {
  const ago = (from: number): boolean => (tick as number) - from <= Math.round(WOUND.seenSeconds * TICK_HZ)
  return (a.framed !== undefined && ago(a.framed.at as number)) || (a.turned !== undefined && ago(a.turned.since as number))
}

const paceOf = (a: Actor): number => speedOf(a.kind) * (a.damaged === true ? WOUND.hurtPace : 1)

/** One tick of a run straight away from you. */
function away(level: BreachLevel, input: AnimalTickInput, a: Actor): Actor {
  const p = input.player.at
  const gap = Math.max(1e-6, distance(a.at, p))
  const far = { x: a.at.x + ((a.at.x - p.x) / gap) * WOUND.keepHurtMetres, z: a.at.z + ((a.at.z - p.z) / gap) * WOUND.keepHurtMetres }
  const w = walkPointOn(level, a.at, far, paceOf(a))
  return w === null ? a : { ...a, ...w }
}

/** You are where no animal reaches you: in a station or the strongpoint, under ground, or in the door's grace. */
const safe = (level: BreachLevel, input: AnimalTickInput): boolean => input.player.inside !== null || underGround(level, input.player) || input.doorGrace

/** One tick of a pair stepped here: running, keeping, crying or rising, each animal with the attention it shows. */
function stepPair(level: BreachLevel, input: AnimalTickInput, _pack: PackId, pair: readonly Actor[], prey: Prey): [Actor, ActorAttention][] {
  const tick = input.tick
  // R162 (2): R139's frame clock runs for each, within the distance its eyes read at.
  const members = pair.map((a) => (distance(a.at, input.player.at) <= WOUND.seenMetres ? withFrame(a, framedAfter(level, input, a.framed, a.at)) : a))
  const phase = members[0]?.turned?.phase ?? 'keep'
  const since = (members[0]?.turned?.since ?? tick) as number
  const avenges = members[0]?.turned?.avenges
  const easy = (prey.empty || prey.hurt) && !safe(level, input)
  const colliders = levelColliders(level)
  const seesYou = members.some((a) => distance(a.at, input.player.at) <= WOUND.riseMetres && openBetween(level, a.at, input.player.at, 1.2))
  const facing = (a: Actor): number => yawTo(a.at, input.player.at)
  const rising = (a: Actor): [Actor, ActorAttention] => [
    { ...a, mode: 'stalk', timer: 0, facing: facing(a), turned: { phase: 'rise', since: tick, ...(avenges === undefined ? {} : { avenges }), ...refusedSo(a.turned?.refused) } },
    { state: 'warning', seconds: TRUCE.warnBeforeAttackSeconds, by: 'sight', noticed: HUNTER_SIGHT.warnSeconds, warned: 0 },
  ]
  if (phase === 'run') {
    const done = members.every((a) => a.timer - TICK_SECONDS <= 1e-9)
    // One still buckled (its run's time over `runSeconds`) stands where it is.
    const buckled = (a: Actor): boolean => a.timer > WOUND.runSeconds + 1e-9
    return members.map((a) => (done ? [keepStep(level, input, keeping(a, tick), members), WATCHING] : [{ ...(buckled(a) ? a : away(level, input, a)), timer: a.timer - TICK_SECONDS }, WATCHING]))
  }
  if (phase === 'cry') {
    // R162 (1), R154, R139: it cries once it has stood a second in your frame; until then it comes round into it and stands
    // there, well inside it (R154's margin): one that stood where it came in, at the edge, was left out of it by a walk.
    const framedNow = (a: Actor): boolean => a.framed !== undefined && a.framed.at === tick
    if (members.every((a) => framedNow(a) && (a.framed?.seconds ?? 0) >= STRIKE_WARNING.framedSeconds - 1e-9)) return members.map(rising)
    // Its anger lasts as a hunt's does (HUNTER_SIGHT.hostileForSeconds): one that has not stood in your frame by then (left
    // behind round buildings while you ran on, found in R164's table: a cry 244 s after its kill) lets go and follows.
    if ((tick as number) - since >= Math.round(HUNTER_SIGHT.hostileForSeconds * TICK_HZ)) return members.map((a) => [keepStep(level, input, keeping(a, tick), members), WATCHING])
    return members.map((a) => [framedNow(a) && wellInFrame(input.player, a.at) ? { ...a, mode: 'wander', timer: 0, facing: facing(a) } : keepStep(level, input, a, members), WATCHING])
  }
  if (phase === 'rise') {
    // Easy no longer (a round in the rifle again, or the hit's moment past): it settles and keeps its distance. One that
    // avenges its mate comes whatever the rifle holds (R162 (1)). Stepping into a station does not settle it (found in R162's
    // table: a player on a station's threshold, in and out each tick, made it rise and settle every tick, its sound with it,
    // for 50 minutes); it comes after its warning, and the hunt's rules keep it from you inside.
    if (!(prey.empty || prey.hurt) && avenges === undefined) return members.map((a) => [keepStep(level, input, keeping(a, tick, a.turned?.refused), members), WATCHING])
    const risen = ((tick as number) - since) / TICK_HZ
    // R81: it has shown its warning long enough: it comes, as a pair turned on you by sight comes, and the hunt's rules take it.
    if (risen >= TRUCE.warnBeforeAttackSeconds - TICK_SECONDS / 2) {
      return members.map((a) => [
        { ...a, mode: 'stalk', timer: 0, facing: facing(a), turned: { phase: 'in', since: tick, ...(avenges === undefined ? {} : { avenges }), ...refusedSo(a.turned?.refused) } },
        { state: 'hostile', seconds: HUNTER_SIGHT.hostileForSeconds, by: 'sight', noticed: HUNTER_SIGHT.hostileSeconds, warned: risen },
      ])
    }
    return members.map((a) => [{ ...a, facing: facing(a) }, { state: 'warning', seconds: TRUCE.warnBeforeAttackSeconds - risen, by: 'sight', noticed: HUNTER_SIGHT.warnSeconds + risen, warned: risen }])
  }
  // Keeping: on easy prey every one that has you in its line of sight rises at once; that rise is the tell. R162 (2): only
  // a pair seen or heard lately; one that was not walks on to its place at the frame's edge first.
  if (easy && seesYou && members.every((a) => seenLately(a, tick))) return members.map(rising)
  return members.map((a) => [keepStep(level, input, a, members), WATCHING])
}

/** `a` with its frame record set, the key gone when there is none (state round-trips through JSON). */
function withFrame(a: Actor, framed: Framed | undefined): Actor {
  if (framed !== undefined) return { ...a, framed }
  const { framed: _f, ...rest } = a
  return rest
}

/**
 * One tick of keeping its distance: `WOUND.keepMetres` from you (the wounded `keepHurtMetres`), `keepDegrees` off your look on
 * the side the pair is on, its animals `fanMetres` apart across that line; walking with you, and standing facing you there.
 */
function keepStep(level: BreachLevel, input: AnimalTickInput, a: Actor, members: readonly Actor[]): Actor {
  const p = input.player
  const lead = members[0] ?? a
  const off = turnFrom(p.yaw, yawTo(p.at, lead.at))
  const side = off >= 0 ? 1 : -1
  const yaw = p.yaw + (side * WOUND.keepDegrees * Math.PI) / 180
  const metres = a.damaged === true ? WOUND.keepHurtMetres : WOUND.keepMetres
  const slot = members.findIndex((m) => m.id === a.id) - (members.length - 1) / 2
  const across = { x: -exact.cos(yaw), z: exact.sin(yaw) }
  const spot = { x: p.at.x - exact.sin(yaw) * metres + across.x * slot * WOUND.fanMetres, z: p.at.z - exact.cos(yaw) * metres + across.z * slot * WOUND.fanMetres }
  // Its own mode whatever else asked of it (the siren's wake takes sleeping pairs, and a follower is not one).
  const { searchAt: _s, ...own } = a
  const kept: Actor = { ...own, mode: 'wander', timer: 0 }
  if (distance(a.at, spot) <= 0.25) return { ...kept, facing: yawTo(a.at, p.at) }
  // Found playing through the hand (R162, 2026-12-19): one that stood 20 degrees off your look stepped back there as you
  // turned to it, so no sight could be put on a follower. Already in your frame (this tick) at about its distance, it stands.
  if (a.framed?.at === input.tick && wellInFrame(p, a.at) && Math.abs(distance(a.at, p.at) - metres) <= WOUND.keepSlackMetres) return { ...kept, facing: yawTo(a.at, p.at) }
  const w = walkPointOn(level, a.at, spot, paceOf(a))
  return w === null ? { ...kept, facing: yawTo(a.at, p.at) } : { ...kept, ...w }
}

/**
 * Inside your frame by R154's margin (`FODDER.frameMarginDegrees` within half `NIGHT_PRINT.fovDegrees`): where one that stands
 * to be seen or aimed at stops. Found in R162's table: a mate that stopped on the frame's edge as it came in was out of the
 * frame again at your next step, and waited up to 457 s to cry.
 */
function wellInFrame(p: AnimalTickInput['player'], at: Vec2): boolean {
  return Math.abs(turnFrom(p.yaw, yawTo(p.at, at))) <= ((NIGHT_PRINT.fovDegrees / 2 - FODDER.frameMarginDegrees) * Math.PI) / 180
}

/**
 * R169 (2): whether you could see an animal at `at` turn: inside the frame's half of `NIGHT_PRINT.fovDegrees` (R139's
 * frame), within the night's sight (`NIGHT_PRINT.far`: nothing shows beyond the fog), and nothing standing between.
 */
export function seenTurning(level: BreachLevel, p: Pick<AnimalTickInput['player'], 'at' | 'yaw'>, at: Vec2): boolean {
  if (distance(at, p.at) > NIGHT_PRINT.far) return false
  return Math.abs(turnFrom(p.yaw, yawTo(p.at, at))) <= (NIGHT_PRINT.fovDegrees * Math.PI) / 360 && openBetween(level, at, p.at, 1.2)
}

/** The world yaw that faces from `a` to `b` (as step.ts's). */
function yawTo(a: Vec2, b: Vec2): number {
  const dx = b.x - a.x
  const dz = b.z - a.z
  return dx === 0 && dz === 0 ? 0 : exact.atan2(-dx, -dz) + 0
}

/** The signed angle from yaw `from` to yaw `to`, in (-pi, pi]. */
function turnFrom(from: number, to: number): number {
  return exact.atan2(exact.sin(to - from), exact.cos(to - from))
}

/**
 * The second fight's changes between two ticks of a night, for the view, the sound and the tools: a pair hunter newly hurt,
 * a pair newly running, following or rising. One event a pack (a wound, one an animal).
 */
export function packEventsOf(before: BreachState, after: BreachState): PackEvent[] {
  if (after.fight !== 'wound') return []
  const out: PackEvent[] = []
  const empty = after.armed && after.rounds === 0
  const seen = new Set<string>()
  const once = (key: string, e: PackEvent): void => {
    if (seen.has(key)) return
    seen.add(key)
    out.push(e)
  }
  for (const a of after.actors) {
    const was = before.actors[a.id]
    if (was === undefined || a.pack === null) continue
    if (a.damaged === true && was.damaged !== true && a.mode !== 'dead') out.push({ kind: 'packWounded', actor: a.id, at: a.at })
    const phase = a.mode === 'dead' ? undefined : a.turned?.phase
    const then = was.turned
    const changed = a.turned !== undefined && (then === undefined || then.since !== a.turned.since)
    if (!changed || phase === undefined) continue
    if (phase === 'run') {
      const pack = after.actors.filter((x) => x.pack === a.pack)
      const killed = pack.some((x) => x.mode === 'dead' && before.actors[x.id]?.mode !== 'dead')
      const wounded = pack.some((x) => x.damaged === true && before.actors[x.id]?.damaged !== true)
      once(`r${a.pack}`, { kind: 'packRuns', pack: a.pack, at: a.at, why: wounded ? 'wounded' : killed ? 'killed' : 'saw' })
    } else if (phase === 'keep') once(`k${a.pack}`, { kind: 'packFollows', pack: a.pack, at: a.at })
    else if (phase === 'rise' && a.turned?.avenges !== undefined) once(`c${a.pack}`, { kind: 'packCries', pack: a.pack, actor: a.id, at: a.at })
    else if (phase === 'rise') once(`u${a.pack}`, { kind: 'packRises', pack: a.pack, at: a.at, why: empty ? 'empty' : 'hurt' })
    else if (phase === 'in' && then?.phase === 'rise') once(`i${a.pack}`, { kind: 'packComes', pack: a.pack, at: a.at, why: a.turned?.avenges !== undefined ? 'avenge' : empty ? 'empty' : 'hurt' })
    else if (phase === 'quit') once(`q${a.pack}`, { kind: 'packGivesUp', pack: a.pack, at: a.at })
  }
  return out
}
