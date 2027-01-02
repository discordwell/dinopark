/**
 * Unit `breach-animals`. One tick of every actor and the headline (r68 to r73, r81, r82, r88 to
 * r91, table 3.7): fodder notices, crouches and leaps; large animals hold territory, swing, charge
 * and rest; the big one hears horns, comes, searches, charges and goes home (05 rules 8 and 11).
 * Nothing attacks underground or inside a station or the strongpoint. Nothing here draws: every
 * difference between two ticks comes from the level and the input.
 */
import { assetSpec } from '../../../contract/asset-names.ts'
import { shoneOn } from './beam.ts'
import type { Actor, ActorAttention, AnimalTickInput, AnimalTickResult, BigHunt, BreachEvent, Framed, HeadlineState, Noise, NoiseKind, PlayerState } from '../../../contract/breach.ts'
import type { ActorId, PackId, SiteCell } from '../../../contract/ids.ts'
import type { BreachLevel, CellKind } from '../../../contract/level.ts'
import type { GlassBlow } from '../../../contract/ownPark.ts'
import { inATunnel, jawsReach, underGround, offTheGround } from '../aloft.ts'
import { atGrate, gratesIn, overHim, type AtGrate } from './atGrates.ts'
import { leapsThrough } from '../holes.ts'
import { LAND } from '../../data/land.ts'
import { AT_GRATE } from '../../data/atGrates.ts'
import { goesOut, insideOn, inThereWithHim, openedBelow } from './comesIn.ts'
import { allInside } from './longBody.ts'
import { wrapAngle } from '../player.ts'
import { collidersIn } from '../../geom/colliders.ts'
import { signedDistance } from '../../geom/shapes.ts'
import { ANIMAL_UNSEEN, ANIMAL_WAY, BIG_ONE, BIG_ONE_NIGHT, STRIKE_WARNING, FLOCK, FODDER, HEADLINE, LARGE, LETS_BE, LONG, MEANS_IT, REACH, HUNTER_SIGHT, LEADER_PATROL, RELAY_SEARCH, SMALL, TRUCE } from '../../data/animals.ts'
import { SITE, TICK_HZ, TICK_SECONDS } from '../../data/scale.ts'
import { createRng } from '../../rng.ts'
import { COMPANION, FLARE, HOLDS, JOB, PLAYER, SAVE, SCENE_HOLD } from '../../data/breach.ts'
import { bodyOf } from '../player.ts'
import type { PenNight } from '../../../contract/room.ts'
import { shutInBy, trunkOf } from '../shoulder.ts'
import { seesFlare } from '../flare.ts'
import { GUARD_SCENE, NIGHT_PRINT } from '../../data/look.ts'
import { KEEPER_EARS } from '../../data/room.ts'
import { DINNER } from '../../data/dinner.ts'
import { BAND_05 } from '../../data/frontBack.ts'
import { SPECIES } from '../../data/species.ts'
import { lineOfSight, raycast } from '../../geom/ray.ts'
import { covered } from '../cover.ts'
import { moveCircle } from '../../geom/move.ts'
import { add, distance, forward, scale, sub, type Vec2 } from '../../geom/vec2.ts'
import { cellCentreWorld, cellOfWorld, tickOf } from '../../ids.ts'
import { levelColliders, levelNav } from '../../../level/geometry.ts'
import { feedingNow, feedingSpot, heldHome, indexInPack, penCells, penCentre, speedOf } from './spawn.ts'
import { heldAt, huntsBySight, sightMetres } from '../sight.ts'
import { clearLine, fieldTo, localNextPoint, nextPoint, openNear } from '../way.ts'
import { herdStep } from './herd.ts'
import { stridesOn } from './bigShown.ts'
import { bigByNet, bigGoes, STOPS } from './bigWay.ts'
import { bigOneSetsOut, errandPace, huntsTheNight, PASSING } from './bigOneNight.ts'
import { attentionOf as prowlAttention, down, prowlOn, thinkProwl, turned, type Thought } from './prowl.ts'
import { awayOn, bleeds, fallen, graze } from './grazed.ts'
import { JEEP } from '../../data/journey.ts'
import { GRAZE, PROWLERS } from '../../data/prowl.ts'
import { HEIGHTS } from '../../data/ground.ts'
import { animalSeesYou, lineReach, youSee } from '../../ground/sight.ts'
import { feetOf, floorAt, groundAt, inTheWay, landed, moveBody, spotOf, worldOf } from '../../ground/world.ts'
import { comesTo, fitOf, HUNTER, netOf, stepToward, walksStraight } from '../../ground/ways.ts'
import * as exact from '../../geom/exactMath.ts'
import { holderHome, holderOf, inHeldPen, isUp, keptPenOf, nearestOnSegment, onFoot, within } from '../roomPlace.ts'
import { trainPlace } from './alongside.ts'
import { atPanes, inWhichGlass, without } from './atPanes.ts'
import { goneOf, onOwnSide } from '../tunnels.ts'
import type { HomePlace } from '../atHome.ts'
import { farCorner, inPen as standsInPen, keptPlace, largeMinds } from './holders.ts'
import { atItsPlace, wirePlace } from './atTheWire.ts'
import { duckPlace } from './ducks.ts'

type Hit = AnimalTickResult['hits'][number]

/** A float tolerance for distances summed tick by tick. */
const EPSILON = 1e-9
/** A hunter this near the spot it makes for stands there. */
const ARRIVED = 0.25

interface Tick {
  readonly level: BreachLevel
  readonly input: AnimalTickInput
  readonly player: PlayerState
  /** r73, r83, r91: underground, inside a station or the strongpoint. */
  readonly safe: boolean
  /** R30: safe from packs, as anywhere `safe` is, or in the door's grace. */
  readonly packSafe: boolean
  readonly playerCell: SiteCell | null
  readonly events: BreachEvent[]
  readonly hits: Hit[]
  /** R54: each actor's attention this tick, by actor id, and the actors that heard a loud act this tick. */
  readonly attention: readonly ActorAttention[]
  readonly heard: ReadonlySet<ActorId>
  /** R72: the small ones that scatter this tick, and from which loud act. */
  readonly scatter: ReadonlyMap<ActorId, Noise>
  /** R87: the hunters a relay that came on this tick calls to it, and where it stands. */
  readonly search: ReadonlyMap<ActorId, Vec2>
  /** R123: a member stepped in a moment ago: nothing lands on you. */
  readonly shielded: boolean
  /**
   * R125, round eleven, R154: the packs in company: one of them has crouched or leapt (Actor.struck), having stood in your
   * view `FODDER.showSeconds`, or has fallen. Every one of such a pack is a striker and crouches as soon as it stands in your view.
   */
  readonly shownPacks: ReadonlySet<PackId>
  /** R154: each hunting pack's striker this tick, the one that shows itself; the rest close round you (`strikersOf`). */
  readonly strikers: ReadonlyMap<PackId, ActorId>
  /** R154: how far you moved this tick, metres a second (0 when the input does not say where you stood). */
  readonly playerSpeed: number
  /** R182 (1): the growl's rule (not `ANIMAL_UNSEEN.walksIntoView`): every bite after its growl, from where the animal stands. */
  readonly growls: boolean
  /**
   * R182 (1), rule 7: within `ANIMAL_UNSEEN.restSeconds` of the last bite, while a man's scene plays (`shielded`), or in what
   * you cannot break off: nothing starts in or lands.
   */
  readonly resting: boolean
  /** R182 (1), rule 6: the one that began its strike this tick (stepped in id order), so no other begins beside it. */
  readonly began: { id: ActorId | null }
  /** R232 (prowl.ts): what each prowling pair knows this tick, and which of them have you in their eyes. Null without `&night=one`. */
  readonly prowl: Thought | null
  /** R351: which of his tunnels' glass you are in; and the blows on it this tick. */
  readonly glass: number | null
  readonly blows: GlassBlow[]
  /** By which iron grate he is known of from over a tunnel, if by any (atGrates.ts). */
  readonly under: AtGrate | null
}

/** R43: the truce's resting state. */
export const IGNORING: ActorAttention = { state: 'ignoring', seconds: 0, by: null, noticed: 0 }

export function stepAnimals(level: BreachLevel, input: AnimalTickInput): AnimalTickResult {
  const player = input.player
  const safe = underGround(level, player) || player.inside !== null || input.shutIn === true
  const { attention, heard, scatter, search } = attend(level, input)
  // R232: a prowling pair goes by its own eyes and ears (prowl.ts) in place of the sight clock and the loud acts above.
  const prowl = input.prowl === undefined ? null : thinkProwl(level, input, input.prowl)
  if (prowl !== null) {
    for (const a of input.actors) {
      const mind = a.pack === null ? undefined : prowl.byPack.get(a.pack), away = a.grazed?.away !== undefined
      if ((mind === undefined && !away) || a.mode === 'dead') continue
      // R423: one that is away with its hurt hunts nobody.
      attention[a.id] = mind === undefined ? IGNORING : prowlAttention(mind, input.attention[a.id])
      heard.delete(a.id)
      search.delete(a.id)
    }
  }
  const t: Tick = {
    level,
    input,
    player,
    safe,
    packSafe: safe || input.doorGrace,
    playerCell: cellOfWorld(player.at, level.cellWorldMetres),
    events: prowl === null ? [] : [...prowl.events],
    hits: [],
    prowl,
    glass: inWhichGlass(level, input),
    blows: [],
    under: atGrate(level, player, input.sounds, input.rooms),
    attention,
    heard,
    scatter,
    search,
    shielded: input.shielded === true,
    shownPacks: new Set(input.actors.filter((a) => a.pack !== null && (a.struck === true || a.mode === 'crouch' || a.mode === 'leap' || (a.mode === 'dead' && a.gone === undefined))).map((a) => a.pack as PackId)),
    strikers: strikersOf(input, (a) => (prowl === null ? 0 : prowl.eyes.has(a.id) ? (openTo({ level, player }, a) ? 2 : 1) : 0)),
    playerSpeed: input.from === undefined ? 0 : distance(input.from, player.at) / TICK_SECONDS,
    growls: !ANIMAL_UNSEEN.walksIntoView,
    began: { id: null },
    resting: input.helpless === true || input.shielded === true || (input.lastBite !== undefined && (input.tick as number) - (input.lastBite as number) < Math.round(ANIMAL_UNSEEN.restSeconds * TICK_HZ)),
  }
  const alerted = packsAlerted(t)
  for (const pack of alerted) t.events.push({ kind: 'packAlerted', pack })
  // R89, 05 rule 4: a truce pack that has just noticed you lifts its head and looks, as it rises.
  const looked = new Set<string>()
  for (const a of input.actors) {
    const key = groupOf(a)
    if (a.pack === null || a.mode === 'dead' || looked.has(key) || !truceGroups(level).has(key)) continue
    const before = input.attention[a.id]?.noticed ?? 0
    const now = attention[a.id]?.noticed ?? 0
    if (before < HUNTER_SIGHT.warnSeconds - EPSILON && now >= HUNTER_SIGHT.warnSeconds - EPSILON && (input.attention[a.id]?.state ?? 'ignoring') === 'ignoring') {
      looked.add(key)
      t.events.push({ kind: 'animalLooks', pack: a.pack, at: a.at, toward: player.at, seconds: TRUCE.lookSeconds })
    }
  }
  // From one that is down in a tunnel with him he is not safe, though from all others.
  const beside = level.land?.below === undefined || prowl === null ? undefined : inThereWithHim(level, player, prowl.minds), with_: Tick = beside === undefined || beside.size === 0 ? t : { ...t, safe: false, packSafe: false }
  const went = input.actors.map((a) => { const u = beside?.has(a.id) === true ? with_ : t; return input.out?.has(a.id) === true ? a : wild(u, a, unframed(u, stepActor(u, framing(u, held(u, a)), alerted))) })
  const fell = prowl === undefined || prowl === null ? undefined : went.find((a, k) => a.mode === 'dead' && input.actors[k]!.mode !== 'dead' && a.pack !== null)?.pack
    // R423: it hears that one scream as it would hear it fall.
    ?? went.find((a, k) => a.grazed?.away !== undefined && input.actors[k]!.grazed?.away === undefined)?.grazed!.away!.pack
  const hurt = went.map((a, k) => (a.grazed === undefined ? a : bleeds(input.actors[k]!, a, input.tick)))
  const stepped = fell === undefined ? hurt : hurt.map((a) => (a.pack === fell && a.mode !== 'dead' ? { ...a, mateFell: input.tick } : a))
  // On a night with heights each stands on what is under it: a slope walked, an edge taken in a bound.
  const actors = level.heights === undefined ? stepped : stepped.map((a, k): Actor => {
    if (input.out?.has(a.id) === true) return a
    const stood = feetOf(level, input.actors[k]!), hole = a.pack === null || a.feet === undefined || a.feet === stood ? undefined : leapsThrough(level, input.rooms, a)
    // In by a hole in the ceiling of his tunnel, or out: its feet are its leap's.
    if (hole !== undefined) { if ((stood < hole.g.floor + LAND.tunnel.high) !== (a.feet! < hole.g.floor + LAND.tunnel.high)) t.events.push({ kind: 'bounds', actor: a.id, at: a.at, metres: hole.g.top - hole.g.floor, down: a.feet! < stood }); return a }
    const feet = landed(worldOf(level), a.at, stood, TICK_SECONDS)
    // Leaving what it stood on for something a bound off, it is heard.
    const goes = floorAt(worldOf(level), a.at, stood) - stood
    if (a.pack !== null && Math.abs(goes) > BOUND_HEARD && Math.abs(floorAt(worldOf(level), input.actors[k]!.at, stood) - stood) < 0.1) t.events.push({ kind: 'bounds', actor: a.id, at: a.at, metres: Math.abs(goes), down: goes < 0 })
    return a.feet === feet ? a : { ...a, feet }
  })
  const headline = stepHeadline(t, input.headline)
  if (t.growls) {
    actors.forEach((a, k) => strikeOff(t, a.id, input.actors[k]!, a))
    strikeOff(t, 'headline', input.headline, headline)
  }
  return { actors, attention, headline, hits: t.hits, events: t.events, ...(t.blows.length === 0 ? {} : { blows: t.blows }), ...(prowl === null ? {} : { prowl: prowl.minds }) }
}

// ---------------------------------------------------------------- the truce (R43, R54, R59)

/** An edge lower than this it steps over, metres. */
const BOUND_HEARD = 0.9
/** An actor's attention this tick; an actor the input has none for ignores you (R43). */
const attentionOf = (t: Tick, a: Actor): ActorAttention => t.attention[a.id] ?? IGNORING

/**
 * R59: the sight clocks, one a pack (any of its animals seeing you runs it) and one for each loose
 * large hunter. Nothing sees you inside a station, underground or in the door's grace (R30).
 */
function sightClocks(level: BreachLevel, input: AnimalTickInput): Map<string, number> {
  const player = input.player
  const hidden = player.inside !== null || underGround(level, player) || input.doorGrace
  const reach = sightMetres(player, input.lit)
  const seen = new Map<string, boolean>()
  const was = new Map<string, number>()
  /** Each group's nearest gap to you now, and to where you stood at the tick's start. */
  const gaps = new Map<string, { now: number; then: number }>()
  for (const a of input.actors) {
    if (a.mode === 'dead' || !huntsBySight(a.kind) || (a.pack === null && heldAt(level, a))) continue
    const key = groupOf(a)
    if (!was.has(key)) was.set(key, input.attention[a.id]?.noticed ?? 0)
    const gap = gaps.get(key)
    const now = distance(a.at, player.at)
    const then = input.from === undefined ? now : distance(a.at, input.from)
    if (gap === undefined || now < gap.now) gaps.set(key, { now, then })
    if (seen.get(key)) continue
    seen.set(key, !hidden && now <= reach + EPSILON && animalSeesYou(level, a, player))
  }
  const out = new Map<string, number>()
  for (const [key, sees] of seen) {
    const before = was.get(key) ?? 0
    // 05 rule 4 (over R89's truce packs, which only looked): every pack rises. Backing off settles it: while you
    // move away from it its clock runs back, seen or not (actors' ask of 19:52Z).
    const gap = gaps.get(key)
    const backing = gap !== undefined && gap.now > gap.then + EPSILON
    out.set(key, sees && !backing ? Math.min(HUNTER_SIGHT.hostileSeconds, before + TICK_SECONDS) : Math.max(0, before - HUNTER_SIGHT.backRate * TICK_SECONDS))
  }
  return out
}

/** R89: the groups of the level's truce packs. */
const truceMemo = new WeakMap<BreachLevel, ReadonlySet<string>>()
function truceGroups(level: BreachLevel): ReadonlySet<string> {
  let set = truceMemo.get(level)
  if (!set) {
    set = new Set(level.packs.filter((p) => p.truce === true).map((p) => `p${p.id}`))
    truceMemo.set(level, set)
  }
  return set
}

/** R72: a compy or gallimimus, which no loud act turns on you. */
const small = (a: Actor): boolean => (SMALL.kinds as readonly string[]).includes(a.kind)

/** R72: a small one still running from a loud act; a sprint's footfalls, heard every tick, do not start it again. */
const scattering = (a: Actor): boolean => a.mode === 'flee' && a.timer > EPSILON

/** A pack shares one attention; any other actor has its own. */
const groupOf = (a: Actor): string => (a.pack === null ? `a${a.id}` : `p${a.pack}`)

/** Round ten (TRUCE.heedSeconds): unarmed, a warning by a loud act (not a relay's call) is one you can heed. */
const heeds = (input: AnimalTickInput, was: ActorAttention): boolean =>
  input.unarmed === true && was.state === 'warning' && was.seconds > 0 && isNoise(was.by) && was.by !== 'relay'

/** A loud act's kind, as an attention's cause (R54). */
const isNoise = (by: ActorAttention['by']): by is NoiseKind => by === 'shot' || by === 'sprint' || by === 'relay'

/**
 * R54: hostility runs down and, with no new cause, goes back to ignoring. R59: each hunter's sight
 * clock runs while it sees you; past its first mark it is warning, at its second hostile, and hostile
 * it stays while it sees you. R72: a loud act scatters the small ones that hear it and turns none of
 * them. R73: one act wakes one thing: of the hunters that hear it, the nearest group (a pack, or a loose
 * tyrannosaurus) warns and turns hostile `TRUCE.wakeWarnSeconds` later, unless one that hears it is
 * already awake, which it keeps hostile; a pack you shoot turns at once. (R108 retired R55's companion
 * clock: nothing warns or turns by it.) R87: a relay's hold is quiet; the
 * relay coming on calls its packs to it (`search`), warning, to the noise and not to you.
 */
function attend(level: BreachLevel, input: AnimalTickInput): { attention: ActorAttention[]; heard: Set<ActorId>; scatter: Map<ActorId, Noise>; search: Map<ActorId, Vec2> } {
  const clocks = sightClocks(level, input)
  const attention: ActorAttention[] = input.actors.map((a) => {
    // The dead mind nothing. Theirs ran on: a pair killed by two shots turned on you three seconds after (`warnFirst`), and
    // called from where it lay (night-step-52: "I heard two animals call from the very place where I had just killed two").
    if (a.mode === 'dead') return IGNORING
    const noticed = clocks.get(groupOf(a)) ?? 0
    const was = input.attention[a.id] ?? IGNORING
    const left = was.state === 'hostile' ? was.seconds - TICK_SECONDS : 0
    const hostile = left > EPSILON ? { ...was, seconds: left, noticed } : null
    // At its second mark the clock stands still only while the hunter sees you.
    if (noticed >= HUNTER_SIGHT.hostileSeconds - EPSILON) {
      return hostile && hostile.seconds >= HUNTER_SIGHT.hostileForSeconds ? hostile : { state: 'hostile', seconds: HUNTER_SIGHT.hostileForSeconds, by: hostile?.by ?? 'sight', noticed }
    }
    if (hostile) return hostile
    // R61, R73, R81: a warning that turns (a loud act's, or any cause's before its first hostility) counts down, then turns.
    if (was.state === 'warning' && was.seconds > EPSILON) {
      const turnsIn = was.seconds - TICK_SECONDS
      if (turnsIn > EPSILON) return { ...was, seconds: turnsIn, noticed }
      // Round ten (TRUCE.heedSeconds): unarmed, a loud act's warning heeded lapses.
      if (heeds(input, was)) return { ...IGNORING, noticed }
      // 05 rule 5: woken by a shot, it comes for you if you stood your ground; walked on, it waits where the shot was.
      if (was.by === 'shot' && a.searchAt !== undefined && distance(input.player.at, a.searchAt) > TRUCE.standMetres + EPSILON) return { state: 'warning', seconds: 0, by: 'shot', noticed }
      return { state: 'hostile', seconds: hostileFor(was.by), by: was.by, noticed }
    }
    // 05 rule 4: risen, it settles only once its clock has run back to nothing (the oracle's 00:34Z: compact night 1's
    // pack 6 rose and lay down every tick for 25 s, its clock crossing the mark up and back as you walked past it).
    const risen = was.state === 'warning' && was.by === 'sight' && noticed > EPSILON
    if (noticed >= HUNTER_SIGHT.warnSeconds - EPSILON || risen) return { state: 'warning', seconds: 0, by: 'sight', noticed }
    // R87, 05 rules 5 and 6: called by a horn, or come to where a shot was, it stays warned while it searches,
    // until it finds you or gives up.
    if (a.mode === 'search') return { state: 'warning', seconds: 0, by: was.by === 'shot' ? 'shot' : 'relay', noticed }
    return { ...IGNORING, noticed }
  })
  const heard = new Set<ActorId>()
  const scatter = new Map<ActorId, Noise>()
  const search = new Map<ActorId, Vec2>()
  const m = level.cellWorldMetres
  const hears = (a: Actor, at: Vec2, cells: number): boolean => a.mode !== 'dead' && distance(a.at, at) / m <= cells + EPSILON
  const turn = (a: Actor, seconds: number, by: ActorAttention['by']): void => {
    heard.add(a.id)
    const was = attention[a.id] ?? IGNORING
    attention[a.id] = was.state === 'hostile' ? { ...was, seconds: Math.max(was.seconds, seconds) } : { state: 'hostile', seconds, by, noticed: was.noticed }
  }
  const alive = input.actors.filter((a) => a.mode !== 'dead')
  const inGroup = (key: string): Actor[] => alive.filter((a) => groupOf(a) === key)
  for (const noise of input.noises) {
    const seconds = TRUCE.noise[noise.kind].seconds
    // R72: the small ones that hear it and are not already hostile or running scatter from it.
    for (const a of alive) if (small(a) && !scattering(a) && hears(a, noise.at, noise.cells) && attention[a.id]?.state !== 'hostile' && !scatter.has(a.id)) scatter.set(a.id, noise)
    // R73: the hunters that hear it (a raptor or dilophosaurus pack, a loose tyrannosaurus): no small
    // one (R72), no plant-eater, no held exhibit.
    const hearers = alive.filter((a) => hears(a, noise.at, noise.cells) && huntsBySight(a.kind) && !(a.pack === null && heldAt(level, a)))
    const awake = [...new Set(hearers.map(groupOf))].filter((key) => inGroup(key).some((a) => attention[a.id]?.state !== 'ignoring'))
    // Those already awake hear it: the hostile stay hostile and come again; unarmed, one warned by an
    // earlier loud act that you kept on past TRUCE.heedSeconds turns now (round ten).
    for (const key of awake) {
      for (const a of inGroup(key)) {
        const was = input.attention[a.id] ?? IGNORING
        if (attention[a.id]?.state === 'hostile' || (noise.kind !== 'relay' && heeds(input, was) && (was.warned ?? 0) >= TRUCE.heedSeconds - EPSILON)) turn(a, seconds, noise.kind)
      }
    }
    if (noise.kind === 'relay') {
      // 05 rule 6: a blast of a pulled job's horn calls one pack: the nearest in its carry not yet called (not
      // searching, not coming for you). It comes to the job and searches round it, warning (R87).
      const called = (a: Actor): boolean => a.mode === 'search' || search.has(a.id) || attention[a.id]?.state === 'hostile'
      const next = [...hearers].filter((a) => a.pack !== null && !inGroup(groupOf(a)).some(called)).sort((x, y) => distance(x.at, noise.at) - distance(y.at, noise.at) || x.id - y.id)[0]
      if (next !== undefined) {
        for (const a of inGroup(groupOf(next))) {
          attention[a.id] = { state: 'warning', seconds: 0, by: 'relay', noticed: attention[a.id]?.noticed ?? 0 }
          search.set(a.id, noise.at)
        }
      }
      continue
    }    // The pack you hit comes at once.
    const shot = noise.kind === 'shot' ? hearers.find((a) => a.id === input.shotHit) : undefined
    if (shot !== undefined) {
      for (const a of inGroup(groupOf(shot))) turn(a, seconds, noise.kind)
      continue
    }
    if (noise.kind === 'shot') {
      // 05 rule 5: a shot wakes the nearest sleeping pack in earshot, awake ones or not; it comes to where the shot
      // was, warning, and turns when its warning runs out if you stood your ground there (`attend`, above).
      const asleep = [...hearers].filter((a) => a.pack !== null && !inGroup(groupOf(a)).some((x) => x.mode === 'search' || search.has(x.id) || attention[x.id]?.state !== 'ignoring'))
      const woken = asleep.sort((x, y) => distance(x.at, noise.at) - distance(y.at, noise.at) || x.id - y.id)[0]
      if (woken === undefined) continue
      for (const a of inGroup(groupOf(woken))) {
        attention[a.id] = { state: 'warning', seconds: TRUCE.wakeWarnSeconds, by: 'shot', noticed: attention[a.id]?.noticed ?? 0 }
        search.set(a.id, noise.at)
      }
      continue
    }
    if (awake.length > 0) continue
    const nearest = [...hearers].sort((x, y) => distance(x.at, noise.at) - distance(y.at, noise.at) || x.id - y.id)[0]
    if (nearest === undefined) continue
    for (const a of inGroup(groupOf(nearest))) attention[a.id] = { state: 'warning', seconds: TRUCE.wakeWarnSeconds, by: noise.kind, noticed: attention[a.id]?.noticed ?? 0 }
  }
  // 05 rule 4: the truce breaks when a pack turns on you by its own sight: every pack with a hunter within
  // TRUCE.breakMetres of you comes too.
  const broke = input.actors.some((a) => attention[a.id]?.state === 'hostile' && attention[a.id]?.by === 'sight' && (input.attention[a.id]?.state ?? 'ignoring') !== 'hostile')
  if (broke) {
    const near = new Set(alive.filter((a) => a.pack !== null && huntsBySight(a.kind) && distance(a.at, input.player.at) <= TRUCE.breakMetres + EPSILON).map(groupOf))
    for (const a of alive) if (near.has(groupOf(a)) && attention[a.id]?.state !== 'hostile') turn(a, HUNTER_SIGHT.hostileForSeconds, 'companion')
  }
  // R81: a large animal you come up to on its ground, or into a held one's pen, warns, then turns;
  // leave before it turns and it lets you go.
  const hidden = input.player.inside !== null || underGround(level, input.player)
  const playerCell = cellOfWorld(input.player.at, m)
  for (const a of alive) {
    if (a.pack !== null || !(a.kind in SPECIES) || SPECIES[a.kind as keyof typeof SPECIES].breach.role.kind === 'flock') continue
    const was = attention[a.id] ?? IGNORING
    const near = !hidden && playerCell !== null && jawsReach(level, a, input.player) && (largeMinds(level, input, a) ?? onItsGround(level, a, input.player.at, playerCell))
    if (!near) {
      if (was.state === 'warning' && was.by === 'ground') attention[a.id] = { ...IGNORING, noticed: was.noticed }
      continue
    }
    if (was.state === 'hostile' || was.by === 'ground') continue
    const shown = was.state === 'warning' ? (input.attention[a.id]?.warned ?? 0) : 0
    attention[a.id] = { state: 'warning', seconds: Math.max(TICK_SECONDS, TRUCE.warnBeforeAttackSeconds - shown), by: 'ground', noticed: was.noticed }
  }
  // lane/room (09 rule 3, src/contract/room.ts): a held pen's pair minds you only inside its pen; outside its fence it walks its round.
  if (level.rooms !== undefined) {
    for (const a of input.actors) {
      if (holderOf(level, a.pack) === undefined || inHeldPen(level, a.pack, input.player)) continue
      attention[a.id] = IGNORING
      heard.delete(a.id)
      search.delete(a.id)
    }
  }
  // Round nine (FODDER.standoffSeconds): one that gave up hunting you lets you be until its count is back to 0.
  for (const a of input.actors) {
    if ((a.standoff ?? 0) >= 0) continue
    attention[a.id] = { ...IGNORING, noticed: 0 }
    heard.delete(a.id)
    search.delete(a.id)
  }
  return { attention: input.actors.map((a) => warnFirst(input.attention[a.id] ?? IGNORING, attention[a.id] ?? IGNORING)), heard, scatter, search }
}

/**
 * R81: nothing turns hostile without having shown its warning for `TRUCE.warnBeforeAttackSeconds`: one
 * that would turn sooner (a shot pack, the companion's break on an animal that had not seen the warning)
 * warns for the time left, then turns. And the warning shown is counted, from its first tick.
 */
function warnFirst(was: ActorAttention, now: ActorAttention): ActorAttention {
  const shown = was.state === 'ignoring' ? 0 : (was.warned ?? 0)
  if (now.state === 'hostile' && was.state !== 'hostile' && shown < TRUCE.warnBeforeAttackSeconds - TICK_SECONDS / 2) {
    return { state: 'warning', seconds: TRUCE.warnBeforeAttackSeconds - shown, by: now.by, noticed: now.noticed, warned: shown + TICK_SECONDS }
  }
  if (now.state === 'ignoring') return now.warned === undefined ? now : { ...now, warned: 0 }
  return { ...now, warned: shown + (now.state === 'warning' ? TICK_SECONDS : 0) }
}

/** R81: how long a cause keeps an animal hostile once it has turned. */
function hostileFor(by: ActorAttention['by']): number {
  if (by === 'sight') return HUNTER_SIGHT.hostileForSeconds
  if (by === 'ground') return TRUCE.groundHostileSeconds
  if (by !== null && isNoise(by)) return TRUCE.noise[by].seconds
  return 0
}

/** R54, R81: you are on a large animal's ground: within `TRUCE.blunderMetres` of it in its territory, or in a held one's pen. */
function onItsGround(level: BreachLevel, a: Actor, at: Vec2, cell: SiteCell): boolean {
  if (heldAt(level, a)) return a.pen !== null && penCells(level, a.pen).includes(cell)
  return territoryOf(level, a).has(cell) && distance(a.at, at) <= TRUCE.blunderMetres + EPSILON
}

/**
 * R55, R59, R61: a warned animal shadows you `shadowMetres` off, facing you. One warned by its own
 * sight or by its relay keeps to its ground: no farther than `HUNTER_SIGHT.tetherMetres` from where
 * its pack feeds, so backing off out of its range runs its clock back and a relay's packs turn where
 * you can see them.
 */
function shadow(t: Tick, a: Actor, speed: number): Actor {
  const spot = shadowSpot(t.level, a, attentionOf(t, a), t.player.at)
  const moved = distance(a.at, spot) <= 0.5 ? a : walkTo(t, a, spot, speed)
  return { ...moved, facing: yawTo(moved.at, t.player.at) }
}

/**
 * The spot a warned animal walks to (asked by look, 2026-12-17 11:50Z): `COMPANION.shadowMetres` from
 * you on the line to it, a pack's animals fanned `COMPANION.fanDegrees` apart round you by their place
 * in the pack, the middle one on the line; one warned by its own sight or a loud act no farther than
 * `HUNTER_SIGHT.tetherMetres` from where its pack feeds.
 */
export function shadowSpot(level: BreachLevel, a: Actor, attention: ActorAttention, player: Vec2): Vec2 {
  const gap = distance(a.at, player)
  const pack = a.pack === null ? undefined : level.packs.find((p) => p.id === a.pack)
  const fan = pack === undefined ? 0 : ((indexInPack(level, a) - (pack.count - 1) / 2) * COMPANION.fanDegrees * Math.PI) / 180
  const along = gap <= EPSILON ? { x: 0, z: 0 } : { x: ((a.at.x - player.x) / gap) * COMPANION.shadowMetres, z: ((a.at.z - player.z) / gap) * COMPANION.shadowMetres }
  const c = exact.cos(fan)
  const s = exact.sin(fan)
  let spot = { x: player.x + along.x * c - along.z * s, z: player.z + along.x * s + along.z * c }
  const home = (attention.by === 'sight' || isNoise(attention.by)) && pack !== undefined ? (holderHome(level, pack.id, player) ?? cellCentreWorld(pack.cell, level.cellWorldMetres)) : null
  if (home !== null && pack !== undefined) {
    const off = distance(home, spot)
    const toHome = distance(player, home)
    if (off > HUNTER_SIGHT.tetherMetres && toHome > EPSILON) {
      // Actors' ask (19:52Z): held at its ground the fan closes to a point and the pack stacks across your line;
      // its animals stand on the edge of their ground toward you, COMPANION.fanSpreadMetres apart across that line.
      const slot = indexInPack(level, a) - (pack.count - 1) / 2
      const toward = { x: (player.x - home.x) / toHome, z: (player.z - home.z) / toHome }
      const reach = Math.max(0, Math.min(HUNTER_SIGHT.tetherMetres, toHome - COMPANION.shadowMetres))
      spot = {
        x: home.x + toward.x * reach - toward.z * slot * COMPANION.fanSpreadMetres,
        z: home.z + toward.z * reach + toward.x * slot * COMPANION.fanSpreadMetres,
      }
    } else if (off > HUNTER_SIGHT.tetherMetres) {
      spot = home
    }
  }
  return spot
}

// ---------------------------------------------------------------- fodder (r81, table 3.7, section 5)

/**
 * Packs whose feeding animals come for you this tick: one you shot, one that heard a loud act (R54;
 * a relay's hold wakes its own packs and any within 6 cells, R19), or a hostile one that notices you.
 * Under the truce an ignoring pack never notices a quiet player (R43).
 */
function packsAlerted(t: Tick): PackId[] {
  const out = new Set<PackId>()
  for (const a of t.input.actors) {
    // R81: only a pack that has turned (its warning shown) comes, so its chitter means they are coming.
    if (a.pack === null || (a.mode !== 'feeding' && a.mode !== 'search') || attentionOf(t, a).state !== 'hostile') continue
    // Found by sound (2026-12-18 20:12Z): one busy over a member (R123) or giving up a standoff stays
    // feeding and cannot come, so it alerts nobody; counted, its pack was alerted every tick it stood there.
    if (a.busy !== undefined || (a.standoff ?? 0) < 0) continue
    // R72: a small one you shoot scatters with the rest that heard the shot; it does not come for you.
    if ((a.id === t.input.shotHit && !small(a)) || t.heard.has(a.id) || noticesYou(t, a)) out.add(a.pack)
  }
  return [...out].sort((x, y) => x - y)
}

function noticesYou(t: Tick, a: Actor): boolean {
  if (t.packSafe) return false
  const cells = distance(a.at, t.player.at) / t.level.cellWorldMetres
  const pack = t.level.packs.find((p) => p.id === a.pack)
  if (pack?.behaviour === 'hunting' && cells <= FODDER.huntCells + EPSILON) return true
  const range = t.input.shotFrom !== null ? FODDER.noticeCellsAfterShot : t.player.stance === 'crouch' ? FODDER.noticeCellsCrouched : FODDER.noticeCells
  return cells <= range + EPSILON && sees(t, a)
}

/** R87: an actor done with a relay's search, without the relay it searched. */
function unsearched(a: Actor): Actor {
  const { searchAt, ...rest } = a
  return searchAt === undefined ? a : rest
}

/** R87: one tick of a search: round the relay `RELAY_SEARCH.circleMetres` out, a pack spread round it. */
function searchRound(t: Tick, a: Actor, relay: Vec2): Actor {
  const pack = t.level.packs.find((p) => p.id === a.pack)
  const share = pack === undefined ? 0 : indexInPack(t.level, a) / pack.count
  const turn = ((t.input.tick as number) / TICK_HZ) * ((RELAY_SEARCH.turnDegreesPerSecond * Math.PI) / 180) + share * 2 * Math.PI
  if (a.sent !== undefined && farOver(t, a.at, relay)) return walkOver(t, a, a.sent)
  const spot = { x: relay.x + exact.sin(turn) * RELAY_SEARCH.circleMetres, z: relay.z + exact.cos(turn) * RELAY_SEARCH.circleMetres }
  return walkTo(t, a, spot, speedOf(a.kind))
}

/** R72: a small one runs straight away from the loud act it heard, for `SMALL.scatterSeconds`. */
function scatterFrom(t: Tick, a: Actor, noise: Noise): Actor {
  t.events.push({ kind: 'scatter', actor: a.id, at: a.at, from: noise.at, noise: noise.kind })
  const facing = distance(a.at, noise.at) <= EPSILON ? a.facing : yawTo(noise.at, a.at)
  return { ...a, mode: 'flee', timer: SMALL.scatterSeconds, facing }
}

/** R72: one tick of a scatter, along the line it took; when its time is up it goes back to `then`. */
function fleeing(t: Tick, a: Actor, then: Actor['mode']): Actor {
  const at = ahead(t, a.at, a.facing, speedOf(a.kind))
  return a.timer - TICK_SECONDS <= EPSILON ? { ...a, at, mode: then, timer: 0 } : { ...a, at, timer: a.timer - TICK_SECONDS }
}

/** Whether a hit can land on you this tick: none has yet, and no man's scene is playing (05 rule 3). */
const open = (t: Tick): boolean => !t.shielded && t.hits.length === 0

/** Addendum 15: the striker that hurt you and its pack hold off their spell (BreachState.spell). */
const spelled = (t: Tick, by: ActorId | 'headline', pack: PackId | null): boolean => {
  const s = t.input.spell
  return s !== undefined && (s.by === by || (pack !== null && s.pack === pack))
}

/** 05 rule 3 (both lost; the owner, 2026-12-19): on the man who stepped in, it stays on him and drops as his scene ends. */
function busyWith(t: Tick, a: Actor, busy: NonNullable<Actor['busy']>): Actor {
  const seconds = busy.seconds - TICK_SECONDS
  if (seconds > EPSILON) return { ...a, busy: { ...busy, seconds } }
  const { busy: _done, ...free } = a
  t.events.push({ kind: 'actorDown', actor: a.id, by: 'member' })
  return { ...free, mode: 'dead', timer: 0 }
}

/**
 * Round twenty (actors' 14:38Z, SCENE_HOLD): while a man's scene plays, a hunter of the striker's pack, or one within
 * SCENE_HOLD.nearMetres of you, stands off: SCENE_HOLD.standMetres out or more, out of the middle of your look, no
 * crouch or leap, facing the man. When the scene ends it comes on as it was.
 */
function givingWay(t: Tick, a: Actor): Actor {
  const scene = t.input.scene
  if (scene === undefined || a.busy !== undefined || !HUNTING_MODES.includes(a.mode)) return a
  const off = distance(a.at, t.player.at)
  if (a.pack !== scene.pack && off > SCENE_HOLD.nearMetres + EPSILON) return a
  const bearing = turnFrom(t.player.yaw, yawTo(t.player.at, a.at))
  const middle = (SCENE_HOLD.middleDegrees * Math.PI) / 180
  // Out of the middle on its own side (the man's side when it stands on your line).
  const manSide = Math.sign(turnFrom(t.player.yaw, yawTo(t.player.at, scene.man))) || 1
  const side = Math.abs(bearing) > EPSILON ? Math.sign(bearing) : -manSide
  const r = Math.max(off, SCENE_HOLD.standMetres)
  // Aimed past the middle's edge by what counts as arrived, so it stops outside it.
  const yaw = t.player.yaw + (Math.abs(bearing) < middle ? side * (middle + ARRIVED / r) : bearing)
  const spot = { x: t.player.at.x - exact.sin(yaw) * r, z: t.player.at.z - exact.cos(yaw) * r }
  const standing: Actor = a.mode === 'crouch' || a.mode === 'leap' ? { ...a, mode: 'stalk', timer: 0, shown: 0 } : { ...a, shown: 0 }
  const left = distance(a.at, spot)
  // By steps no longer than what is left, and content a foot off: you stir as the man dies, and it stepped over its place and back every tick (2026-12-23).
  const moved = t.level.heights === undefined ? (left <= ARRIVED ? standing : walkTo(t, standing, spot, speedOf(a.kind))) : left <= 2 * ARRIVED ? standing : walkTo(t, standing, spot, Math.min(speedOf(a.kind), left / TICK_SECONDS))
  return { ...moved, facing: yawTo(moved.at, scene.man) }
}

/** R125: what counts as standing in your view is counted only while it hunts you; back at its food it starts again. */
/** R372: whether it lay for him, knowing his gun, and is on him from there: it has done its waiting, and its growl out of his view is as short as one he sees. Not where that bite would be his death: then it warns him as ever. */
const springs = (t: Tick, a: Actor | undefined): boolean => a !== undefined && a.pack !== null && t.input.landing !== 'kills' && ((m) => m?.knows === 'coming' && m.leads === a.id)(t.prowl?.byPack.get(a.pack))

const HUNTING_MODES: readonly Actor['mode'][] = ['alert', 'stalk', 'crouch', 'leap']

function stepFodder(t: Tick, given: Actor, alerted: readonly PackId[]): Actor {
  // Round twenty-four: a waiting other's `waits` is set each tick it waits (stalk's last return) and dropped otherwise.
  // A flare it sees burning draws it, or holds it off (FLARE.effect), before anything else it would do.
  const flared = flaring(t, withWaits(given, undefined))
  let next = restless(t, given, givingWay(t, flared ?? fodderStep(t, withWaits(given, undefined), alerted)))
  const hunting = HUNTING_MODES.includes(next.mode)
  // Its place at the wire is let go of once it makes for him or minds him no more.
  if (next.wire !== undefined && (next.mode !== 'stalk' || next.wire === given.wire && distance(next.at, next.wire.at) > distance(given.at, given.wire.at) + 0.05)) {
    const { wire: _wire, ...rest } = next
    next = rest
  }
  if (!hunting && next.shown !== undefined) {
    const { shown: _gone, ...rest } = next
    next = rest
  }
  // Round eleven: its strike stays the pack's first until the pack lets you be.
  if (!hunting && next.struck !== undefined && next.busy === undefined && attentionOf(t, next).state === 'ignoring') {
    const { struck: _done, ...rest } = next
    next = rest
  }
  return next
}

function fodderStep(t: Tick, given: Actor, alerted: readonly PackId[]): Actor {
  const dt = TICK_SECONDS
  if (given.busy !== undefined) return busyWith(t, given, given.busy)
  // R231, R232: one of a prowling pair, until its pair is sure of you; then it turns on you, barking, and hunts as below.
  const mind = given.pack === null ? undefined : t.prowl?.byPack.get(given.pack)
  if (mind?.inside !== undefined && given.mode !== 'leap') return insideOn(t.level, t.input, given, mind, {
    down: (x, way, pace) => down(t.level, x, way, pace, PROWLERS.turn.quick, t.input.tick), growls: (x) => told(t, x.id, x), growling: (x) => fresh(t, x), waits: t.resting || committedElse(t, given.id), ready: (x) => warned(t, x),
  }, t.events)
  // Of a hunter alone: a compy that has got down there goes about it as it does anywhere.
  const out = given.mode === 'leap' || mind === undefined || t.level.land?.below === undefined ? null : goesOut(t.level, t.input, given)
  if (out !== null) return out
  if (mind !== undefined && given.mode !== 'leap') {
    if (mind.knows !== 'coming') return prowlOn(t.level, given, mind, t.input.actors.filter((x) => x.pack === given.pack && x.mode !== 'dead' && x.id < given.id).length, t.input.tick, t.events)
    if (given.mode === 'prowl' || given.mode === 'feeding') {
      const { prowl: _calm, ...roused } = given
      return { ...roused, mode: 'alert', timer: springs(t, given) ? PROWLERS.learns.springs.barkSeconds : PROWLERS.hunt.barkSeconds / 2, facing: yawTo(given.at, t.player.at) }
    }
  }
  // home/rooms (R235): an animal of a zone's pen, or one waiting at a hatch, that minds nothing is where its night has it.
  if (t.input.rooms !== undefined) {
    const at = keptStep(t, given)
    if (at !== null) return at
    if (given.penned !== undefined || given.watches !== undefined) {
      const { penned: _p, watches: _w, ...free } = given
      return fodderStep(t, free, alerted)
    }
  }
  // Round nine (FODDER.standoffSeconds): hunting you a minute without reaching you, it gives up.
  const was = given.standoff ?? 0
  const hunting = (given.mode === 'stalk' || given.mode === 'crouch' || given.mode === 'leap') && attentionOf(t, given).state === 'hostile'
  const standoff = was < 0 ? Math.min(0, was + dt) : hunting ? was + dt : 0
  if (standoff >= FODDER.standoffSeconds - EPSILON) return { ...given, mode: 'feeding', timer: 0, standoff: -FODDER.standoffCooldownSeconds }
  const a: Actor = standoff === 0 && given.standoff === undefined ? given : { ...given, standoff }
  if (standoff < 0) {
    const pack = t.level.packs.find((p) => p.id === a.pack)
    return pack ? { ...walkTo(t, a, feedingNow(t.level, pack, a, t.input.tick), speedOf(a.kind)), mode: 'feeding', timer: 0 } : { ...a, mode: 'feeding', timer: 0 }
  }
  const noise = t.scatter.get(a.id)
  if (noise !== undefined) return scatterFrom(t, a, noise)
  const relay = t.search.get(a.id)
  if (relay !== undefined) {
    const timer = RELAY_SEARCH.seconds + (RELAY_SEARCH.travelSlack * distance(a.at, relay)) / speedOf(a.kind)
    const { sent: _called, ...rest } = a
    return { ...rest, mode: 'search', timer, searchAt: relay, facing: yawTo(a.at, relay) }
  }
  switch (a.mode) {
    case 'search': {
      // R87: come to the relay and search round it; found you (its own sight, R59), it stops and
      // watches you; turned, it comes; its time up, it goes back to its food.
      if (a.pack !== null && alerted.includes(a.pack)) return { ...unsearched(a), mode: 'alert', timer: FODDER.alertSeconds, facing: yawTo(a.at, t.player.at) }
      const att = attentionOf(t, a)
      if (att.state === 'hostile') return { ...unsearched(a), mode: 'stalk', timer: 0 }
      if (a.timer - dt <= EPSILON || a.searchAt === undefined) return { ...unsearched(a), mode: 'feeding', timer: 0 }
      if (att.by === 'sight') return { ...a, timer: a.timer - dt, facing: yawTo(a.at, t.player.at) }
      return { ...searchRound(t, a, a.searchAt), timer: a.timer - dt }
    }
    case 'flee':
      // R72: scattering, until its time is up or the companion turns it on you.
      if (attentionOf(t, a).state === 'hostile') return { ...a, mode: 'stalk', timer: 0 }
      return fleeing(t, a, 'feeding')
    case 'feeding': {
      if (a.pack !== null && alerted.includes(a.pack)) return { ...a, mode: 'alert', timer: FODDER.alertSeconds, facing: yawTo(a.at, t.player.at) }
      // R55, R59: warned, it leaves its food to shadow you, hissing.
      if (attentionOf(t, a).state === 'warning' && !t.packSafe) return { ...shadow(t, a, speedOf(a.kind)), mode: 'stalk', timer: 0 }
      // R59: a hunter whose sight clock runs has looked up from its food and faces you.
      if (attentionOf(t, a).noticed > EPSILON) return { ...a, facing: yawTo(a.at, t.player.at) }
      const pack = t.level.packs.find((p) => p.id === a.pack)
      if (!pack) return a
      if (a.sent !== undefined) {
        const home = sentHome(t.level, pack)
        if (farOver(t, a.at, home)) return walkOver(t, a, home)
        const { sent: _back, ...rest } = a
        return rest
      }
      const spot = feedingNow(t.level, pack, a, t.input.tick)
      return walkTo(t, a, spot, speedOf(a.kind))
    }
    case 'alert':
      // R54: hostility run out, it goes back to feeding.
      if (attentionOf(t, a).state === 'ignoring') return { ...a, mode: 'feeding', timer: 0 }
      // R375: of two that know that gun one barks at him, and the other is on its way already (ducks.ts).
      return a.timer - dt <= EPSILON || (t.input.wary === true && mind?.senser !== undefined && mind.senser !== a.id) ? { ...a, mode: 'stalk', timer: 0 } : { ...a, timer: a.timer - dt }
    case 'stalk': {
      if (attentionOf(t, a).state === 'ignoring') return { ...a, mode: 'feeding', timer: 0 }
      if (attentionOf(t, a).state === 'warning') return t.packSafe ? a : { ...shadow(t, a, speedOf(a.kind)), timer: 0 }
      const hunting = mind === undefined && t.level.packs.find((p) => p.id === a.pack)?.behaviour === 'hunting'
      const near = distance(a.at, t.player.at) / t.level.cellWorldMetres <= FODDER.huntCells + EPSILON
      // Section 5: a hunting pack comes for you from 6 cells without sight.
      // R232: a prowling one has you only by its own eyes.
      const seen = !t.packSafe && (mind !== undefined ? t.prowl!.eyes.has(a.id) : sees(t, a) || (hunting && near))
      const unseen = seen ? 0 : a.timer + dt
      if (unseen >= FODDER.forgetSeconds - EPSILON) return { ...a, mode: 'feeding', timer: 0 }
      // R125, R154: what leaps has stood in your frame first; of a pack only its striker comes in, and the rest close round
      // you. The first of a pack stands there `FODDER.showSeconds`; once one has leapt, the next crouches as it comes into view.
      const viewed = inView(t, a), lapsed = a.framed === undefined ? Infinity : ((t.input.tick as number) - (a.framed.at as number)) * dt
      const shown = viewed ? (a.shown ?? 0) + dt : lapsed <= FODDER.lapseSeconds ? (a.shown ?? 0) : 0
      const flank = a.pack !== null && t.shownPacks.has(a.pack)
      // Once one has leapt the pack comes in company: every one of it is a striker, each coming into your frame. R182 (1),
      // rule 6: one bites at a time, the one longest in your view first (`strikersOf`); the rest wait where you can see them.
      const rushes = a.rushes !== undefined && (t.input.tick as number) - (a.rushes as number) < PROWLERS.learns.ducks.rushSeconds * TICK_HZ
      const striker = a.pack === null || (flank && !t.growls) || t.strikers.get(a.pack) === a.id || rushes
      // R182 (1), rule 1: it goes by what it last saw or heard of you, not by where you are.
      const sensed = !t.growls ? a : seen ? { ...a, sensedAt: t.player.at } : a
      // A leap needs open ground to you: through a window, over a rail or into a culvert it does not go; it finds the way round first.
      const paces = mind !== undefined && t.level.heights !== undefined
      if (paces && !striker && t.input.wary === true && !t.packSafe) {
        const now = waitsBehind(t, a, seen && viewed)
        if (now !== null) return now
      }
      const open = openTo(t, a) || (paces && distance(a.at, t.player.at) <= PROWLERS.hunt.overMetres && nearInHeight(t, a, HEIGHTS.bite) && !walledOff(t, a, a.at))
      const inReach = distance(a.at, t.player.at) <= FODDER.stalkMetres + EPSILON && open
      const barked = mind === undefined || (t.input.tick as number) - (mind.since as number) >= (springs(t, a) ? PROWLERS.learns.springs.barkSeconds : t.input.busy === true ? PROWLERS.hunt.busy.barkSeconds : PROWLERS.hunt.barkSeconds) * TICK_HZ
      const free = !t.growls || (barked && !t.resting && !committedElse(t, a.id))
      if (striker && seen && inReach && free && (flank ? shown > EPSILON : shown >= FODDER.showSeconds - EPSILON)) return crouched(t, { ...sensed, shown })
      // R182 (1): come up on you out of your view, it does not walk round into it: it turns to you and growls from where it is.
      if (t.growls && striker && seen && inReach && free && !viewed) return crouched(t, { ...sensed, shown })
      if (t.packSafe) return { ...sensed, shown, timer: unseen }
      if (t.growls && !seen && sensed.sensedAt !== undefined) {
        // Out of its senses it goes to where it last had you and stands there, looking, until it forgets (forgetSeconds).
        const last = sensed.sensedAt
        // There, or as near as it gets, one of a prowling pair casts to either side and does not stand.
        const casts = paces && (distance(a.at, last) <= PROWLERS.hunt.sidleMetres || (distance(a.at, last) <= FODDER.circleMetres && !comesTo(t.level, HUNTER(a.kind), spotOf(t.level, a), { ...last, y: groundAt(t.level, last) })))
        const there = casts ? sidling(t, sensed, a.at, PROWLERS.hunt.sidlePace) : distance(a.at, last) <= ARRIVED ? sensed : walkTo(t, sensed, last, speedOf(a.kind))
        return { ...there, ...(paces ? { facing: yawTo(there.at, t.player.at) } : {}), shown, timer: unseen }
      }
      // R154: a hunter does not run at your rifle across open ground: farther than `circleMetres` it comes by the edge
      // of your frame; its pack's others close there; the striker, that near, cuts into your frame and comes. R182 (1):
      // a striker out of your view comes straight at you instead, to its leap; the others wait inside your frame's edge.
      const far = distance(a.at, t.player.at) > FODDER.circleMetres + ARRIVED
      const straight = (t.growls && striker && !far && !viewed) || !open
      const { spot, inSight } = straight ? { spot: paces && open ? beforeYou(t, a) : t.player.at, inSight: false } : striker && !far ? showSpot(t, a) : { spot: edgeSpot(t, a, striker ? FODDER.circleMetres : FODDER.closeMetres + (a.grazed === undefined ? 0 : GRAZE.keeps),!striker && (t.growls || peeking(t, a))), inSight: false }
      // In your frame it keeps its walk on top of yours, so a player walking away is still overtaken at a walk.
      const there = distance(a.at, spot) <= ARRIVED
      // There, or with no way to you, it goes from side to side.
      const noWay = paces && !open && distance(a.at, t.player.at) <= FODDER.stalkMetres && !comesTo(t.level, HUNTER(a.kind), spotOf(t.level, a), spotOf(t.level, t.player))
      const wire = noWay && a.kind in LONG ? wirePlace(t.level, a, t.player, t.input.actors.filter((x) => x.pack === a.pack), t.input.tick) : null
      const beside = paces && (there || noWay)
      const faces = wire === null ? null : { ...(atItsPlace(a, wire) ? sensed : walkTo(t, sensed, wire.at, Math.min(PROWLERS.hunt.wire.pace, distance(a.at, wire.at) * TICK_HZ))), wire }
      const goes = faces ?? (beside ? sidling(t, sensed, there ? spot : a.at, PROWLERS.hunt.sidlePace) : there ? sensed : walkTo(t, sensed, clearOf(t, spot), inSight ? Math.min(FODDER.showSpeed + t.playerSpeed, speedOf(a.kind)) : speedOf(a.kind)))
      // Held by what stands between it and its place (a yard's tank), it goes from side to side where it is and does not stand like a post.
      const held = paces && !beside && !there && distance(goes.at, a.at) < PROWLERS.hunt.sidlePace * TICK_SECONDS * 0.3
      const beats = held ? sidling(t, sensed, a.at, PROWLERS.hunt.sidlePace) : goes
      // Where there is nothing to either side (the stair of his coaster, a gallery) the one whose turn it is comes on by the way there is: a pair that was sure of him stood on that stair ten metres below him for good.
      const moved = paces && striker && seen && !inReach && wire === null && distance(beats.at, a.at) < PROWLERS.hunt.sidlePace * TICK_SECONDS * 0.3 ? walkTo(t, sensed, t.player.at, speedOf(a.kind)) : beats
      const waits = t.growls && !striker && !far ? { how: there ? ('edge' as const) : ('circle' as const), side: sideOf(t, spot) } : undefined
      return withWaits({ ...moved, facing: yawTo(moved.at, t.player.at), shown, timer: unseen }, waits)
    }
    case 'crouch': {
      // R190 (1): you went in a station or below (or the door's grace): it holds its crouch, its growl's clock standing
      // still (`held`); the growl gone (you in longer than `growlHoldsSeconds`), it has lost you.
      if (t.growls && t.packSafe) return a.toldAt === undefined ? { ...a, mode: 'stalk', timer: 0 } : { ...a, facing: yawTo(a.at, t.player.at) }
      if (a.timer - dt > EPSILON) {
        // R154: you walk on while it crouches: it creeps to keep its place in your frame rather than let you pass it.
        // R182 (1): nothing moves into your view; it crouches where it growled.
        const inside = ((NIGHT_PRINT.fovDegrees / 2 - FODDER.frameMarginDegrees) * Math.PI) / 180
        const slipping = !t.growls && Math.abs(turnFrom(t.player.yaw, yawTo(t.player.at, a.at))) > inside && distance(a.at, t.player.at) > REACH.fodderMetres
        const crept = slipping && !t.packSafe ? walkTo(t, a, showSpot(t, a).spot, Math.min(FODDER.showSpeed + t.playerSpeed, speedOf(a.kind))) : coiled(t, a, mind !== undefined)
        return { ...crept, timer: a.timer - dt, facing: yawTo(crept.at, t.player.at) }
      }
      // R232, R233: what it cannot see it does not leap at.
      if (mind !== undefined && !t.prowl!.eyes.has(a.id)) return { ...a, mode: 'stalk', timer: 0 }
      if (t.growls) {
        // R182 (1), rule 7: in a rest after a bite (or while you cannot break off what you do) it holds its crouch; its growl
        // gone stale (or spent by a bite), it growls again and waits its seconds.
        if (t.resting) return { ...coiled(t, a, mind !== undefined), timer: 0, facing: yawTo(a.at, t.player.at) }
        if (!fresh(t, a)) {
          const again = told(t, a.id, a)
          return { ...again, timer: tellLeft(t, again), facing: yawTo(a.at, t.player.at) }
        }
        t.events.push({ kind: 'leap', actor: a.id })
        return { ...a, mode: 'leap', timer: FODDER.leapMetres / FODDER.leapSpeed, facing: yawTo(a.at, t.player.at) }
      }
      // R154: you looked away while it crouched: it does not wait behind you or leap unseen; it tells where it is (R139),
      // gets up and comes round into your frame again.
      if (!warned(t, a)) return { ...told(t, a.id, a), mode: 'stalk', timer: 0, shown: 0 }
      t.events.push({ kind: 'leap', actor: a.id })
      return { ...a, mode: 'leap', timer: FODDER.leapMetres / FODDER.leapSpeed, facing: yawTo(a.at, t.player.at) }
    }
    case 'leap': {
      const step = FODDER.leapSpeed * dt
      const at = leapt(t, a, { x: -exact.sin(a.facing) * step, z: -exact.cos(a.facing) * step })
      // Held by what stands between, it bites over it, as far as its neck goes.
      const neck = mind !== undefined && t.level.heights !== undefined && distance(at, a.at) < step * 0.3 ? PROWLERS.hunt.neckMetres : 0
      if (!t.packSafe && nearInHeight(t, a, HEIGHTS.bite) && distance(at, t.player.at) <= REACH.fodderMetres + neck + EPSILON && !walledOff(t, a, at)) {
        // R77, R123: one pounce never costs more than one life: a leap after the first this tick, or
        // in the moments after a member stepped in, is spent, and the leaper lands beside you.
        const hit = land(t, a, false, true)
        // R154: you turned from it in the air: it lands beside you and comes round into your frame again.
        if (hit.held) return { ...hit.held, at, mode: 'stalk', timer: 0, shown: 0 }
        if (!hit.landed) return { ...a, at, mode: 'stalk', timer: 0, struck: true }
        // R123: whoever takes the hit, the leaper lives on: a member takes it on him (resolveHits makes
        // it busy with him), or you reload.
        return { ...a, at, mode: 'feeding', timer: 0, struck: true }
      }
      return a.timer - dt <= EPSILON ? { ...a, at, mode: 'stalk', timer: 0, struck: true } : { ...a, at, timer: a.timer - dt }
    }
    default:
      return a
  }
}

/** R375 (ducks.ts): the other of two that hunt one whose gun they have seen at work. It comes in as he fires; else it goes behind something, and is there a while. Null: it does as ever. */
function waitsBehind(t: Tick, a: Actor, inSight: boolean): Actor | null {
  const D = PROWLERS.learns.ducks, tick = t.input.tick as number, { waits: _w, ...rest } = a
  if (t.input.shotFrom !== null && distance(a.at, t.player.at) <= D.rushMetres) { const { ducks: _d, ...out } = rest; return { ...out, rushes: t.input.tick, timer: 0, facing: yawTo(a.at, t.player.at) } }
  const since = a.ducks === undefined ? Infinity : (tick - (a.ducks.since as number)) / TICK_HZ
  if (since > D.stays) {
    if (since < D.again || !inSight || (tick + (a.id as number) * 3) % D.everyTicks !== 0) return null
    const at = duckPlace(t.level, a, t.player)
    return at === null ? null : { ...rest, ducks: { at, since: t.input.tick }, shown: 0, timer: 0 }
  }
  const moved = distance(a.at, a.ducks!.at) <= 0.4 ? { ...rest, facing: yawTo(a.at, t.player.at) } : walkTo(t, rest, a.ducks!.at, D.pace)
  return { ...moved, shown: 0, timer: 0 }
}

/** On its own side of you, a spring off (PROWLERS.hunt.keepsMetres): a raptor come up behind stood in the player's own place, growling, for two seconds. */
function beforeYou(t: Tick, a: Actor): Vec2 {
  const gap = distance(a.at, t.player.at)
  const { keepsMetres } = PROWLERS.hunt
  return gap <= EPSILON ? add(t.player.at, scale(forward(t.player.yaw), -keepsMetres)) : add(t.player.at, scale(sub(a.at, t.player.at), keepsMetres / gap))
}

/** One tick of its stepping from side to side round you about `about` (PROWLERS.hunt), each of a pair at its own time; held by something, it goes the other way. */
function sidling(t: Tick, a: Actor, about: Vec2, pace: number): Actor {
  const { sidleMetres, sidleSeconds, keepsMetres } = PROWLERS.hunt
  const from = sub(about, t.player.at)
  const gap = exact.hypot2(from.x, from.z)
  // Never on top of you: it gives itself room for its spring.
  const r = Math.max(gap, keepsMetres)
  const out = gap <= EPSILON ? scale(forward(t.player.yaw), -r) : scale(from, r / gap)
  const turn = Math.floor((t.input.tick as number) / (sidleSeconds * TICK_HZ) + (a.id as number) * 0.5)
  const to = (side: number): Vec2 => {
    const [c, s] = [exact.cos((side * sidleMetres) / r), exact.sin((side * sidleMetres) / r)]
    return clearOf(t, { x: t.player.at.x + out.x * c - out.z * s, z: t.player.at.z + out.x * s + out.z * c })
  }
  const side = turn % 2 === 0 ? 1 : -1
  const moved = walkTo(t, a, to(side), pace)
  return distance(moved.at, a.at) >= pace * TICK_SECONDS * 0.3 ? moved : walkTo(t, a, to(-side), pace)
}

/** One of a prowling pair that hunts you near by and has no room to step in: its head goes from side to side. */
function restless(t: Tick, was: Actor, a: Actor): Actor {
  if (a.mode !== 'stalk' || t.level.heights === undefined || t.packSafe || a.pack === null || t.prowl?.byPack.get(a.pack)?.knows !== 'coming') return a
  // Pressed against something it creeps by millimetres, and that is standing.
  if (distance(was.at, a.at) > 0.02 || distance(a.at, t.player.at) > FODDER.circleMetres) return a
  const swing = 0.5 * exact.sin((2 * Math.PI * ((t.input.tick as number) / TICK_HZ + (a.id as number) * 0.4)) / PROWLERS.hunt.sidleSeconds / 2)
  // About what it faces: you, or the man who is dying for you.
  return { ...a, facing: (t.input.scene === undefined ? yawTo(a.at, t.player.at) : a.facing) + swing }
}

/** Coiled, one of a prowling pair creeps from side to side and does not stand like a stone. */
const coiled = (t: Tick, a: Actor, prowling: boolean): Actor => (prowling && t.level.heights !== undefined && !t.packSafe ? sidling(t, a, a.at, PROWLERS.hunt.coilPace) : a)

/** The one left of a pair just shot apart: a beat of staring, and then it is no target, whatever it is about (PROWLERS.hunt.wild). */
function wild(t: Tick, was: Actor, a: Actor): Actor {
  const W = PROWLERS.hunt.wild
  if (a.mateFell === undefined || t.level.heights === undefined || t.packSafe || (a.pack !== null && t.prowl?.byPack.get(a.pack)?.knows === 'shy') || (a.mode !== 'prowl' && a.mode !== 'alert' && a.mode !== 'stalk' && a.mode !== 'crouch')) return a
  const since = ((t.input.tick as number) - (a.mateFell as number)) / TICK_HZ
  if ((since < W.staresSeconds && t.input.wary !== true) || since > W.wildSeconds || distance(was.at, a.at) >= W.wildPace * TICK_SECONDS * 0.4 || distance(a.at, t.player.at) > FODDER.circleMetres * 2) return a
  return { ...sidling(t, { ...a, at: was.at }, was.at, W.wildPace), facing: yawTo(was.at, t.player.at) }
}

/**
 * It crouches to leap, facing you: R139, R154, unseen lately it tells as it crouches; R182 (1), it growls as it crouches,
 * in your view or out of it, and crouches at least until its leap lands the growl's seconds after (`tellLeft`).
 */
function crouched(t: Tick, a: Actor): Actor {
  if (t.growls) t.began.id = a.id
  const telling = tellIfUnseen(t, a.id, a)
  const flight = Math.max(0, distance(a.at, t.player.at) - REACH.fodderMetres) / FODDER.leapSpeed
  const timer = telling.toldAt === undefined ? crouchFor(t, a) : Math.max(crouchFor(t, a), tellLeft(t, telling) - flight)
  return { ...telling, mode: 'crouch', timer, facing: yawTo(a.at, t.player.at) }
}

/**
 * R182 (1), rule 6: another animal is in its strike now (crouched, in the air, winding up, or charging after its growl),
 * or the big one charges. Round twenty-four: asked of every hunter, packs, large animals and the big one alike.
 */
function committedElse(t: Tick, id: ActorId | 'headline'): boolean {
  if (t.began.id !== null && t.began.id !== id) return true
  if (id !== 'headline' && t.input.headline.phase === 'striking') return true
  return t.input.actors.some((x) => x.id !== id && x.mode !== 'dead' && x.busy === undefined && (x.mode === 'crouch' || x.mode === 'leap' || ((x.mode === 'swing' || x.mode === 'alert' || x.mode === 'charge') && x.toldAt !== undefined)))
}

/**
 * 05 rule 2: how long it crouches at its leap's distance, so that from now to its leap's landing is the
 * window, `FODDER.pounce`'s light or dark one by where you stand now.
 */
function crouchFor(t: Tick, a: Actor): number {
  // 05 rule 3: the first window after a man stepped in is longer.
  const span = (t.input.lit ? FODDER.pounce.litSeconds : FODDER.pounce.darkSeconds) + (t.input.longerWindow === true ? FODDER.pounce.afterManSeconds : 0)
  const flight = Math.max(0, distance(a.at, t.player.at) - REACH.fodderMetres) / FODDER.leapSpeed
  return Math.max(0, span - flight)
}

/** The signed angle from yaw `from` to yaw `to`, in (-pi, pi]. */
function turnFrom(from: number, to: number): number {
  return exact.atan2(exact.sin(to - from), exact.cos(to - from))
}

/** R125, R154: it stands in your view: within `FODDER.stalkMetres` and in your frame (R139's, `inFrame`). */
function inView(t: Tick, a: Actor): boolean {
  const at = a.at
  const gap = distance(at, t.player.at)
  if (t.packSafe || gap > FODDER.stalkMetres + EPSILON) return false
  return inFrame(t, at, a)
}

/**
 * R154 (an animal earns the frame before it strikes): each hunting pack's striker, the one that shows itself. One
 * already crouched or in the air stays it; otherwise one that has you before its eyes with open ground to you (`able`: until 2026-12-28 the turn could be one's that did not see you, and the other stood 3.5 m from you beside a
 * thicket for as long as you did); then the one longest in your view, then the one nearest your line of look, then the lowest id. Read from the tick's input, so every animal of a pack agrees.
 */
function strikersOf(input: AnimalTickInput, able: (a: Actor) => number): Map<PackId, ActorId> {
  const p = input.player
  // R372: the one that lay for him has the first bite.
  const leads = new Set((input.prowl ?? []).flatMap((m) => (m.knows === 'coming' && m.leads !== undefined ? [m.leads as number] : [])))
  const off = (a: Actor): number => Math.abs(turnFrom(p.yaw, yawTo(p.at, a.at)))
  const better = (x: Actor, y: Actor): boolean => {
    const committed = (a: Actor): number => (a.mode === 'crouch' || a.mode === 'leap' ? 1 : 0)
    if (committed(x) !== committed(y)) return committed(x) > committed(y)
    // R423: one that has had a round of his in it leaves it to the other.
    if ((x.grazed === undefined) !== (y.grazed === undefined)) return x.grazed === undefined
    if (leads.has(x.id) !== leads.has(y.id)) return leads.has(x.id)
    if (able(x) !== able(y)) return able(x) > able(y)
    if ((x.shown ?? 0) !== (y.shown ?? 0)) return (x.shown ?? 0) > (y.shown ?? 0)
    if (Math.abs(off(x) - off(y)) > EPSILON) return off(x) < off(y)
    return x.id < y.id
  }
  const out = new Map<PackId, Actor>()
  for (const a of input.actors) {
    if (a.pack === null || a.busy !== undefined || (a.mode !== 'stalk' && a.mode !== 'crouch' && a.mode !== 'leap')) continue
    const was = out.get(a.pack)
    if (was === undefined || better(a, was)) out.set(a.pack, a)
  }
  return new Map([...out].map(([pack, a]) => [pack, a.id]))
}

/**
 * R154: where a hunter not yet cutting in makes for: `metres` from you on its own bearing, or, while it stands in front
 * of you, on the nearer edge of your frame (`FODDER.edgeDegrees` off your look). A pack's others close to `closeMetres`
 * so while its striker shows itself; a striker comes to `circleMetres` so before it cuts in.
 */
function edgeSpot(t: Tick, a: Actor, metres: number, peek = false): Vec2 {
  const p = t.player
  const now = turnFrom(p.yaw, yawTo(p.at, a.at))
  // Round eighteen (round seventeen's own line: a pack's others hanging at the edge "can read as cowardly rather than
  // clever"): a waiting one shows itself inside your frame's edge for a moment, then drops back (`FODDER.peek`).
  const edge = ((peek ? NIGHT_PRINT.fovDegrees / 2 - FODDER.peek.insideDegrees : FODDER.edgeDegrees) * Math.PI) / 180
  if (peek) {
    // Along the ring at `metres`, aimed a metre round it (four times ARRIVED, so it walks): aimed at a spot further
    // round, it cuts across the ring inside closeMetres (a pack behind you came to 6.7 m in seenJumping.test).
    const want = p.yaw + (now < 0 ? -1 : 1) * edge
    const at = yawTo(p.at, a.at)
    const off = turnFrom(at, want)
    const step = (4 * ARRIVED) / metres
    const yaw = Math.abs(off) <= step ? want : at + Math.sign(off) * step
    return { x: p.at.x - exact.sin(yaw) * metres, z: p.at.z - exact.cos(yaw) * metres }
  }
  const yaw = p.yaw + (Math.abs(now) >= edge ? now : (now < 0 ? -1 : 1) * edge)
  return { x: p.at.x - exact.sin(yaw) * metres, z: p.at.z - exact.cos(yaw) * metres }
}

/**
 * Round twenty-four (Addendum 25, FLARE): a pack hunter minding you (or searching) that sees a flare burning. Under
 * 'draw' it goes to the flare and searches round it for the burn and `searchAfterSeconds` more, its growl given up
 * (09 section 8: "an animal that sees one burning searches there"); under 'hold' it stands where it is, facing you, and
 * starts no strike. Not once its leap is in the air. Null: no flare does anything to it this tick.
 */
function flaring(t: Tick, a: Actor): Actor | null {
  const f = t.input.flare
  if (!FLARE.on || a.mode === 'dead' || a.mode === 'leap' || a.mode === 'flee' || !(minding(t, a) || a.mode === 'search') || !seesFlare(t.level, f, a.at)) return null
  const { toldAt: _t, toldSeen: _s, heldSince: _h, sensedAt: _a, ...calm } = a
  if (FLARE.effect === 'hold') return { ...calm, mode: 'stalk', timer: 0, facing: yawTo(a.at, t.player.at) }
  const left = ((f.until as number) - (t.input.tick as number)) / TICK_HZ + FLARE.searchAfterSeconds
  return { ...searchRound(t, calm, f.at), mode: 'search', searchAt: f.at, timer: left }
}

/** Round twenty-four: a large animal or the big one that sees a flare burning starts no strike (both FLARE.effect). */
const flareHolds = (t: Tick, at: Vec2): boolean => FLARE.on && seesFlare(t.level, t.input.flare, at)

/** Which side of your look `at` is on. */
function sideOf(t: Tick, at: Vec2): 'left' | 'right' {
  const ahead = forward(t.player.yaw)
  const off = sub(at, t.player.at)
  // Right of `ahead` is (-ahead.z, ahead.x): the view's +x when you face -z.
  return off.x * -ahead.z + off.z * ahead.x >= 0 ? 'right' : 'left'
}

function withWaits(a: Actor, waits: Actor['waits']): Actor {
  if (waits !== undefined) return { ...a, waits }
  if (a.waits === undefined) return a
  const { waits: _w, ...rest } = a
  return rest
}

/** Round eighteen: a pack's waiting other is showing itself now: `FODDER.peek.forSeconds` of every `everySeconds`, each at its own time. */
function peeking(t: Tick, a: Actor): boolean {
  const every = Math.round(FODDER.peek.everySeconds * TICK_HZ)
  const phase = ((t.input.tick as number) + (a.id as number) * Math.round(FODDER.peek.staggerSeconds * TICK_HZ)) % every
  return phase < Math.round(FODDER.peek.forSeconds * TICK_HZ)
}

/**
 * R125, R154: where a striker goes before it crouches: `FODDER.showMetres` in front of you, `FODDER.showDegrees` left
 * of your line of look; from outside your view it comes round, `FODDER.circleDegrees` of arc at a time, overtaking you
 * if you walk away from it. `inSight`: it is near enough the spot's bearing to walk the rest.
 */
function showSpot(t: Tick, a: Actor): { spot: Vec2; inSight: boolean } {
  const p = t.player
  // In company (after the first leap) each takes its own place, fanned by its place in the pack, all inside the frame.
  const pack = a.pack !== null && t.shownPacks.has(a.pack) ? t.level.packs.find((x) => x.id === a.pack) : undefined
  const fan = pack === undefined ? 0 : (indexInPack(t.level, a) - (pack.count - 1) / 2) * COMPANION.fanDegrees
  const inside = NIGHT_PRINT.fovDegrees / 2 - FODDER.frameMarginDegrees
  const want = p.yaw + (Math.max(-inside, Math.min(inside, FODDER.showDegrees + fan)) * Math.PI) / 180
  const now = yawTo(p.at, a.at)
  const off = turnFrom(now, want)
  const step = (FODDER.circleDegrees * Math.PI) / 180
  const inSight = Math.abs(off) <= step + EPSILON
  const yaw = inSight ? want : now + Math.sign(off) * step
  const r = inSight ? FODDER.showMetres : Math.max(FODDER.showMetres, Math.min(distance(a.at, p.at), FODDER.circleMetres))
  return { spot: { x: p.at.x - exact.sin(yaw) * r, z: p.at.z - exact.cos(yaw) * r }, inSight }
}

// ---------------------------------------------------------------- large animals (r70, r71, r82, section 5)

/** Its pace: its species', and a share of it once a man's shot has stunned it (05 rule 3, Addendum 15). */
const paceOf = (a: Actor): number => speedOf(a.kind) * (a.damaged === true ? SAVE.damagedPace : 1)

function stepLarge(t: Tick, a: Actor): Actor {
  // 05 rule 3 (the owner, 2026-12-19: a large animal outlives the save, stunned and hurt): down where it met the
  // man until it has risen, then it walks home and rests, as after a hit.
  if (a.mode === 'stunned') return a.timer - TICK_SECONDS > EPSILON ? { ...a, timer: a.timer - TICK_SECONDS } : { ...a, mode: 'rest', timer: t.input.rooms !== undefined && keptPenOf(t.level, a) !== null ? KEEPER_EARS.stunnedKeepsAwaySeconds : LARGE.restWalkCells }
  const spec = SPECIES[a.kind as keyof typeof SPECIES]
  const role = spec.breach.role
  const home = a.pen === null ? a.at : penCentre(t.level, a.pen)
  // R389: one that no zone keeps says what it does only while it is at its fence for him (`toHim`).
  if (a.penned !== undefined && t.input.homes?.some((h) => h.pen === a.pen) !== true && keptPenOf(t.level, a) === null) { const { penned: _p, ...free } = a; a = free }
  if (role.kind === 'flock') return stepFlock(t, a)
  if (t.input.rooms !== undefined && keptPenOf(t.level, a) !== null) return stepKept(t, a)
  if (heldAt(t.level, a)) return stepHeld(t, a, a.pen === null ? a.at : heldHome(t.level, a.pen))

  if (a.mode !== 'wander' && a.planted !== undefined) return stepLarge(t, withoutPlanted(a))
  const inTerritory = t.playerCell !== null && territoryOf(t.level, a).has(t.playerCell)
  const cells = distance(a.at, t.player.at) / t.level.cellWorldMetres
  const dt = TICK_SECONDS
  switch (a.mode) {
    case 'wander': {
      const att = attentionOf(t, a)
      // R81: you on its ground, it faces you, warning, until you go or it turns; R59: a large hunter whose
      // sight clock runs stops and faces you. R126 (e): first it steps toward you and plants.
      if (!t.safe && ((att.state === 'warning' && att.by === 'ground') || (role.kind === 'large' && att.state === 'ignoring' && att.noticed > EPSILON))) return plantToward(t, a)
      if (a.planted !== undefined) return stepLarge(t, withoutPlanted(a))
      const his = att.state === 'ignoring' ? t.input.homes?.find((h) => h.pen === a.pen) : undefined
      if (his !== undefined) return { ...toHim(t, a, his), mode: 'wander' }
      // R50: the gentle giant ignores you, loud or quiet; it stamps only on what blunders under it,
      // and (R81) only once its warning is done. The coordinator's ruling of 2026-12-17 13:15Z: warned
      // by the companion, it shadows you as the rest do; its stamp takes `LARGE.stampSeconds`.
      if (role.kind === 'gentle') {
        if (att.state !== 'hostile' || t.safe || !inTerritory || distance(a.at, t.player.at) > TRUCE.blunderMetres + EPSILON) {
          return att.state === 'warning' && !t.safe ? shadow(t, a, LARGE.wanderSpeed) : wander(t, a, territoryOf(t.level, a))
        }
        t.events.push({ kind: 'windup', actor: a.id, at: a.at, attack: 'stamp' })
        return windup(t, a, 'swing', LARGE.stampSeconds)
      }
      // R55: warned, it shadows you through its ground.
      if (att.state === 'warning' && !t.safe && inTerritory) return shadow(t, a, LARGE.wanderSpeed)
      if (t.safe || !inTerritory || cells > LARGE.sightCells + EPSILON || !sees(t, a)) return wander(t, a, territoryOf(t.level, a))
      // R54, R81: it attacks only once hostile, which comes only after its warning.
      if (att.state !== 'hostile') return wander(t, a, territoryOf(t.level, a))
      if (role.kind !== 'large') return a
      // R182 (1), rule 7: nothing starts in during a rest after a bite; it stands facing you. Rule 6 (round twenty-four,
      // for every hunter): nor while another is in its strike; it starts when that one is done.
      if ((t.growls && (t.resting || committedElse(t, a.id))) || flareHolds(t, a.at)) return { ...a, facing: yawTo(a.at, t.player.at) }
      if (t.growls) t.began.id = a.id
      if (role.attack === 'tailSwing') {
        if (cells > LARGE.tailSwingCells + EPSILON) return a
        t.events.push({ kind: 'windup', actor: a.id, at: a.at, attack: 'swing' })
        return windup(t, a, 'swing', LARGE.swingSeconds)
      }
      if (role.attack === 'charge') {
        t.events.push({ kind: 'windup', actor: a.id, at: a.at, attack: 'charge' })
        return windup(t, a, 'alert', LARGE.chargeWindupSeconds)
      }
      t.events.push({ kind: 'charge', actor: a.id, at: a.at })
      return { ...tellIfUnseen(t, a.id, a), mode: 'charge', timer: 0 }
    }
    case 'alert': {
      // The triceratops lowers its head, then runs one straight line past where you stood.
      if (a.timer - dt > EPSILON) return { ...a, timer: a.timer - dt }
      t.events.push({ kind: 'charge', actor: a.id, at: a.at })
      const run = distance(a.at, t.player.at) + LARGE.chargeOvershootMetres
      return { ...a, mode: 'charge', timer: run / paceOf(a), facing: yawTo(a.at, t.player.at) }
    }
    case 'charge': {
      if (role.kind === 'large' && role.attack === 'hunt') {
        if (t.safe || !inTerritory) return { ...a, mode: 'home', timer: 0 }
        const moved = walkTo(t, a, t.player.at, paceOf(a))
        return reaches(t, moved) ? attacked(t, moved) : moved
      }
      const step = paceOf(a) * dt
      const at = moveCircle(levelColliders(t.level), a.at, { x: -exact.sin(a.facing) * step, z: -exact.cos(a.facing) * step }, t.level.geometry.agentRadius).position
      const moved = { ...a, at, timer: a.timer - dt }
      if (reaches(t, moved)) return attacked(t, moved, true)
      return moved.timer <= EPSILON ? { ...moved, mode: 'rest', timer: LARGE.restWalkCells } : moved
    }
    case 'swing': {
      if (a.timer - dt > EPSILON) return { ...a, timer: a.timer - dt }
      const reach = role.kind === 'gentle' ? TRUCE.blunderMetres / t.level.cellWorldMetres : LARGE.tailSwingCells
      if (!t.safe && cells <= reach + EPSILON && jawsReach(t.level, a, t.player)) return attacked(t, a, true)
      t.events.push({ kind: 'backedOff', actor: a.id, at: a.at })
      return { ...a, mode: 'rest', timer: LARGE.restWalkCells }
    }
    // It has let a jeep by and goes on away from the road (journey/inTheRoad.ts). Till 2027-01-02 no large one knew how, and it ran on the spot for the rest of the night.
    case 'flee':
      return fleeing(t, a, 'wander')
    case 'rest': {
      const left = a.timer - t.input.walkedCells
      const moved = walkTo(t, a, home, LARGE.wanderSpeed)
      return left <= EPSILON ? { ...moved, mode: 'wander', timer: 0 } : { ...moved, timer: left }
    }
    case 'home': {
      const moved = walkTo(t, a, home, paceOf(a))
      return distance(moved.at, home) <= REACH.largeMetres ? { ...moved, mode: 'wander', timer: 0 } : moved
    }
    default:
      return a
  }
}

/**
 * Come to where it was going it stands there, and is drawn so: what wanders is drawn walking. 2026-12-31 (two play-tests: "what kept ringing on the iron grates all night, I never found out"; "very even, they never came nearer"): it trod on the spot on the bars, and they rang at every step for half a minute.
 */
const STANDS_THERE = (a: Actor): Actor => ({ ...a, penned: 'listens' })

/**
 * Section 5: a loose large animal wanders its territory at 1.5 m/s. Each leg heads for a cell of it
 * drawn from the level's seed by actor and leg, so the walk is the same on every run.
 */
function wander(t: Tick, a: Actor, area: ReadonlySet<SiteCell>): Actor {
  // Round twenty (07 section 12): a leader on its beat walks to the point of it this leg is for, and stands there.
  const beat = a.pen === null ? undefined : t.level.animals.find((x) => x.pen === a.pen)?.patrol
  if (beat !== undefined && beat.length > 0) {
    const goal = beat[Math.floor(t.input.tick / (LEADER_PATROL.legSeconds * TICK_HZ)) % beat.length]!
    return distance(a.at, goal) <= ARRIVED ? a : walkTo(t, a, goal, LARGE.wanderSpeed)
  }
  const cells = [...area].filter((c) => !CLOSED.includes(t.level.grid[c] ?? 'blocked'))
  const home = a.pen === null ? a.at : penCentre(t.level, a.pen)
  if (cells.length === 0) return walkTo(t, a, home, LARGE.wanderSpeed)
  const leg = Math.floor(t.input.tick / (LARGE.wanderLegSeconds * TICK_HZ))
  // Now and then to an iron grate in its pen: who is under that sees and hears something go over it.
  const iron = a.pen === null ? [] : gratesIn(t.level, a.pen), W = AT_GRATE.wanders, rolls = iron.length === 0 ? null : createRng(t.level.seed).fork(`grate:${a.id}:${Math.floor(t.input.tick / (W.seconds * TICK_HZ))}`)
  if (rolls !== null && rolls.next() < W.share) { const { at } = iron[rolls.int(iron.length)]!; return distance(a.at, at) <= ARRIVED ? STANDS_THERE(a) : walkTo(t, a, at, LARGE.wanderSpeed) }
  const pick = cells[createRng(t.level.seed).fork(`wander:${a.id}:${leg}`).int(cells.length)] as SiteCell
  return walkTo(t, a, a.pen === null ? cellCentreWorld(pick, t.level.cellWorldMetres) : onOwnSide(t.level, a.pen, cellCentreWorld(pick, t.level.cellWorldMetres)), LARGE.wanderSpeed)
}

/** R389: to its fence, where he stands whose animal it is, and there with its face to him. */
const toHim = (t: Tick, a: Actor, his: HomePlace): Actor => (distance(a.at, his.at) <= ARRIVED ? { ...a, facing: yawTo(a.at, his.toward), penned: his.eats === true ? 'eats' : 'listens' } : { ...walkTo(t, a, his.at, his.pace), penned: his.pace >= PEN_RUNS ? 'runs' : 'walks' })

/** r71: a loose gallimimus flock is harmless; it wanders its pen and runs from you when you come close. */
function stepFlock(t: Tick, a: Actor): Actor {
  // R72: a loud act scatters it as it does the compies.
  const noise = t.scatter.get(a.id)
  if (noise !== undefined) return scatterFrom(t, a, noise)
  if (a.mode === 'flee' && a.timer > EPSILON) return fleeing(t, a, 'wander')
  // The coordinator's ruling of 2026-12-17 13:15Z: warned by the companion, it shadows you before it runs.
  if (attentionOf(t, a).state === 'warning' && !t.safe) return { ...shadow(t, a, speedOf(a.kind)), mode: 'wander' }
  const gap = distance(a.at, t.player.at)
  // R389: he stands at its fence, and has for a while.
  const his = t.input.homes?.find((h) => h.pen === a.pen)
  if (his !== undefined) return { ...toHim(t, a, his), mode: 'wander' }
  if (t.safe || gap / t.level.cellWorldMetres > FLOCK.fleeCells || gap <= EPSILON) {
    // R326: along its fence with the train of his coaster, as by day.
    const beside = trainPlace(t.level, t.input.trains, a)
    if (beside !== null) return { ...(distance(a.at, beside.at) <= ARRIVED ? STANDS_THERE({ ...a, facing: yawTo(a.at, beside.toward!) }) : walkTo(t, a, beside.at, beside.pace)), mode: 'wander' }
    const pen = a.pen === null ? [] : penCells(t.level, a.pen)
    return { ...wander(t, a, new Set(pen)), mode: 'wander' }
  }
  const away = { x: a.at.x + ((a.at.x - t.player.at.x) / gap) * FLOCK.fleeCells * t.level.cellWorldMetres, z: a.at.z + ((a.at.z - t.player.at.z) / gap) * FLOCK.fleeCells * t.level.cellWorldMetres }
  if (t.level.heights !== undefined) {
    const open = openAway(t, a.at)
    // In a corner it stands with its eye on him. (Newcomer C of 2027-01-02 had one 2 m before him that ran on the spot with its head out through the fence, and did not know it for an animal.)
    return open === null ? { ...STANDS_THERE({ ...a, facing: sideOn(t, a) }), mode: 'wander' } : { ...walkTo(t, a, open, speedOf(a.kind)), mode: 'flee' }
  }
  return { ...walkTo(t, a, away, speedOf(a.kind)), mode: 'flee' }
}

/** Half of it as it is drawn, from nose to tail, metres. */
const FLOCK_HALF = assetSpec('animal.gallimimus').size[2] / 2
/** How one in a corner stands: with an eye on him, which it has at the side of its head, and neither its nose nor its tail through the fence. As it is, while that will do; else as near face on to him as there is room. */
function sideOn(t: Tick, a: Actor): number {
  const to = yawTo(a.at, t.player.at), fits = (yaw: number): boolean => allInside(t.level, a, yaw, FLOCK_HALF)
  if (Math.abs(wrapAngle(a.facing - to)) <= FLOCK.eye && fits(a.facing)) return a.facing
  return [0, 25, -25, 50, -50, 75, -75, 100, -100].map((d) => to + (d * Math.PI) / 180).find(fits) ?? to
}

/**
 * 2026-12-23 (scripted nights: a gallimimus in its pen's corner turned about every tick for as long as he stood by it): away from you over ground it can run
 * straight across and has room for the length of itself at the end of, as near to straight away as there is any; null in a corner, where it stands.
 */
function openAway(t: Tick, at: Vec2): Vec2 | null {
  const out = scale(sub(at, t.player.at), 1 / distance(at, t.player.at))
  const nav = levelNav(t.level), long = FLOCK_HALF
  for (const degrees of [0, 25, -25, 50, -50, 75, -75, 95, -95]) {
    const [c, s] = [exact.cos((degrees * Math.PI) / 180), exact.sin((degrees * Math.PI) / 180)]
    const way = { x: out.x * c - out.z * s, z: out.x * s + out.z * c }
    if (clearLine(nav, at, add(at, scale(way, FLOCK.runsMetres + long)))) return add(at, scale(way, FLOCK.runsMetres))
  }
  return null
}

/**
 * A held animal stays home and attacks anyone who enters its pen (r70). After a hit it rests at home
 * until you have walked 15 cells, as a loose one does, so one visit costs one hit.
 */
function stepHeld(t: Tick, a: Actor, home: Vec2): Actor {
  if (a.mode === 'rest') {
    const left = a.timer - t.input.walkedCells
    const moved = walkTo(t, a, home, LARGE.wanderSpeed)
    return left <= EPSILON ? { ...moved, mode: 'home', timer: 0 } : { ...moved, timer: left }
  }
  const inPen = !t.safe && t.playerCell !== null && a.pen !== null && penCells(t.level, a.pen).includes(t.playerCell) && !offTheGround(t.level, t.player)
  const his = inPen ? undefined : t.input.homes?.find((h) => h.pen === a.pen)
  if (his !== undefined) return { ...toHim(t, a, his), mode: 'home' }
  if (!inPen) return { ...walkTo(t, a, home, LARGE.wanderSpeed), mode: 'home' }
  // R81: in its pen, it warns first, facing you, and charges once hostile.
  if (attentionOf(t, a).state !== 'hostile') return { ...a, mode: 'home', facing: yawTo(a.at, t.player.at) }
  // R182 (1): it growls as it starts its charge (in a rest after a bite it holds, facing you).
  if (a.mode !== 'charge' && t.growls && t.resting) return { ...a, mode: 'home', facing: yawTo(a.at, t.player.at) }
  if (a.mode !== 'charge') t.events.push({ kind: 'charge', actor: a.id, at: a.at })
  const coming = a.mode !== 'charge' && t.growls ? told(t, a.id, a) : a
  const moved = { ...walkTo(t, coming, t.player.at, paceOf(a)), mode: 'charge' as const, timer: a.mode === 'charge' ? a.timer + TICK_SECONDS : 0 }
  if (!reaches(t, moved) && !cornered(t, moved)) return moved
  // R139: unwarned, it stands over you, telling, until its hit may land.
  const hit = land(t, moved, SPECIES[a.kind as keyof typeof SPECIES].breach.role.kind === 'large')
  if (hit.held) return hit.held
  return { ...moved, mode: 'rest', timer: LARGE.restWalkCells }
}

/** home/rooms (R235): one tick of an animal of a zone's pen, or of one waiting at a hatch, that minds nothing; null while it does, or for any other. */
function keptStep(t: Tick, a: Actor): Actor | null {
  if (a.mode !== 'feeding' && a.mode !== 'home') return null
  if ((a.standoff ?? 0) < 0 || t.scatter.has(a.id) || t.search.has(a.id)) return null
  const att = attentionOf(t, a)
  if (att.state !== 'ignoring' || att.noticed > EPSILON) return null
  const place = keptPlace(t.level, t.input.rooms, a, t.input.tick as number, t.input.trains, t.input.homes, t.input.chair)
  if (place === null) return null
  const { watches, ...rest } = a
  const kept: Actor = watches !== undefined && t.input.tick < watches.until ? a : rest
  const there = distance(a.at, place.at) <= ARRIVED
  if (there) return { ...kept, timer: 0, penned: place.does, ...(place.toward === undefined ? {} : { facing: yawTo(a.at, place.toward) }) }
  const moved = walkTo(t, { ...kept, timer: 0 }, place.at, place.pace)
  // Held up on its way (a pen's own things), it is not drawn walking on the spot.
  return { ...moved, penned: distance(moved.at, a.at) < 1e-3 ? 'listens' : place.pace >= PEN_RUNS ? 'runs' : 'walks' }
}
/** From this pace on, metres a second, a pen's large animal is seen to run. */
const PEN_RUNS = 6

/** It has put him aside often enough, and lets him go (LETS_BE). */
const lettingBe = (a: Actor): boolean => {
  const { role } = SPECIES[a.kind as keyof typeof SPECIES].breach
  return (a.shoves ?? 0) >= LETS_BE.shoves && !(role.kind === 'large' && role.attack === 'hunt')
}
/** Out of his way to the pen's gate and of the way to that from where he comes up in it (its round door, or in a stall the area's own way in), no farther than it need; and there it stands and looks at him. */
function standsAside(t: Tick, a: Actor, pen: PenNight): Actor {
  const { penned: _p, searchAt: _s, ...bare } = a, { half, wide } = trunkOf(a.kind)!, f = { x: -exact.sin(a.facing), z: -exact.cos(a.facing) }, gate = onFoot(pen).inside
  const { stall } = pen, from = (stall === undefined ? undefined : t.level.rooms?.flatMap((r) => r.ways).find((w) => w.own !== undefined && within(w.door.at, stall))?.door.at) ?? pen.gate.inside
  const body = [-half, 0, half].map((m) => ({ x: a.at.x + f.x * m, z: a.at.z + f.z * m }))
  const free = body.every((p) => [t.player.at, from].every((q) => distance(p, nearestOnSegment(p, q, gate)) >= wide + LETS_BE.clear))
  // Not the corner farthest from there: the gate may be in it.
  const off = (p: Vec2): number => distance(p, nearestOnSegment(p, from, gate)), side = (p: Vec2): boolean => (gate.x - from.x) * (p.z - from.z) - (gate.z - from.z) * (p.x - from.x) > 0
  // A stall's floor is solid to the grid, and it walks straight there: to a corner across the lid it got no step, pressed against the hatch, and stood on that for good (the stables of night 107, 2026-12-30). To one on its own side of his way, then.
  const all = pen.keeps!.ring, own = pen.stall === undefined ? all : all.filter((p) => side(p) === side(a.at)), far = (own.length > 0 ? own : all).reduce((x, p) => (off(p) > off(x) ? p : x)), moved = free || distance(a.at, far) <= ARRIVED ? bare : walkTo(t, bare, far, paceOf(a) / 2)
  const stands = distance(moved.at, a.at) < 1e-3
  return { ...moved, mode: 'home', timer: 0, ...(stands ? { facing: yawTo(a.at, t.player.at) } : {}), penned: stands ? 'listens' : 'walks' }
}

/**
 * home/rooms (R235): a large animal of a zone's pen. It walks its round, or lies asleep, until it senses you on its ground (`largeMinds`)
 * or a sound brings it to look; it warns, facing you, as R81 has every animal do, then growls and charges while you are
 * in its pen. After its blow, or down and up again from your round, it keeps to the far corner a while.
 */
function stepKept(t: Tick, a: Actor): Actor {
  const pen = keptPenOf(t.level, a)!.at
  const dt = TICK_SECONDS
  if (a.shoves !== undefined && !standsInPen(t.level, pen, t.player)) { const { shoves: _s, ...calm } = a; return stepKept(t, calm) }
  if (lettingBe(a)) return standsAside(t, a, pen)
  const { penned: _p, ...bare } = a
  if (a.mode === 'rest') {
    const left = a.timer - dt
    const far = farCorner(pen)
    const moved = distance(a.at, far) <= ARRIVED ? bare : walkTo(t, bare, far, paceOf(a) / 2)
    return left <= EPSILON ? { ...moved, mode: 'home', timer: 0 } : { ...moved, timer: left, penned: distance(moved.at, a.at) < 1e-3 ? 'listens' : 'walks' }
  }
  const att = attentionOf(t, a)
  const minds = !t.safe && standsInPen(t.level, pen, t.player)
  if (att.state === 'hostile' && minds) {
    // R182 (1): it growls as it starts its charge (in a rest after a bite it holds, facing you).
    if (a.mode !== 'charge' && t.growls && t.resting) return { ...bare, mode: 'home', facing: yawTo(a.at, t.player.at) }
    if (a.mode !== 'charge') t.events.push({ kind: 'charge', actor: a.id, at: a.at })
    const coming = a.mode !== 'charge' && t.growls ? told(t, a.id, bare) : bare
    const moved = { ...walkTo(t, coming, t.player.at, paceOf(a)), mode: 'charge' as const, timer: a.mode === 'charge' ? a.timer + TICK_SECONDS : 0 }
    if (!reaches(t, moved) && !cornered(t, moved)) return moved
    const hit = land(t, moved, true)
    return hit.held ?? { ...moved, mode: 'rest', timer: KEEPER_EARS.stunnedKeepsAwaySeconds }
  }
  if (att.state === 'warning' && minds) return { ...bare, mode: 'home', facing: yawTo(a.at, t.player.at) }
  const over = isUp(t.input.rooms, keptPenOf(t.level, a)!) ? overHim(t.level, t.input, t.under, bare, pen, { walk: (x, to, speed) => walkTo(t, x, to, speed), pace: speedOf(a.kind), faces: (x, to) => yawTo(x.at, to) }, t.events) : null
  if (over !== null) return over
  if (a.searchAt !== undefined) {
    const { searchAt: to, ...rest } = bare
    const searchAt = to ?? a.searchAt
    if (a.timer - dt <= EPSILON) return { ...rest, mode: 'home', timer: 0 }
    const moved = distance(a.at, searchAt) <= 4 ? bare : walkTo(t, bare, searchAt, paceOf(a) / 2)
    return { ...moved, mode: 'home', timer: a.timer - dt, penned: distance(moved.at, a.at) < 1e-3 ? 'listens' : 'walks' }
  }
  return keptStep(t, a.mode === 'home' ? a : { ...bare, mode: 'home', timer: 0 }) ?? { ...bare, mode: 'home', timer: 0 }
}

/** A large animal's hit lands; it walks home and rests until you have walked 15 cells. `under`: a swing or line charge under way (`fresh`). */
function attacked(t: Tick, a: Actor, under = false): Actor {
  // R139: unwarned, it stands over you, telling, until its hit may land.
  const hit = land(t, a, true, under)
  if (hit.held) return hit.held
  return { ...a, mode: 'rest', timer: LARGE.restWalkCells }
}

/** A large animal's windup; R139: unseen lately, it tells as it begins, and winds up at least the tell's time. */
function windup(t: Tick, a: Actor, mode: 'swing' | 'alert', seconds: number): Actor {
  const w = tellIfUnseen(t, a.id, a)
  return { ...w, mode, timer: w.toldAt === undefined ? seconds : Math.max(seconds, tellLeft(t, w)), facing: yawTo(a.at, t.player.at) }
}

/** R139: seconds from now until a tell given at `toldAt` lets a hit land; R182, a growl's seconds (longer unseen). */
function tellLeft(t: Tick, a: { readonly toldAt?: TickNo; readonly toldSeen?: true }): number {
  if (a.toldAt === undefined) return 0
  const asks = t.growls ? growlAsks(t, a.toldSeen === true) : STRIKE_WARNING.tellSeconds
  return Math.max(TICK_SECONDS, asks - ((t.input.tick as number) - (a.toldAt as number)) / TICK_HZ)
}

const territoryMemo = new WeakMap<BreachLevel, Map<number, ReadonlySet<SiteCell>>>()
function territoryOf(level: BreachLevel, a: Actor): ReadonlySet<SiteCell> {
  let byPen = territoryMemo.get(level)
  if (!byPen) {
    byPen = new Map(level.territories.map((x) => [x.pen as number, new Set(x.cells)]))
    territoryMemo.set(level, byPen)
  }
  return (a.pen === null ? undefined : byPen.get(a.pen)) ?? new Set()
}

// ---------------------------------------------------------------- actors

function stepActor(t: Tick, a: Actor, alerted: readonly PackId[]): Actor {
  if (a.mode === 'dead') return a
  // Round eighteen (stranger S's triceratops "showed nothing"): a round that strikes what the rifle does not stop is seen to.
  if (a.id === t.input.shotHit && a.rounds < 0 && t.input.shotFrom !== null) t.events.push({ kind: 'flinch', actor: a.id, at: a.at, from: t.input.shotFrom })
  // home/rooms (R235; 09 rule 5: "it stuns a large animal 20 s and wounds it"): your round puts a zone's penned one down as a man's does.
  if (a.id === t.input.shotHit && a.rounds < 0 && a.mode !== 'stunned' && a.pack === null && keptPenOf(t.level, a) !== null) {
    const { penned: _p, watches: _w, searchAt: _s, toldAt: _t, ...down } = a
    return { ...down, mode: 'stunned', timer: GUARD_SCENE.stunSeconds + GUARD_SCENE.riseSeconds, damaged: true }
  }
  // R423: in its tail or a foot, it lives, and one of those that hunt him goes off by itself.
  if (a.id === t.input.shotHit && a.rounds > 0 && t.input.shotPart !== undefined) {
    const leaves = a.grazed?.away !== undefined || (a.pack !== null && t.prowl?.byPack.has(a.pack) === true)
    t.events.push({ kind: 'grazed', actor: a.id, at: a.at })
    const hurt = graze(t.level, a, t.input.shotPart, t.player.at, t.input.tick, leaves, t.input.same?.few === true)
    return leaves || a.pack === null ? hurt : stepFodder(t, hurt, alerted)
  }
  if (a.id === t.input.shotHit && a.rounds > 0) {
    // r81: one round a hit; the last drops it. A round during the crouch cancels the leap.
    const rounds = a.rounds - 1
    if (rounds === 0) {
      t.events.push({ kind: 'actorDown', actor: a.id, by: 'you' })
      return { ...fallen(a), rounds, mode: 'dead', timer: 0 }
    }
    const shot = { ...a, rounds }
    if (a.mode === 'crouch') return { ...shot, mode: 'stalk', timer: 0 }
    return a.pack === null ? shot : stepFodder(t, shot, alerted)
  }
  // Hurt down in a tunnel it has screamed at him and goes out by the way it came: the ways over the ground (`awayOn`) begin at no place in there.
  const crawls = a.grazed?.away === undefined || a.grazed.away.does === 'turns' ? null : goesOut(t.level, t.input, a)
  if (crawls !== null) return crawls
  if (a.grazed?.away !== undefined) return awayOn(t.level, a, { tick: t.input.tick, player: t.player, shotFrom: t.input.shotFrom, down, turned })
  // R351: he is in the glass that goes through its pen, or it is in there itself.
  const mind = a.pack === null ? undefined : t.prowl?.byPack.get(a.pack)
  const glass = t.input.glass === undefined ? null : atPanes(t, a, {
    walk: (x, to, speed) => walkTo(t, x, to, speed), minds: mind === undefined ? attentionOf(t, a).state === 'hostile' : mind.knows === 'coming',
    bites: (x) => { if (t.growls && t.resting) return x; const hit = land(t, x, true); return hit.held ?? { ...x, mode: 'rest', timer: KEEPER_EARS.stunnedKeepsAwaySeconds } },
  })
  if (glass !== null) return glass
  if (a.herd !== undefined) return herdStep(t.level, a, t.input)
  const free = a.atPane === undefined ? a : without(a)
  return free.pack === null ? stepLarge(t, free) : stepFodder(t, free, alerted)
}

/**
 * A hit lands on you, unless it is spent: once a hit has landed this tick, or a member stepped in a
 * moment ago (R123: one seen life at a time). Returns whether it landed. R139: before that, a striker that has not
 * stood in your frame lately and has not told long enough ago tells now and holds (`held`).
 */
function land(t: Tick, a: Actor, large: boolean, under = false): { readonly landed: boolean; readonly held?: Actor } {
  if (t.safe || !open(t) || spelled(t, a.id, a.pack)) return { landed: false }
  // R182 (1), rule 7: nothing lands in the rest after a bite, nor while you cannot break off what you do: it is spent.
  if (t.growls && t.resting) return { landed: false }
  if (!warned(t, a, under)) return { landed: false, held: told(t, a.id, a) }
  const cause = a.cause ?? (a.pen === null ? null : { kind: 'fence' as const, pen: a.pen })
  if (!cause) return { landed: true }
  t.hits.push({ by: a.id, at: a.at, cause, large })
  return { landed: true }
}

// ---------------------------------------------------------------- R139: no hit comes with nothing before it

/** Modes in which an actor is coming at you: its frame clock runs, and its tell stands, only in them. */
const ATTACKING: readonly Actor['mode'][] = ['stalk', 'crouch', 'leap', 'alert', 'charge', 'swing']

/** R139: you could see it: within half the frame's field of your line of look, nothing between. */
function inFrame(t: Tick, at: Vec2, a?: Pick<Actor, 'at' | 'feet'>): boolean {
  if (t.safe || distance(at, t.player.at) <= EPSILON) return false
  // Round twenty (look's 14:57Z): nor one a post hides (cover.ts).
  return Math.abs(turnFrom(t.player.yaw, yawTo(t.player.at, at))) <= (NIGHT_PRINT.fovDegrees * Math.PI) / 360 + EPSILON && (t.level.heights === undefined ? sees(t, at) : youSee(t.level, t.player, a ?? { at })) && !(t.input.cover !== undefined && covered(t.player.at, at, t.input.cover()))
}

/** R139: its stretch in your frame after this tick: grown by a tick while in it, begun again after a gap, kept while out. */
function framedNext(t: Tick, framed: Framed | undefined, at: Vec2, a?: Pick<Actor, 'at' | 'feet'>): Framed | undefined {
  if (!inFrame(t, at, a)) return framed
  const tick = t.input.tick as number
  const going = framed !== undefined && (framed.at as number) >= tick - 1
  return { seconds: going ? Math.min(STRIKE_WARNING.windowSeconds, framed.seconds + TICK_SECONDS) : TICK_SECONDS, at: t.input.tick }
}

/**
 * R139: seconds of the last three it stood in your frame, read from its last stretch (an earlier, shorter one is not
 * kept, so this may read short of the truth, never over it: a hit it holds tells first instead).
 */
function framedLately(t: Tick, framed: Framed | undefined): number {
  if (framed === undefined) return 0
  const age = ((t.input.tick as number) - (framed.at as number)) / TICK_HZ
  return Math.max(0, Math.min(framed.seconds, STRIKE_WARNING.windowSeconds - age))
}

/** `x` with its frame record set, the key gone when there is none (state must round-trip through JSON). */
function withFramed<A extends { readonly framed?: Framed }>(x: A, framed: Framed | undefined): A {
  if (framed !== undefined) return { ...x, framed }
  const { framed: _f, ...rest } = x
  return rest as A
}

/** Coming at you, or awake to you (warning or hostile): its frame clock runs. */
const minding = (t: Tick, a: Actor): boolean => a.mode !== 'dead' && (ATTACKING.includes(a.mode) || attentionOf(t, a).state !== 'ignoring')

function framing(t: Tick, a: Actor): Actor {
  return minding(t, a) ? withFramed(a, framedNext(t, a.framed, a.at, a)) : a
}

/**
 * R190 (1): a growl's clock stands still while you are where this animal cannot have you (for a pack, a station, below or
 * the door's grace; for a large animal, a station or below), and runs on when you step out within `growlHoldsSeconds`.
 * In longer, the growl is gone: it growls again when it has you, and waits its full seconds.
 */
function held(t: Tick, a: Actor): Actor {
  if (!t.growls) return a
  const refuge = a.pack !== null ? t.packSafe : t.safe
  if (!refuge || !fresh(t, a)) return withoutHeld(a)
  const tick = t.input.tick as number
  const since = a.heldSince ?? t.input.tick
  if ((tick - (since as number)) / TICK_HZ > ANIMAL_UNSEEN.growlHoldsSeconds + EPSILON) {
    const { toldAt: _t, toldSeen: _s, heldSince: _h, ...rest } = a
    return rest
  }
  return { ...a, toldAt: tickOf((a.toldAt as number) + 1), heldSince: since }
}

/** The modes in which a growl, once its attack is begun, holds however long the attack runs (`fresh`'s `under`). */
function under(x: Actor | HeadlineState): boolean {
  if (!('mode' in x)) return false
  if (x.mode === 'leap' || x.mode === 'swing') return true
  if (x.mode !== 'charge' || !(x.kind in SPECIES)) return false
  const role = SPECIES[x.kind as keyof typeof SPECIES].breach.role
  return role.kind === 'large' && role.attack === 'charge'
}

/** Its growl stands at tick `tick`: given, not spent by a bite before `bite`, not gone stale (unless its attack is under way). */
function growling(t: Pick<Tick, 'player'>, x: Actor | HeadlineState, tick: number, bite: number | undefined): boolean {
  if (x.toldAt === undefined || ('mode' in x && x.mode === 'dead')) return false
  if (bite !== undefined && (x.toldAt as number) <= bite) return false
  return under(x) || (tick - (x.toldAt as number)) / TICK_HZ <= growlAsks(t, x.toldSeen === true) + ANIMAL_UNSEEN.growlHoldsSeconds + EPSILON
}

/**
 * Round twenty-four (sound's 00:11Z): a growl that stood at the last tick and does not now, with no bite of its own this
 * tick and the animal alive, was given up: `strikeOff`, placed before any new growl of the same animal this tick. A bite
 * landing this tick spends every other standing growl.
 */
function strikeOff(t: Tick, by: ActorId | 'headline', was: Actor | HeadlineState, now: Actor | HeadlineState): void {
  const tick = t.input.tick as number
  if (!growling(t, was, tick - 1, t.input.lastBite as number | undefined)) return
  if ('mode' in now && now.mode === 'dead') return
  if (t.hits.some((h) => h.by === by)) return
  const again = t.events.findIndex((e) => e.kind === 'tell' && e.by === by)
  const bitten = t.hits.length > 0 ? tick : (t.input.lastBite as number | undefined)
  if (again < 0 && growling(t, now, tick, bitten)) return
  const off: BreachEvent = { kind: 'strikeOff', by, at: now.at }
  if (again < 0) t.events.push(off)
  else t.events.splice(again, 0, off)
}

function withoutHeld(a: Actor): Actor {
  if (a.heldSince === undefined) return a
  const { heldSince: _h, ...rest } = a
  return rest
}

/** Out of an attack and asleep to you, the frame clock and the tell are forgotten. */
function unframed(t: Tick, a: Actor): Actor {
  if (minding(t, a) || (a.framed === undefined && a.toldAt === undefined && a.toldSeen === undefined && a.sensedAt === undefined && a.heldSince === undefined)) return a
  const { framed: _f, toldAt: _t, toldSeen: _s, sensedAt: _a, heldSince: _h, ...rest } = a
  return rest
}

/**
 * R139, the owner's since 2026-12-19 (an animal's cleverness counts only where the player can see
 * it; night-local-6: "player.hurt. A ragged blood frame and blood on my gloves, with nothing in view."): may its hit
 * land now? Only if it has stood in your frame for the whole of the last `framedSeconds`. A tell heard from out of the
 * frame no longer lets it land (round sixteen, the coordinator's (c)). R154 (2026-12-19, round seventeen): the striker
 * does not wait behind you for it; it comes round into your frame (`showSpot`, `aheadOfYou`, the opening's `aheadOf`).
 * Undo of R154 with R139's strict reading: R139 as "a tell heard or the striker framed" (the rules before d2703248).
 */
function warned(t: Tick, a: Telling, under = false): boolean {
  // R182 (1): under the growl's rule, its growl given (since the last bite, not gone stale) the seconds it asks ago.
  if (t.growls) return fresh(t, a, under) && ((t.input.tick as number) - (a.toldAt as number)) / TICK_HZ >= growlAsks(t, a.toldSeen === true) - EPSILON
  const framed = a.framed
  if (framed === undefined || (framed.at as number) < (t.input.tick as number) - 1) return false
  return framed.seconds >= STRIKE_WARNING.framedSeconds - EPSILON
}

/** What tells and growls: its frame record, its tell (growl) and whether that was in your view. */
type Telling = { readonly toldAt?: TickNo; readonly toldSeen?: true; readonly framed?: Framed; readonly at: Vec2 }

/** R182 (1): the seconds a growl asks before its bite: longer out of your view. */
const growlAsks = (t: Pick<Tick, 'player'>, seen: boolean): number => Math.max(t.player.jeep === undefined ? 0 : JEEP.sits.growls, seen ? ANIMAL_UNSEEN.growlSeenSeconds : ANIMAL_UNSEEN.growlUnseenSeconds)

/**
 * R182 (1): its growl stands: given since the last bite, and not more than its seconds and `growlHoldsSeconds` ago, or
 * `under` way: a leap, a swing or a line charge the growl began, which nothing turns once begun, holds it however long it runs.
 */
function fresh(t: Tick, a: Telling, under = false): boolean {
  if (a.toldAt === undefined) return false
  if (t.input.lastBite !== undefined && (a.toldAt as number) <= (t.input.lastBite as number)) return false
  if (under) return true
  return ((t.input.tick as number) - (a.toldAt as number)) / TICK_HZ <= growlAsks(t, a.toldSeen === true) + ANIMAL_UNSEEN.growlHoldsSeconds + EPSILON
}

/**
 * R139: it tells where it is, once an attack; returns it with the tick of its tell. R177, R182 (1): under the growl's rule
 * this is its growl, from where it stands, turned to you, saying whether you could see it and the seconds its bite waits;
 * given again only once the last has gone stale or been spent by a bite, and never in a rest after a bite.
 */
function told<A extends Telling>(t: Tick, by: ActorId | 'headline', a: A): A {
  if (!t.growls) {
    if (a.toldAt !== undefined) return a
    t.events.push({ kind: 'tell', by, at: a.at, inSeconds: STRIKE_WARNING.tellSeconds })
    return { ...a, toldAt: t.input.tick }
  }
  if (fresh(t, a) || t.resting) return a
  const seen = inFrame(t, a.at, a), soon = seen || (by !== 'headline' && (t.input.busy === true || springs(t, t.input.actors[by])))
  t.events.push({ kind: 'tell', by, at: a.at, inSeconds: growlAsks(t, soon), seen })
  const { toldSeen: _was, ...rest } = a
  return { ...rest, toldAt: t.input.tick, ...(soon ? { toldSeen: true as const } : {}) } as A
}

/** R139: at an attack's start, a striker not in your frame lately tells at once, so its hit need not wait. R182 (1): every striker growls. */
function tellIfUnseen<A extends Telling>(t: Tick, by: ActorId | 'headline', a: A): A {
  if (t.growls) return told(t, by, a)
  return framedLately(t, a.framed) >= STRIKE_WARNING.framedSeconds - EPSILON ? a : told(t, by, a)
}

// ---------------------------------------------------------------- the big one (05 rules 8 and 11) and the contain walk (r93)

/** A tick count from seconds, as the big one keeps its clocks. */
type TickNo = AnimalTickInput['tick']
const ticksAfter = (t: Tick, seconds: number): TickNo => tickOf((t.input.tick as number) + Math.round(seconds * TICK_HZ))

/**
 * 05 rule 8: the big one at home, going home, feeding or resting (`away`), coming to a horn or the shelter's
 * door and searching there (`called`), or charging (`striking`). A level with none keeps it at home.
 */
function stepHeadline(t: Tick, was: HeadlineState): HeadlineState {
  if (was.phase === 'contain') return stepContain(t, was)
  const big = t.level.bigOne
  if (big === undefined) return was
  // R139: coming to a call, you may watch it come, and a charge after counts that.
  const h = was.phase === 'called' ? withFramed(was, framedNext(t, was.framed, was.at)) : was
  if (h.phase === 'striking') return stepCharge(t, h)
  // The rifle kills nothing larger (05 rule 2): a round that hits it brings it on.
  if (t.input.shotBigOne === true) return startCharge(t, h, 1)
  // R219: on the map's night, called, it goes about its errands (bigOneNight.ts).
  if (h.phase === 'called' && h.hunt !== undefined) return stepHunt(t, h, h.hunt)
  const tick = t.input.tick as number
  const speed = headlineSpeed(t)
  if (h.phase === 'away') {
    if (h.until !== undefined && tick < h.until) return h
    // R335: by the net, to where it was sent off to; its pen may be a hole it has no way into.
    if (bigByNet(t.level)) return h.goal === undefined || distance(h.at, h.goal) <= STOPS ? h : bigGoes(t.level, h, h.goal, speed, tick, t.player.at)
    const { until: _done, stunned: _up, turnedAt: _limp, ...home } = h
    const walked = { ...home, ...walkPoint(t, h.at, penCentre(t.level, big.pen), speed) }
    return h.turnedAt === undefined || distance(walked.at, penCentre(t.level, big.pen)) <= EPSILON ? walked : { ...walked, turnedAt: h.turnedAt }
  }
  // 'called': it charges when it sees you (05 rule 4's sight: farther in the light, nearer crouched); a station is safe.
  // R182 (1), rule 7: not in a rest after a bite.
  // Rule 6 (round twenty-four): nor while another animal is in its strike.
  if (seesYou(t, h.at) && !(t.growls && (t.resting || committedElse(t, 'headline'))) && !flareHolds(t, h.at)) return startCharge(t, h, 0)
  // Round twenty-four (FLARE.effect 'draw'): called, it goes to a flare it sees burning, and searches there.
  const drawn = FLARE.on && FLARE.effect === 'draw' && seesFlare(t.level, t.input.flare, h.at) ? t.input.flare : undefined
  if (drawn !== undefined && (h.goal === undefined || distance(h.goal, drawn.at) > EPSILON)) {
    const { until: _u, ...going } = h
    return { ...going, goal: drawn.at }
  }
  const goal = h.goal ?? penCentre(t.level, big.pen)
  if (h.until === undefined) {
    const moved = { ...h, ...walkPoint(t, h.at, goal, speed) }
    // Round twenty-one: a horn on a relay's box may stand where nothing that size gets within reach; as near as its way goes is there.
    const asNear = distance(moved.at, h.at) <= EPSILON
    if (distance(moved.at, goal) > REACH.largeMetres + EPSILON && !asNear) return moved
    return { ...moved, until: ticksAfter(t, h.siren === true ? BIG_ONE.doorWaitSeconds : BIG_ONE.searchSeconds) }
  }
  if (tick < h.until) return h
  // Round twenty-one (the quiet wait): it is seen and heard to give up and go, so a player who waited knows the wait worked.
  t.events.push({ kind: 'bigOneLeaves', from: h.at, home: penCentre(t.level, big.pen) })
  return goHome(h, null)
}

/**
 * R219, R220: one tick of an errand on the map's night: it charges when it sees you (passing by, only near), as a called one
 * does; else it walks to the errand's goal over the park's whole walking grid, straight where it crosses your way, or stands.
 */
function stepHunt(t: Tick, h: HeadlineState, hunt: BigHunt): HeadlineState {
  // R435: at her dinner she sees what is right by her; and fed, she minds him less as she goes by.
  const passing = hunt.leg === 'leaves' ? BIG_ONE_NIGHT.leaves.sightMetres : hunt.leg === 'dines' && hunt.until !== undefined ? DINNER.her.sees : BIG_ONE_NIGHT.passingSightMetres * (h.fed === true ? DINNER.fed.sees : 1)
  const sight = PASSING.includes(hunt.leg) ? passing * (t.player.stance === 'crouch' ? HUNTER_SIGHT.crouchShare : 1) : sightMetres(t.player, inLight(t) || shoneOn(t.input.beam, t.player.at, h.at))
  const seen = !t.packSafe && distance(h.at, t.player.at) <= sight + EPSILON && sees(t, bigEyes(t, h.at)) && bigReaches(t, h.at)
  if (seen && !(t.growls && (t.resting || committedElse(t, 'headline'))) && !flareHolds(t, h.at)) return startCharge(t, h, 0)
  if (!bigOneSetsOut(h, t.input.tick as number)) return h
  const goal = h.goal!
  if (t.level.byRoad === true && (hunt.leg === 'crosses' || (hunt.leg === 'waits' && hunt.over === undefined))) return stridesOn(t.level, h, goal, errandPace(hunt.leg) * (h.damaged === true ? SAVE.damagedPace : 1))
  if (bigByNet(t.level)) return bigGoes(t.level, h, goal, errandPace(hunt.leg, distance(h.at, goal)) * (h.damaged === true ? SAVE.damagedPace : 1), t.input.tick as number, t.player.at)
  const next = hunt.leg === 'crosses' || (hunt.leg === 'leaves' && t.level.heights === undefined) ? goal : nextPoint(t.level, fieldTo(t.level, goal, 1), h.at, goal)
  return { ...h, ...walkPoint(t, h.at, next, errandPace(hunt.leg, distance(h.at, goal)) * (h.damaged === true ? SAVE.damagedPace : 1)) }
}

/** R220: whether you stand in the light, as the picture shows it where the input says so. */
const inLight = (t: Tick): boolean => t.input.inLight?.() ?? t.input.lit

/** It goes home, or with `until` feeds or rests first where it stands; after the siren it stays deaf to horns. */
function goHome(h: HeadlineState, until: TickNo | null): HeadlineState {
  const { goal: _g, until: _u, hits: _h, framed: _f, toldAt: _t, toldSeen: _s, shoves: _p, means: _m, stands: _w, ...rest } = h
  return { ...rest, phase: 'away', unseenFor: 0, ...(until !== null ? { until } : {}) }
}

function startCharge(t: Tick, h: HeadlineState, hits: number): HeadlineState {
  // Fed, she says nothing yet (R435, `stepCharge`).
  if (h.fed !== true || h.hunt === undefined) t.events.push({ kind: 'strikeStart', from: h.at })
  const { until: _u, turnedAt: _limp, shoves: _p, means: _m, stands: _w, ...rest } = h
  // R220: on the map's night it rears first. R435: fed, she stands and looks at him for a good while before that.
  const hunt = h.hunt === undefined ? {} : { hunt: { ...h.hunt, rears: ticksAfter(t, BIG_ONE_NIGHT.rears.seconds + (h.fed === true ? DINNER.fed.looks : 0)) } }
  return tellIfUnseen(t, 'headline', { ...rest, ...hunt, phase: 'striking', hits, facing: yawTo(h.at, t.player.at), unseenFor: 0 })
}

/**
 * 05 rule 8: the charge. Three hits turn it home to rest; reaching you, a man steps in and it feeds on him (or,
 * with none left, the night is lost). r91: going underground or into a station ends it at once, and it searches
 * where it lost you (after the siren, at the shelter's door again).
 */
function stepCharge(t: Tick, h: HeadlineState): HeadlineState {
  const p = t.player
  const hits = (h.hits ?? 0) + (t.input.shotBigOne === true ? 1 : 0)
  // 05 rule 3, Addendum 15: once a man's shot has stunned it, one hit fewer turns it.
  if (hits >= BIG_ONE.hitsToTurn - (h.damaged === true ? 1 : 0)) {
    t.events.push({ kind: 'strikeEnd', why: 'turned' })
    // Round twenty (actors' 13:58Z (2)): turned, it is drawn limping until it is home or comes again.
    return { ...goHome(h, ticksAfter(t, BIG_ONE.restSeconds)), turnedAt: t.input.tick }
  }
  if (underGround(t.level, p)) return lostYou(t, h, 'underground')
  if (p.inside !== null) return lostYou(t, h, 'station')
  // R220: on the map's night it sees you no farther than any hunter does, and loses you sooner.
  const rearing = h.hunt?.rears !== undefined && t.input.tick < h.hunt.rears
  const far = h.hunt !== undefined && distance(h.at, p.at) > (inLight(t) || shoneOn(t.input.beam, p.at, h.at) || p.stance === 'sprint' ? HUNTER_SIGHT.litMetres : HUNTER_SIGHT.darkMetres)
  const seen = !far && sees(t, bigEyes(t, h.at)) && bigReaches(t, h.at)
  const unseenFor = seen ? 0 : h.unseenFor + TICK_SECONDS
  const speed = headlineSpeed(t)
  if (unseenFor >= (h.hunt === undefined ? HEADLINE.loseSightSeconds : rearing ? BIG_ONE_NIGHT.rears.losesSeconds : BIG_ONE_NIGHT.rears.runsOnSeconds) - EPSILON) return lostYou(t, h, 'lostSight')
  // R435: she has looked long enough, and made up her mind.
  if (rearing && h.fed === true && (h.hunt!.rears! as number) - (t.input.tick as number) === Math.round(BIG_ONE_NIGHT.rears.seconds * TICK_HZ)) t.events.push({ kind: 'strikeStart', from: h.at })
  if (rearing) return withFramed({ ...h, hits, unseenFor, ...(seen ? { facing: yawTo(h.at, p.at) } : {}) }, framedNext(t, h.framed, h.at))
  // 422: it has put him aside often enough. It stops and rears, and that is no shove; then it has him, or he is out of its reach and it goes.
  if (h.hunt !== undefined && h.means !== true && (h.shoves ?? 0) >= MEANS_IT.shoves) return meansIt(t, { ...h, hits, unseenFor }, h.hunt)
  if (h.hunt !== undefined && h.means === true) {
    const has = seen && distance(h.at, p.at) <= (trunkOf(t.level.bigOne!.species)?.half ?? 0) + MEANS_IT.reach && open(t) && !spelled(t, 'headline', null)
    if (has) t.hits.push({ by: 'headline', at: h.at, cause: { kind: 'headline' }, large: true })
    t.events.push({ kind: 'strikeEnd', why: !has ? 'lostSight' : (t.input.landing ?? 'hurts') === 'hurts' ? 'hurt' : 'member' })
    return goHome(h, ticksAfter(t, BIG_ONE.restSeconds))
  }
  // It runs at you while it sees you, and on along its line to where it last saw you when not. R154: come up on you
  // unseen, it does not stand at your back: it goes on past into your frame and comes from there.
  // That near, it keeps in front of you: in your frame, at the middle of its reach; out of it, `BIG_ONE.cutInMetres` on.
  const near = distance(h.at, p.at) <= BIG_ONE.cutInMetres + REACH.largeMetres + EPSILON
  // R182 (1): it does not run on into your view; it comes straight at you, its growl given as it began.
  const goal = !near || t.growls ? p.at : aheadOfYou(t, inFrame(t, h.at) ? REACH.largeMetres / 2 : BIG_ONE.cutInMetres)
  const moved: HeadlineState = seen && bigByNet(t.level)
    ? { ...bigGoes(t.level, h, goal, speed, t.input.tick as number), hits, unseenFor }
    : seen
    ? { ...h, hits, ...walkPoint(t, h.at, goal, speed), unseenFor }
    : { ...h, hits, ...runsOn(t, h, speed), unseenFor }
  const framedMoved = withFramed(moved, framedNext(t, h.framed, moved.at))
  // R182 (1): near you with its growl gone stale (a long charge), it growls again before it may bite.
  const growled = t.growls && near && !fresh(t, framedMoved) ? told(t, 'headline', framedMoved) : framedMoved
  const reaches = distance(moved.at, p.at) <= REACH.largeMetres + EPSILON && bigReaches(t, moved.at)
  // It sees him and gets no nearer: that it means it is the end of that too.
  if (!reaches && seen && h.hunt !== undefined && open(t) && !(t.growls && t.resting)) {
    const stands = h.stands !== undefined && distance(h.stands.at, moved.at) <= MEANS_IT.about ? h.stands : { at: moved.at, since: t.input.tick }
    return (t.input.tick as number) - (stands.since as number) >= MEANS_IT.stands * TICK_HZ ? meansIt(t, moved, h.hunt) : { ...growled, stands }
  }
  if (!reaches || !open(t) || spelled(t, 'headline', null)) return growled
  if (t.growls && t.resting) return growled
  // R139: unwarned, it stands over you, roaring, until its hit may land.
  if (!warned(t, growled)) return told(t, 'headline', growled)
  // 422: nor has it one whom it has only put aside so far, without that warning first (one who ran had the third shove and the blow in one tick, 2026-12-27).
  if (h.hunt !== undefined && (h.shoves ?? 0) > 0) return meansIt(t, moved, h.hunt)
  t.hits.push({ by: 'headline', at: moved.at, cause: { kind: 'headline' }, large: true })
  // 05 rule 3, Addendum 15: its hit hurt you and it goes home to rest as when turned; or a man's shot stunned it
  // where it met him (breach-core's resolveHits lays it down: Headline.stunned).
  const hurts = (t.input.landing ?? 'hurts') === 'hurts'
  t.events.push({ kind: 'strikeEnd', why: hurts ? 'hurt' : 'member' })
  return goHome(moved, ticksAfter(t, BIG_ONE.restSeconds))
}

/**
 * On along its line, him out of its sight; on a night with heights its feet with it. They stayed as high as where it had lost him: out of a stream's bed it came to stand two metres in the earth of the bank, where no way begins, and stood
 * there by the hut he hid in for the rest of the night (island 217's last road, 2026-12-30).
 */
function runsOn(t: Tick, h: HeadlineState, speed: number): Pick<HeadlineState, 'at' | 'feet'> {
  const at = ahead(t, h.at, h.facing, speed)
  return bigByNet(t.level) ? { at, feet: landed(worldOf(t.level), at, spotOf(t.level, h).y, TICK_SECONDS) } : { at }
}

/** 422: it stops before him, rears and roars, and that is no shove. */
function meansIt(t: Tick, { stands: _s, ...h }: HeadlineState, hunt: NonNullable<HeadlineState['hunt']>): HeadlineState {
  t.events.push({ kind: 'strikeStart', from: h.at })
  return told(t, 'headline', { ...h, means: true, hunt: { ...hunt, rears: ticksAfter(t, MEANS_IT.warns) }, facing: yawTo(h.at, t.player.at) })
}

/** r91: the charge lost you; it searches where it was (after the siren, it goes back to the shelter's door). */
function lostYou(t: Tick, h: HeadlineState, why: 'lostSight' | 'underground' | 'station'): HeadlineState {
  t.events.push({ kind: 'strikeEnd', why })
  const { until: _u, hits: _h, framed: _f, toldAt: _t, toldSeen: _s, shoves: _p, means: _m, stands: _w, ...rest } = h
  // R220: on the map's night it looks round where it lost you, then goes on with its errands.
  if (h.hunt !== undefined) {
    const { sets: _x, by: _b, over: _o, rears: _r, ...hunt } = h.hunt
    return { ...rest, phase: 'called', goal: h.at, unseenFor: 0, hunt: { ...hunt, leg: 'looks', heard: t.player.at, since: t.input.tick, until: ticksAfter(t, BIG_ONE_NIGHT.lostSeconds) } }
  }
  const goal = h.siren === true ? cellCentreWorld(t.level.strongpointStep, t.level.cellWorldMetres) : h.at
  return { ...rest, phase: 'called', goal, unseenFor: 0 }
}

/** 05 rule 4's sight, for the big one: in reach of its eyes (less in the dark, less crouched) and in line; never in a refuge. */
function seesYou(t: Tick, at: Vec2): boolean {
  return !t.safe && distance(at, t.player.at) <= sightMetres(t.player, t.input.lit) + EPSILON && sees(t, bigEyes(t, at)) && bigReaches(t, at)
}

/**
 * 05 rules 8 and 11, as breach-core asks once a job is pulled (`jobPulled`): from the second socket on the big one
 * hears its horn within `BIG_ONE.hearMetres` and comes, calling; the last socket's siren sends it to the shelter's
 * door whatever it was doing but charging. Feeding or resting, it hears no horn.
 */
export function bigOneHears(level: BreachLevel, h: HeadlineState, tick: TickNo, job: Vec2, sockets: number, siren: boolean): { readonly headline: HeadlineState; readonly events: readonly BreachEvent[] } {
  const none = { headline: h, events: [] }
  if (level.bigOne === undefined || h.phase === 'contain') return none
  if (siren) {
    // 05 rule 3, Addendum 15: stunned, it lies where it is; it is deaf to horns after, and goes home when it rises.
    if (h.phase === 'striking' || h.stunned === true) return { headline: { ...h, siren: true }, events: [] }
    const { until: _u, hits: _h, turnedAt: _limp, ...rest } = h
    const door = cellCentreWorld(level.strongpointStep, level.cellWorldMetres)
    return { headline: { ...rest, phase: 'called', goal: door, siren: true, unseenFor: 0 }, events: [{ kind: 'bigOneCalls', from: h.at }] }
  }
  if (h.siren === true || h.phase === 'striking' || sockets < BIG_ONE.hearsFromSocket) return none
  if (h.phase === 'away' && h.until !== undefined && tick < h.until) return none
  if (distance(h.at, job) > BIG_ONE.hearMetres + EPSILON) return none
  const { until: _u, turnedAt: _limp, ...rest } = h
  return { headline: { ...rest, phase: 'called', goal: job, unseenFor: 0 }, events: [{ kind: 'bigOneCalls', from: h.at }] }
}

/**
 * 05 rule 11: the siren wakes the sleeping packs near your way home, nearest the way first, `BAND_05.sirenWakes` at
 * most: each comes to the way's cell nearest it and waits there, woken (rule 5), `BIG_ONE.sirenWokenSeconds`.
 * A pack sleeps when none of it is dead, searching or other than ignoring you.
 */
export function sirenWakes(level: BreachLevel, actors: readonly Actor[], attention: readonly ActorAttention[], from: Vec2): { readonly actors: readonly Actor[]; readonly attention: readonly ActorAttention[] } {
  const m = level.cellWorldMetres
  const way = wayCells(level, from, cellCentreWorld(level.strongpointStep, m)).map((c) => cellCentreWorld(c, m))
  if (way.length === 0) return { actors, attention }
  const packs = new Map<PackId, Actor[]>()
  for (const a of actors) if (a.pack !== null && huntsBySight(a.kind)) packs.set(a.pack, [...(packs.get(a.pack) ?? []), a])
  const nearest = (at: Vec2): { at: Vec2; d: number } => way.reduce((best, w) => (distance(w, at) < best.d ? { at: w, d: distance(w, at) } : best), { at: way[0] as Vec2, d: Infinity })
  const asleep = [...packs].filter(([, members]) => members.every((a) => a.mode !== 'dead' && a.mode !== 'search' && (attention[a.id]?.state ?? 'ignoring') === 'ignoring'))
    .map(([pack, members]) => ({ pack, near: members.map((a) => nearest(a.at)).sort((x, y) => x.d - y.d)[0] as { at: Vec2; d: number } }))
    .filter((p) => p.near.d <= JOB.earshotMetres + EPSILON)
    .sort((x, y) => x.near.d - y.near.d || x.pack - y.pack)
    .slice(0, BAND_05.sirenWakes)
  if (asleep.length === 0) return { actors, attention }
  const woke = new Map(asleep.map((p) => [p.pack, p.near.at]))
  const nextActors = actors.map((a) => {
    const at = a.pack === null ? undefined : woke.get(a.pack)
    return at === undefined ? a : { ...a, mode: 'search' as const, timer: BIG_ONE.sirenWokenSeconds, searchAt: at, facing: yawTo(a.at, at) }
  })
  const nextAttention = attention.map((att, id) => {
    const a = actors[id]
    return a !== undefined && a.pack !== null && woke.has(a.pack) ? { ...att, state: 'warning' as const, seconds: 0, by: 'shot' as const } : att
  })
  return { actors: nextActors, attention: nextAttention }
}

/**
 * 09 rule 10, step 1 ("the island worsens", `JOB.wakes`): a job done wakes the sleeping packs nearest the `jobs` left
 * (their levers) but the one nearest `you`, `most` at most, nearest first, of those not already within
 * `JOB.earshotMetres` of one; each takes as its feeding place (`Actor.feedsAt`) the point `JOB.wokenFeedMetres` from the
 * job nearest it, on the side it comes from, and walks there feeding, asleep to you. The pairs by the way `out` (within
 * `JOB.wakeSparesOutMetres`) are spared: they are the night's end (05 rule 11's siren wakes them on today's night). Asleep: every member feeding, ignoring you and not turned (the second
 * fight's pairs are their own).
 */
export function jobWakes(level: Pick<BreachLevel, 'rooms'>, actors: readonly Actor[], attention: readonly ActorAttention[], jobs: readonly Vec2[], you: Vec2, out: Vec2, most: number): readonly Actor[] {
  // The job left nearest you is the one you are likely making for: none comes to it, so what worsens lies ahead of you,
  // later in the night, and nothing is moved toward where you are about to look (R182).
  const next = [...jobs].sort((x, y) => distance(x, you) - distance(y, you))[0]
  const left = jobs.length > 1 ? jobs.filter((j) => j !== next) : jobs
  if (most <= 0 || left.length === 0) return actors
  const packs = new Map<PackId, Actor[]>()
  for (const a of actors) if (a.pack !== null && huntsBySight(a.kind)) packs.set(a.pack, [...(packs.get(a.pack) ?? []), a])
  const nearest = (at: Vec2): { job: Vec2; from: Vec2; d: number } =>
    left.reduce((best, j) => (distance(j, at) < best.d ? { job: j, from: at, d: distance(j, at) } : best), { job: left[0] as Vec2, from: at, d: Infinity })
  // A held pen's pair keeps its round (09 rule 3, lane/room): it is the room's, and its pen is not to empty.
  const woken = [...packs].filter(([pack, members]) => holderOf(level, pack) === undefined && members.every((a) => a.mode === 'feeding' && a.turned === undefined && (attention[a.id]?.state ?? 'ignoring') === 'ignoring'))
    .map(([pack, members]) => ({ pack, near: members.map((a) => nearest(a.at)).sort((x, y) => x.d - y.d)[0] as { job: Vec2; from: Vec2; d: number } }))
    .filter(({ pack }) => (packs.get(pack) ?? []).every((a) => jobs.every((j) => distance(a.at, j) > JOB.earshotMetres + EPSILON) && distance(a.at, out) > JOB.wakeSparesOutMetres + EPSILON))
    .sort((x, y) => x.near.d - y.near.d || x.pack - y.pack)
    .slice(0, most)
  if (woken.length === 0) return actors
  const feeds = new Map(woken.map(({ pack, near }) => [pack, add(near.job, scale(sub(near.from, near.job), JOB.wokenFeedMetres / near.d))]))
  return actors.map((a) => {
    const at = a.pack === null ? undefined : feeds.get(a.pack)
    return at === undefined ? a : { ...a, feedsAt: at }
  })
}

/** The cells of the shortest open way from `from`'s cell to `to`'s, both ends included; empty when there is none. */
function wayCells(level: BreachLevel, from: Vec2, to: Vec2): SiteCell[] {
  const m = level.cellWorldMetres
  const start = cellOfWorld(from, m)
  const goal = cellOfWorld(to, m)
  if (start === null || goal === null) return []
  const steps = new Int32Array(level.grid.length).fill(-1)
  steps[goal] = 0
  const queue: number[] = [goal]
  for (let head = 0; head < queue.length && steps[start] === -1; head++) {
    const c = queue[head] as number
    for (const n of siteNeighbours(c)) {
      if (steps[n] !== -1) continue
      const kind = level.grid[n]
      if (n !== start && (kind === undefined || CLOSED.includes(kind))) continue
      steps[n] = (steps[c] as number) + 1
      queue.push(n)
    }
  }
  if (steps[start] === -1) return []
  const out: SiteCell[] = [start]
  let at: number = start
  while (at !== goal) {
    const next = siteNeighbours(at).filter((n) => (steps[n] as number) >= 0 && (steps[n] as number) < (steps[at] as number)).sort((x, y) => (steps[x] as number) - (steps[y] as number) || x - y)[0]
    if (next === undefined) break
    out.push(next as SiteCell)
    at = next
  }
  return out
}

/**
 * r93: on the contain walk the headline waits at its pen and strikes as you come within 3 cells of
 * its gate. A member who stops it sends it back into its pen. R153: not offered (`level.ending.containOffered`
 * false) until the shell is built.
 */
function stepContain(t: Tick, stunnedOrNot: HeadlineState): HeadlineState {
  // 05 rule 3, Addendum 15: a man's shot stunned it on the walk: it lies where it met him until it rises (found in
  // round fifteen: on a park with no big one the stun never ended, and wander seed 1's contain never came again).
  if (stunnedOrNot.stunned === true && stunnedOrNot.until !== undefined && (t.input.tick as number) < stunnedOrNot.until) return stunnedOrNot
  const { until: _risen, stunned: _up, ...h } = stunnedOrNot
  const speed = SPECIES[t.level.headline.species].breach.speedWorld
  const home = penCentre(t.level, t.level.headline.pen)
  const gate = cellCentreWorld(t.level.ending.headlineGate, t.level.cellWorldMetres)
  const near = !t.safe && distance(t.player.at, gate) / t.level.cellWorldMetres <= HOLDS.containStrikeCells + EPSILON
  if (!near) return { ...h, ...walkPoint(t, h.at, home, speed) }
  const moved = withFramed({ ...h, ...walkPoint(t, h.at, t.player.at, speed) }, framedNext(t, h.framed, h.at))
  if (!reaches(t, bigEyes(t, moved.at)) || !open(t) || spelled(t, 'headline', null)) return moved
  if (t.growls && t.resting) return moved
  // R139: unwarned, it stands over you, telling, until its hit may land.
  if (!warned(t, moved)) return told(t, 'headline', moved)
  t.hits.push({ by: 'headline', at: moved.at, cause: { kind: 'headline' }, large: true })
  const { framed: _f, toldAt: _t, toldSeen: _s, ...back } = moved
  return { ...back, at: home }
}

/** The big one's own pace (05 rule 8), a share of it once damaged (05 rule 3, Addendum 15); in contain, the headline's; R220: on the map's night no kind's charge is quicker than `BIG_ONE_NIGHT.pace.strikes`. */
function headlineSpeed(t: Tick): number {
  const own = SPECIES[t.level.bigOne?.species ?? t.level.headline.species].breach.speedWorld
  return (huntsTheNight(t.level) ? Math.min(own, BIG_ONE_NIGHT.pace.strikes) : own) * (t.input.headline.damaged === true ? SAVE.damagedPace : 1)
}

// ---------------------------------------------------------------- movement and sight

/** R154: the spot `metres` ahead of you along your look, or short of what stands in the way. */
function aheadOfYou(t: Tick, metres: number): Vec2 {
  const look = forward(t.player.yaw)
  const hit = raycast(levelColliders(t.level), t.player.at, look, metres, (c) => c.blocksMove)
  const reach = hit === null ? metres : Math.max(0, hit.distance - t.level.geometry.agentRadius)
  return { x: t.player.at.x + look.x * reach, z: t.player.at.z + look.z * reach }
}

/** Whether what stands at `from` has you in view with nothing between: by its own eyes' height where the night has heights (a bare place: a raptor's). */
function sees(t: Tick, from: Vec2 | Pick<Actor, 'at' | 'feet' | 'kind'>): boolean {
  return animalSeesYou(t.level, 'at' in from ? from : { at: from, kind: 'velociraptor' }, t.player)
}

/** The big one's own eyes, high over the ground. */
const bigEyes = (t: Tick, at: Vec2): Pick<Actor, 'at' | 'feet' | 'kind'> => ({ at, ...(t.input.headline.feet === undefined ? {} : { feet: t.input.headline.feet }), kind: t.level.bigOne?.species ?? t.level.headline.species })

/** Whether you are not over the big one's jaws, up where it comes at nobody: it loses you there as it does behind a wall. */
const bigReaches = (t: Tick, at: Vec2): boolean => jawsReach(t.level, bigEyes(t, at), t.player)

/** Whether its feet are near enough yours, up and down, for a bite. */
const nearInHeight = (t: Pick<Tick, 'level' | 'player'>, a: Pick<Actor, 'at' | 'feet'>, metres: number): boolean => t.level.heights === undefined || Math.abs(feetOf(t.level, a) - feetOf(t.level, t.player)) <= metres

/** Whether something higher than its jaws stands between it at `from` and you, a shut gate or a fence: it bites over what is lower, and through nothing (new-2, 19:45). */
function walledOff(t: Tick, a: Actor, from: Vec2): boolean {
  if (t.level.heights === undefined) return false
  const you = t.player.at, gap = distance(from, you), jaws = Math.max(feetOf(t.level, a), feetOf(t.level, t.player)) + JAWS
  if (gap < 0.5) return false
  const under = inATunnel(t.level, t.player), gone = under ? openedBelow(t.level, t.input.rooms) : goneOf(t.input.glass)
  const near = collidersIn(worldOf(t.level).set, { min: { x: Math.min(from.x, you.x), z: Math.min(from.z, you.z) }, max: { x: Math.max(from.x, you.x), z: Math.max(from.z, you.z) } }, (c) => c.blocksMove && !gone.has(c.id) && (!under || c.id.startsWith('below:')) && (c.band === undefined || (c.band.to > jaws && c.band.from < jaws)))
  return near.some((c) => {
    for (let m = 0.1; m < gap - 0.1; m += 0.1) if (signedDistance(c.shape, { x: from.x + ((you.x - from.x) * m) / gap, z: from.z + ((you.z - from.z) * m) / gap }).distance < 0.06) return true
    return false
  })
}
/** How high it bites, metres over its feet. */
const JAWS = 1.3

/** Whether a hunter runs straight in at you: open ground for its body all the way but the last step. True on every night without heights. */
function openTo(t: Pick<Tick, 'level' | 'player'>, a: Actor): boolean {
  if (t.level.heights === undefined) return true
  const you = spotOf(t.level, t.player)
  const gap = distance(a.at, t.player.at)
  if (Math.abs(feetOf(t.level, a) - you.y) > HEIGHTS.bound.most) return false
  if (gap <= 1) return nearInHeight(t, a, HEIGHTS.bite)
  const to = { x: you.x + (a.at.x - you.x) / gap, z: you.z + (a.at.z - you.z) / gap, y: you.y }
  return walksStraight(netOf(t.level), HUNTER(a.kind), spotOf(t.level, a), { ...to, y: floorAt(worldOf(t.level), to, you.y) })
}

/** A place round you that a hunter makes for, brought in to your side of whatever stands between you and it. */
function clearOf(t: Tick, spot: Vec2): Vec2 {
  if (t.level.heights === undefined) return spot
  const gap = distance(spot, t.player.at)
  if (gap <= EPSILON) return spot
  const feet = feetOf(t.level, t.player)
  const { tall, radius } = HEIGHTS.fits.small
  const dir = scale(sub(spot, t.player.at), 1 / gap)
  // On the ground plan: a bank between is walked over, a wall is not.
  const reach = lineReach(t.level, { x: t.player.at.x, z: t.player.at.z, y: feet + HEIGHTS.step + 0.1 }, dir, 0, gap, (c) => !c.id.startsWith('edge:') && c.lets !== 'animal' && inTheWay(c, feet, tall), false)
  return reach >= gap - EPSILON ? spot : add(t.player.at, scale(dir, Math.max(0, reach - radius)))
}

/** Where a leap's tick through the air takes it: over the ground as ever; on a night with heights along what it leapt from, and up or down an edge. */
function leapt(t: Tick, a: Actor, delta: Vec2): Vec2 {
  if (t.level.heights === undefined) return moveCircle(levelColliders(t.level), a.at, delta, t.level.geometry.agentRadius).position
  return moveBody(worldOf(t.level), a.at, feetOf(t.level, a), delta, HEIGHTS.fits.small.radius, HEIGHTS.fits[fitOf(a.kind)].tall, TICK_SECONDS, true, inATunnel(t.level, t.player) ? openedBelow(t.level, t.input.rooms) : undefined).at
}

/** The world yaw that faces from `a` to `b` (forward(yaw) points along it). */
function yawTo(a: Vec2, b: Vec2): number {
  const d = sub(b, a)
  // `+ 0` turns atan2's -0 (due north, d.x === 0) into 0: JSON writes -0 as 0, and state must round-trip.
  return d.x === 0 && d.z === 0 ? 0 : exact.atan2(-d.x, -d.z) + 0
}

function ahead(t: Tick, at: Vec2, facing: number, speed: number): Vec2 {
  const step = speed * TICK_SECONDS
  return moveCircle(levelColliders(t.level), at, { x: -exact.sin(facing) * step, z: -exact.cos(facing) * step }, t.level.geometry.agentRadius).position
}

/** R126 (e): a step or two toward you at LARGE.plantSpeed, LARGE.plantMetres in all, then planted, facing you. */
function plantToward(t: Tick, a: Actor): Actor {
  const done = a.planted ?? 0
  const left = Math.min(LARGE.plantMetres - done, distance(a.at, t.player.at) - REACH.largeMetres - 0.5)
  const facing = yawTo(a.at, t.player.at)
  if (left <= EPSILON) return { ...a, facing, planted: LARGE.plantMetres }
  const step = Math.min(left, LARGE.plantSpeed * TICK_SECONDS)
  const at = moveCircle(levelColliders(t.level), a.at, scale(forward(facing), step), t.level.geometry.agentRadius).position
  const moved = distance(a.at, at)
  return { ...a, at, facing, planted: moved < step / 2 ? LARGE.plantMetres : done + step }
}

function withoutPlanted(a: Actor): Actor {
  const { planted: _, ...rest } = a
  return rest
}

function walkTo(t: Tick, a: Actor, to: Vec2, speed: number): Actor {
  if (t.level.heights !== undefined && huntsBySight(a.kind)) {
    // After you, to the floor of it nearest under yours; else to the ground there.
    const minds = attentionOf(t, a).state !== 'ignoring' || a.mode === 'search'
    const y = minds ? floorAt(worldOf(t.level), to, feetOf(t.level, t.player)) : groundAt(t.level, to)
    const from = spotOf(t.level, a)
    const on = stepToward(t.level, HUNTER(a.kind), from, { x: to.x, z: to.z, y }, speed * TICK_SECONDS, TICK_SECONDS, a.facing)
    return on === null ? a : { ...a, at: { x: on.at.x, z: on.at.z }, facing: yawTo(from, on.aim) }
  }
  const w = walkPoint(t, a.at, to, speed)
  return w ? { ...a, ...w } : a
}

/** R215: where a pair the quiet sent goes home to: its food. */
export const sentHome = (level: BreachLevel, pack: BreachLevel['packs'][number]): Vec2 => pack.at ?? cellCentreWorld(pack.cell, level.cellWorldMetres)

/** R215: farther than an animal finds its way over the nav cells round where it goes (`localNextPoint`). */
const farOver = (t: Tick, from: Vec2, to: Vec2): boolean => distance(from, to) > ANIMAL_WAY.localMetres - t.level.cellWorldMetres

/**
 * R215: one tick of a long walk to `to`, over the level's whole nav grid. By site cells' middles (`nextCellToward`) a pair
 * sent 100 m and more walked at what stood between two of them and stood there (compact, night-step-41's steps: two of
 * four). The fields are built ahead (quiet.ts), so no tick pays for one whole.
 */
function walkOver(t: Tick, a: Actor, to: Vec2): Actor {
  return walkTo(t, a, nextPoint(t.level, fieldTo(t.level, to, 1), a.at, to), speedOf(a.kind))
}

/**
 * One tick's walk toward `to`: straight when nothing blocks the way; otherwise over the level's nav cells round its
 * next goal (`localNextPoint`), that goal being `to` when it is near and else the middle of the next site cell on the
 * shortest route over open cells. The whole nav grid's field costs about 30 ms at 1 m nav cells, too slow for every
 * animal every tick; the site grid has 600 cells. Round twenty-one: walked only by site cells' middles, an animal
 * whose goal shared its cell walked straight into what stood between and stood there all night (cut.seed4).
 *
 * On a night with heights (2026-12-23) by one field all the way: the site cell it was sent to changed as it crossed a cell's edge, and where the way
 * round led back over that edge it stood on it, turning about every tick (turnsBack.test.ts).
 */
function walkPoint(t: Tick, from: Vec2, to: Vec2, speed: number): { at: Vec2; facing: number } | null {
  const gap = distance(from, to)
  if (gap <= EPSILON) return null
  const set = levelColliders(t.level)
  if (t.level.heights !== undefined) return stepOn(t, set, from, wayRound(t.level, from, to), speed)
  const blocked = raycast(set, from, sub(to, from), gap, (c) => c.blocksMove) !== null
  const near = gap <= ANIMAL_WAY.localMetres - t.level.cellWorldMetres
  const goal = !blocked || near ? to : (nextCellToward(t.level, from, to) ?? to)
  return stepOn(t, set, from, blocked ? (localNextPoint(t.level, from, goal) ?? goal) : to, speed)
}

/** One tick's step straight at `next`. */
function stepOn(t: Tick, set: ReturnType<typeof levelColliders>, from: Vec2, next: Vec2, speed: number): { at: Vec2; facing: number } {
  const step = Math.min(speed * TICK_SECONDS, distance(from, next))
  const facing = yawTo(from, next)
  const at = moveCircle(set, from, { x: -exact.sin(facing) * step, z: -exact.cos(facing) * step }, t.level.geometry.agentRadius).position
  return { at, facing }
}

/** Where a body heads for next on its way to `to`: it, where its whole width has a clear way; else down the field to it, the square's round it or the park's. */
function wayRound(level: BreachLevel, from: Vec2, wanted: Vec2): Vec2 {
  if (clearLine(levelNav(level), from, wanted)) return wanted
  // What it cannot get to it goes as near as it can.
  const to = openNear(level, wanted, ANIMAL_WAY.wideMetres, from) ?? wanted
  return (distance(from, to) < ANIMAL_WAY.wideMetres ? localNextPoint(level, from, to) : null) ?? nextPoint(level, fieldTo(level, to, 1), from, to)
}

/** Cells an animal walks around: buildings, held pens, glass tunnels and blocked ground. */
const CLOSED: readonly CellKind[] = ['blocked', 'station', 'strongpoint', 'bunker', 'heldPen', 'glass']

/** The centre of the neighbour of `from`'s cell that starts the shortest open route to `to`'s cell, or null. */
function nextCellToward(level: BreachLevel, from: Vec2, to: Vec2): Vec2 | null {
  const m = level.cellWorldMetres
  const start = cellOfWorld(from, m)
  const goal = cellOfWorld(to, m)
  if (start === null || goal === null || start === goal) return null
  const steps = new Int32Array(level.grid.length).fill(-1)
  steps[goal] = 0
  const queue: number[] = [goal]
  for (let head = 0; head < queue.length && steps[start] === -1; head++) {
    const c = queue[head] as number
    for (const n of siteNeighbours(c)) {
      if (steps[n] !== -1) continue
      const kind = level.grid[n]
      if (n !== start && (kind === undefined || CLOSED.includes(kind))) continue
      steps[n] = (steps[c] as number) + 1
      queue.push(n)
    }
  }
  if (steps[start] === -1) return null
  let best: number | null = null
  for (const n of siteNeighbours(start)) {
    const d = steps[n] as number
    if (d >= 0 && (best === null || d < (steps[best] as number))) best = n
  }
  return best === null ? null : cellCentreWorld(best as SiteCell, m)
}

function siteNeighbours(c: number): number[] {
  const { width, height } = SITE
  const x = c % width
  const out: number[] = []
  if (x > 0) out.push(c - 1)
  if (x < width - 1) out.push(c + 1)
  if (c >= width) out.push(c - width)
  if (c < (height - 1) * width) out.push(c + width)
  return out
}

function reaches(t: Tick, a: Pick<Actor, 'at' | 'feet' | 'kind'>): boolean {
  return !t.safe && distance(a.at, t.player.at) <= REACH.largeMetres + EPSILON && jawsReach(t.level, a, t.player)
}

/**
 * Its head is at one who has nowhere to go. It comes no nearer to him than its own length (shoulder.ts), farther off than `reaches` asks, and until 2026-12-25 a stegosaurus in its stall held him in the
 * corner of it for good: it could not strike, and would not go. After so long before him it strikes, and goes home from it.
 */
function cornered(t: Tick, a: Pick<Actor, 'at' | 'feet' | 'kind' | 'facing' | 'timer'>): boolean {
  const body = bodyOf(a.kind)
  return body !== null && !t.safe && a.timer >= LARGE.cornersSeconds && distance(a.at, t.player.at) <= body.half + body.wide + PLAYER.radius + 0.3 && Math.abs(turnFrom(a.facing, yawTo(a.at, t.player.at))) < 0.4 && jawsReach(t.level, a, t.player) && shutInBy(t.level, a, t.player)
}

/** lane/pack, 2026-12-19: one tick's walk as the animals walk, for the second fight's followers (pack.ts). */
export function walkPointOn(level: BreachLevel, from: Vec2, to: Vec2, speed: number): { at: Vec2; facing: number } | null {
  return walkPoint({ level } as Tick, from, to, speed)
}

/** lane/pack, 2026-12-19 (R162 (2), asked of the rules lane): R139's frame record of a point after this tick (`framedNext`, `inFrame`), for the second fight's followers. */
export function framedAfter(level: BreachLevel, input: AnimalTickInput, framed: Framed | undefined, at: Vec2): Framed | undefined {
  return framedNext({ level, input, player: input.player, safe: underGround(level, input.player) || input.player.inside !== null } as Tick, framed, at)
}
