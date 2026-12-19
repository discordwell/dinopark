/**
 * lane/pack, 2026-12-19. The second fight (docs/design/round-6/pack.md; 07 rule 18 and section 12), chosen only at the test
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
 */
import type { Actor, ActorAttention, AnimalTickInput, AnimalTickResult, BreachState, Fight, PackEvent, Turned } from '../../../contract/breach.ts'
import type { BreachAct } from '../../../contract/game.ts'
import type { PackId } from '../../../contract/ids.ts'
import type { BreachLevel } from '../../../contract/level.ts'
import { HUNTER_SIGHT, SMALL, TRUCE, WOUND } from '../../data/animals.ts'
import { TICK_HZ, TICK_SECONDS } from '../../data/scale.ts'
import { lineOfSight } from '../../geom/ray.ts'
import { distance, type Vec2 } from '../../geom/vec2.ts'
import { levelColliders } from '../../../level/geometry.ts'
import { huntsBySight } from '../sight.ts'
import { speedOf } from './spawn.ts'
import { stepAnimals, walkPointOn } from './step.ts'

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

/** The second fight chosen for a night (the test door's `&fight=wound`): its one field. */
export function withFight(act: BreachAct, fight: Fight): BreachAct {
  return { ...act, breach: { ...act.breach, fight } }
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
    why.set(shot.pack, kills ? 'killed' : 'wounded')
    // 07 rule 18's "every pair of its zone", read as the pairs awake to you near by: they saw what the rifle does.
    if (WOUND.witnessesTurn) {
      for (const a of input.actors) {
        if (a.pack === null || why.has(a.pack) || a.mode === 'dead' || !pairHunter(a) || a.busy !== undefined) continue
        const keeping = a.turned !== undefined && (a.turned.phase === 'keep' || a.turned.phase === 'run')
        const awake = (input.attention[a.id]?.state ?? 'ignoring') !== 'ignoring' || a.mode === 'alert' || a.mode === 'stalk' || a.mode === 'crouch' || a.mode === 'leap' || a.turned !== undefined
        if (!keeping && awake && distance(a.at, input.player.at) <= WOUND.witnessMetres) why.set(a.pack, 'saw')
      }
    }
  }
  // The pairs stepped here, a pair at a time.
  for (const [pack, members] of packsOf(input.actors.filter((a) => ownStep(a) && !(turns && a.pack === shot.pack)))) {
    for (const [a, att] of stepPair(level, input, pack, members, prey)) {
      actors[a.id] = a
      attention[a.id] = att
    }
  }
  // A pair that came in and that the hunt has let go of (lost you, gave up, or its hostility ran out) falls back to following.
  for (const a of actors) {
    if (a.turned?.phase !== 'in' || a.mode === 'dead' || a.busy !== undefined || (attention[a.id]?.state ?? 'ignoring') !== 'ignoring') continue
    actors[a.id] = keeping(a, tick)
    attention[a.id] = WATCHING
  }
  // The pair the round met, and those that saw it: they turn from you and run.
  for (const a of input.actors) {
    if (a.pack === null || !why.has(a.pack)) continue
    const now = actors[a.id] as Actor
    if (now.mode === 'dead' || now.busy !== undefined) continue
    actors[a.id] = running(level, input, now, tick)
    attention[a.id] = WATCHING
  }
  return { ...r, actors, attention }
}

/** The actors of each pack, by pack, in id order. */
function packsOf(actors: readonly Actor[]): Map<PackId, Actor[]> {
  const out = new Map<PackId, Actor[]>()
  for (const a of actors) if (a.pack !== null) out.set(a.pack, [...(out.get(a.pack) ?? []), a])
  return out
}

/** Without what the hunt keeps while it hunts you (its frame, its tell, its strike, a search, a standoff). */
function plain(a: Actor): Actor {
  const { shown: _s, struck: _k, framed: _f, toldAt: _t, searchAt: _a, standoff: _o, ...rest } = a
  return rest
}

const turnedNow = (phase: Turned['phase'], tick: AnimalTickInput['tick']): Turned => ({ phase, since: tick })

/** It turns from you and runs, the wounded at its hurt pace. */
function running(level: BreachLevel, input: AnimalTickInput, a: Actor, tick: AnimalTickInput['tick']): Actor {
  return away(level, input, { ...plain(a), mode: 'flee', timer: WOUND.runSeconds, turned: turnedNow('run', tick) })
}

function keeping(a: Actor, tick: AnimalTickInput['tick']): Actor {
  return { ...plain(a), mode: 'wander', timer: 0, turned: turnedNow('keep', tick) }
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
const safe = (input: AnimalTickInput): boolean => input.player.inside !== null || input.player.underground !== null || input.doorGrace

/** One tick of a pair stepped here: running, keeping or rising, each animal with the attention it shows. */
function stepPair(level: BreachLevel, input: AnimalTickInput, _pack: PackId, members: readonly Actor[], prey: Prey): [Actor, ActorAttention][] {
  const tick = input.tick
  const phase = members[0]?.turned?.phase ?? 'keep'
  const since = (members[0]?.turned?.since ?? tick) as number
  const easy = (prey.empty || prey.hurt) && !safe(input)
  const colliders = levelColliders(level)
  const seesYou = members.some((a) => distance(a.at, input.player.at) <= WOUND.riseMetres && lineOfSight(colliders, a.at, input.player.at))
  const facing = (a: Actor): number => yawTo(a.at, input.player.at)
  if (phase === 'run') {
    const done = members.every((a) => a.timer - TICK_SECONDS <= 1e-9)
    return members.map((a) => (done ? [keepStep(level, input, keeping(a, tick), members), WATCHING] : [{ ...away(level, input, a), timer: a.timer - TICK_SECONDS }, WATCHING]))
  }
  if (phase === 'rise') {
    // Easy no longer (a round in the rifle again, mended, or out of reach): it settles and keeps its distance.
    if (!easy) return members.map((a) => [keepStep(level, input, keeping(a, tick), members), WATCHING])
    const risen = ((tick as number) - since) / TICK_HZ
    // R81: it has shown its warning long enough: it comes, as a pair turned on you by sight comes, and the hunt's rules take it.
    if (risen >= TRUCE.warnBeforeAttackSeconds - TICK_SECONDS / 2) {
      return members.map((a) => [
        { ...a, mode: 'stalk', timer: 0, facing: facing(a), turned: turnedNow('in', tick) },
        { state: 'hostile', seconds: HUNTER_SIGHT.hostileForSeconds, by: 'sight', noticed: HUNTER_SIGHT.hostileSeconds, warned: risen },
      ])
    }
    return members.map((a) => [{ ...a, facing: facing(a) }, { state: 'warning', seconds: TRUCE.warnBeforeAttackSeconds - risen, by: 'sight', noticed: HUNTER_SIGHT.warnSeconds + risen, warned: risen }])
  }
  // Keeping: on easy prey every one that has you in its line of sight rises at once; that rise is the tell.
  if (easy && seesYou) {
    return members.map((a) => [{ ...a, mode: 'stalk', timer: 0, facing: facing(a), turned: turnedNow('rise', tick) }, { state: 'warning', seconds: TRUCE.warnBeforeAttackSeconds, by: 'sight', noticed: HUNTER_SIGHT.warnSeconds, warned: 0 }])
  }
  return members.map((a) => [keepStep(level, input, a, members), WATCHING])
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
  const across = { x: -Math.cos(yaw), z: Math.sin(yaw) }
  const spot = { x: p.at.x - Math.sin(yaw) * metres + across.x * slot * WOUND.fanMetres, z: p.at.z - Math.cos(yaw) * metres + across.z * slot * WOUND.fanMetres }
  // Its own mode whatever else asked of it (the siren's wake takes sleeping pairs, and a follower is not one).
  const { searchAt: _s, ...own } = a
  const kept: Actor = { ...own, mode: 'wander', timer: 0 }
  if (distance(a.at, spot) <= 0.25) return { ...kept, facing: yawTo(a.at, p.at) }
  const w = walkPointOn(level, a.at, spot, paceOf(a))
  return w === null ? { ...kept, facing: yawTo(a.at, p.at) } : { ...kept, ...w }
}

/** The world yaw that faces from `a` to `b` (as step.ts's). */
function yawTo(a: Vec2, b: Vec2): number {
  const dx = b.x - a.x
  const dz = b.z - a.z
  return dx === 0 && dz === 0 ? 0 : Math.atan2(-dx, -dz) + 0
}

/** The signed angle from yaw `from` to yaw `to`, in (-pi, pi]. */
function turnFrom(from: number, to: number): number {
  return Math.atan2(Math.sin(to - from), Math.cos(to - from))
}

/**
 * The second fight's changes between two ticks of a night, for the view, the sound and the tools: a pair hunter newly hurt,
 * a pair newly running, following or rising. One event a pack (a wound, one an animal).
 */
export function packEventsOf(before: BreachState, after: BreachState): PackEvent[] {
  if (after.fight !== 'wound') return []
  const out: PackEvent[] = []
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
    else if (phase === 'rise') once(`u${a.pack}`, { kind: 'packRises', pack: a.pack, at: a.at, why: after.armed && after.rounds === 0 ? 'empty' : 'hurt' })
  }
  return out
}
