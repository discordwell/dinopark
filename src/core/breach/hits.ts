/**
 * Unit `breach-core`. 05 rule 3 as the owner ruled it on 2026-12-19 (notes/owner-notes.md, "The guard who saves you"),
 * one state machine: well, hurt, a man's scene, well again.
 *
 * The owner, 2026-12-19: "yes you can take a hit yourself." So a hit that lands on you well hurts you and no man is
 * spent (his side's reading: two states and no bar); after it the striker and its pack cannot land another for
 * YOU_HURT.spellSeconds (the coordinator's, reversible). Hurt mends in a lit station at once or after
 * YOU_HURT.mendQuietSeconds with nothing landing (`mend`).
 *
 * The owner, 2026-12-19: "if a dinosaur is about to claw you to death or eat you there's a sudden gunshot and the guard
 * runs in. The dinosaur turns and jumps on him instead. Both die". So a hit that lands on you hurt is taken by the man
 * who has been with you longest, in one scene in front of you (`guardSaves`), and you are well again; nothing else lands
 * for the scene's seconds (guardScene.ts). A pack hunter dies with him and both bodies stay. The owner, 2026-12-19: "Larger threats are
 * stunned and damaged but not killed." So a large animal or the big one is stunned where it met him and damaged; the
 * man is still lost (his side's reading). With no man left, the hit on you hurt ends the night: it begins again at the
 * door, whole (R129 (2)).
 */
import { stoodStill } from './cableways.ts'
import { stoodAgain } from './train.ts'
import type { Actor, AnimalTickInput, AnimalTickResult, BreachEvent, BreachState, HeadlineState, Hit } from '../../contract/breach.ts'
import type { BreachLevel } from '../../contract/level.ts'
import type { ActorId, MemberId } from '../../contract/ids.ts'
import type { GuardScene } from '../../contract/view.ts'
import { YOU_HURT, PLAYER, SAVE } from '../data/breach.ts'
import { GUARD_SCENE, NIGHT_PRINT, WITNESS } from '../data/look.ts'
import { actorAsset, headlineAsset, GUARD_SCENE_LONGEST, guardDown, guardSceneOf, guardSceneSeconds, saveDownAt, stunDownAt } from '../guardScene.ts'
import { TICK_HZ } from '../data/scale.ts'
import { add, distance, dot, forward, scale, sub, type Vec2 } from '../geom/vec2.ts'
import { moveCircle } from '../geom/move.ts'
import { lineOfSight } from '../geom/ray.ts'
import { levelColliders, levelNav } from '../../level/geometry.ts'
import { tickOf } from '../ids.ts'
import { doorSnapshot } from './start.ts'
import { drawOther, mapNightAtTheDoor } from './mapNight.ts'
import { clearLine } from './way.ts'
import { youSee } from '../ground/sight.ts'
import { netOf, PERSON, walksStraight } from '../ground/ways.ts'
import { floorAt, spotOf, worldOf } from '../ground/world.ts'
import { bigOneNear } from './animals/bigOneNight.ts'
import { knowTheGun } from './animals/learned.ts'
import { packOf } from './animals/spawn.ts'
import { AGAIN } from '../data/prowl.ts'
import { prowlersMind, startMinds } from './animals/prowl.ts'
import { atTheLastThing } from './reached.ts'
import { atTheRoomAgain } from './rooms.ts'
import { freshHands, knowsStill } from './ownHands.ts'
import * as exact from '../geom/exactMath.ts'
import { underGround } from './aloft.ts'

/** What a hit that lands now does (AnimalTickInput.landing): hurts you well, brings a man's scene hurt, else ends the night. */
export const landingNow = (level: Pick<BreachLevel, 'road'>, b: Pick<BreachState, 'hurt' | 'withYou' | 'hits' | 'hands'>): 'hurts' | 'saves' | 'kills' =>
  b.hurt === undefined ? 'hurts' : manNear(level, b) !== undefined ? 'saves' : 'kills'

/**
 * Who is near enough to take it for him now; undefined: nobody. The owner, 2026-12-19: "you shouldn't be losing guard very often". On the night with his own hands they are scattered
 * ("No formation", their radio says), and one is near in each area and by the town; on the roads between the areas nobody is (R372; until then all five went with him from place to
 * place, and whatever he did badly he could do eleven times: in 141 nights nobody had to begin again). One who fell since the place he began again from is alive again, and near.
 */
export const manNear = ({ road }: Pick<BreachLevel, 'road'>, b: Pick<BreachState, 'withYou' | 'hits' | 'hands'>): MemberId | undefined =>
  b.hands !== undefined && ((road !== undefined && road.town === undefined) || b.hits.some((h) => h.takenBy !== 'player' && h.downAt !== undefined && (h.tick as number) >= 0 && !b.withYou.includes(h.takenBy))) ? undefined : b.withYou[0]

const ticks = (seconds: number): number => Math.round(seconds * TICK_HZ)

/** 05 rule 3: the hit that lands this tick (the animals land one a tick at most), as the state machine takes it. */
export function resolveHits(state: BreachState, level: BreachLevel, hits: AnimalTickResult['hits']): { readonly state: BreachState; readonly events: readonly BreachEvent[] } {
  const landing = hits[0]
  if (landing === undefined) return { state, events: [] }
  const b = state
  const striker = landing.by === 'headline' ? undefined : b.actors[landing.by]
  // Well: it hurts you, and the striker and its pack hold off a spell.
  if (b.hurt === undefined) {
    const spell = { by: landing.by, pack: striker?.pack ?? null, until: tickOf(b.tick + ticks(YOU_HURT.spellSeconds)) }
    // R191 (4): under the map's night the pack that hurt you goes back to its food (YOU_HURT.packLetsBeSeconds).
    const lets = level.way !== undefined && YOU_HURT.packLetsBeSeconds > 0
    const actors = striker?.pack != null ? b.actors.map((a) => (lets && a.pack === striker.pack ? letsBe(a, YOU_HURT.packLetsBeSeconds * (knowTheGun(b) ? YOU_HURT.learnedShare : level.prowl?.open !== undefined && b.hands?.hurtOne === true ? AGAIN.letsBe : 1)) : a.id === striker.id ? recoil(level, b, a) : a)) : b.actors
    // R181 (3): the first hurt of the save is named once; R182 (6): each hurt says whether the map was up (under the map's
    // night lane/way's stepMapNight says it, from the key held).
    const first = b.hurtTold === undefined
    const mapUp = b.mapNight === undefined && (b.map?.raisedSeconds ?? 0) > 0
    const hurt: BreachEvent = { kind: 'hurt', by: landing.by, at: landing.at, ...(first ? { first: true as const } : {}), ...(mapUp ? { mapUp: true as const } : {}) }
    return { state: { ...b, actors, hurt: { at: b.tick, by: landing.by }, spell, ...(first ? { hurtTold: b.tick } : {}) }, events: [hurt, ...givenUp(b.actors, actors, landing.by)] }
  }
  const member = manNear(level, b)
  if (member === undefined) {
    // R129 (2): hurt, with nobody with you: it lands on you; the caller begins the night again.
    const hit: Hit = { ...(b.player.feet ? { feet: b.player.feet } : {}), tick: b.tick, cause: landing.cause, takenBy: 'player', died: true, by: landing.by }
    return { state: { ...b, hits: [...b.hits, hit] }, events: [{ kind: 'hit', hit, by: landing.by, at: landing.at, you: { at: b.player.at, yaw: b.player.yaw, ...(b.player.jeep === undefined ? {} : { jeep: b.player.jeep.id }) } }] }
  }
  // Hurt, with a man: his scene, and you are well again; with hands of your own you are as hurt as you were (R372).
  const large = landing.large
  const ground = groundOf(level, b)
  const from = sideOf(ground, large)
  const fell = fellAt(level, b, landing.at, large, from)
  // Edited by the actors lane, round twelve, step 3 (one clock, one place): the scene this save plays (guardScene.ts, as the
  // view and the ear choose it) gives its seconds until both are down and its length, and where a stunned one lies.
  const stun = large ? { stunSeconds: GUARD_SCENE.stunSeconds } : {}
  const asset = landing.by === 'headline' ? headlineAsset(level) : striker && actorAsset(striker)
  const scene = asset === undefined ? null : guardSceneOf({ member, from, clear: ground, ...stun }, asset)
  const downInSeconds = scene === null ? GUARD_SCENE_LONGEST - WITNESS.outSeconds : guardDown(scene)
  // Round twenty (actors' 13:58Z (1)): a pack hunter's scene lays him and the animal where it leaves them (saveDownAt),
  // following your eye until GUARD_SCENE.followSeconds as the scene does (`followScene`), so nothing jumps when the
  // night is drawn without the scene.
  const played = scene?.kind === 'pack' ? { clip: scene.clip, mirror: scene.mirror, hunter: scene.hunter } : undefined
  const laid = played === undefined ? null : saveDownAt({ kind: 'pack', fits: true, ...played }, b.player.at, b.player.yaw)
  const lay = laid === null ? fell : { at: laid.man.at, yaw: laid.man.facing }
  const hit: Hit = { ...(b.player.feet ? { feet: b.player.feet } : {}), tick: b.tick, cause: landing.cause, takenBy: member, died: true, by: landing.by, fell: lay, downAt: tickOf(b.tick + ticks(downInSeconds)), ...(played === undefined ? {} : { scene: played }) }
  const save: BreachEvent = {
    kind: 'guardSaves',
    member,
    ...(b.hands === undefined ? {} : { hurtStill: true as const }),
    by: landing.by,
    at: lay.at,
    from,
    shotFrom: shotFromOf(b, fell.at, from),
    clear: ground,
    downInSeconds,
    sceneSeconds: guardSceneSeconds(scene),
    ...stun,
    striker: { at: landing.at, bearingDegrees: bearingOff(b.player.at, b.player.yaw, landing.at) },
  }
  const lies = scene?.kind === 'stun' ? liesAt(level, b, scene) : null
  const { hurt: _well, spell: _spent, ...well } = b
  const actors = striker === undefined ? b.actors : b.actors.map((a) => (a.id === striker.id ? (large ? stunned(a, lies) : diesWith(level, b, a, fell.at, from, guardSceneSeconds(scene), laid?.animal ?? null)) : striker.pack !== null && a.pack === striker.pack && level.way !== undefined ? letsBe(a, SAVE.packLetsBeSeconds * (knowTheGun(b) ? YOU_HURT.learnedShare : 1)) : a))
  return {
    state: {
      ...well,
      // R372: his man took this one for him; the wound he had is on his arm still, with nothing about it.
      ...(b.hands === undefined ? {} : { hurt: { ...b.hurt, at: b.tick } }),
      actors,
      headline: landing.by === 'headline' ? stunnedHeadline(b.headline, b.tick, lies) : b.headline,
      hits: [...b.hits, hit],
      withYou: b.withYou.filter((m) => m !== member),
      dead: [...b.dead, member],
      // 05 rule 3: the next raptor gives longer.
      longerWindow: true,
    },
    events: [{ kind: 'hit', hit, by: landing.by, at: landing.at, you: { at: b.player.at, yaw: b.player.yaw } }, save, ...givenUp(b.actors, actors, landing.by)],
  }
}

/** A growl standing on one that now gives you up (`letsBe`) ends with no bite of its own: `strikeOff` (sound's 00:11Z). */
function givenUp(was: readonly Actor[], now: readonly Actor[], by: ActorId | 'headline'): BreachEvent[] {
  return now.flatMap((a, i) => (a.id !== by && was[i]?.toldAt !== undefined && a.toldAt === undefined && a.mode === 'feeding' && a.standoff !== undefined && a.standoff < 0 ? [{ kind: 'strikeOff' as const, by: a.id, at: a.at }] : []))
}

/**
 * Round twenty (actors' 13:58Z (1)): while a pack hunter's man's scene still follows your eye (GUARD_SCENE.followSeconds
 * from the hit), the rules lay him (`Hit.fell`) and the striker where it will leave them from where you stand and look
 * now (guardScene.ts saveDownAt); after, they lie as last laid.
 */
export function followScene(b: BreachState): BreachState {
  const i = b.hits.findLastIndex((h) => h.scene !== undefined)
  const hit = b.hits[i]
  if (hit?.scene === undefined || b.tick - hit.tick > ticks(GUARD_SCENE.followSeconds) || b.tick === hit.tick) return b
  const laid = saveDownAt({ kind: 'pack', fits: true, ...hit.scene }, b.player.at, b.player.yaw)
  const hits = b.hits.map((h, j) => (j === i ? { ...h, fell: { at: laid.man.at, yaw: laid.man.facing } } : h))
  const actors = typeof hit.by === 'number' ? b.actors.map((a) => (a.id === hit.by ? { ...a, at: laid.animal.at, facing: laid.animal.facing } : a)) : b.actors
  return { ...b, hits, actors }
}

/**
 * 05 rule 3, Addendum 15: hurt mends in a lit station (no sooner than YOU_HURT.leastSeconds after it), or after YOU_HURT.mendQuietSeconds with nothing landing (a
 * hit landing on you hurt is a man's scene or the night's end, so nothing has landed since `hurt.at`). `inLitStation`:
 * you stand in a station that is lit. Round nineteen (YOU_HURT.mendQuietFromMinded): `minded`, an animal minds you this
 * tick; the quiet counts from the last such tick.
 */
export function mend(b: BreachState, inLitStation: boolean, minded = false): { readonly state: BreachState; readonly events: readonly BreachEvent[] } {
  if (b.hurt === undefined) return { state: b, events: [] }
  const hurt = minded && YOU_HURT.mendQuietFromMinded ? { ...b.hurt, mindedAt: b.tick } : b.hurt
  const quietFrom = hurt.mindedAt ?? hurt.at
  // Round twenty-four: no sooner than YOU_HURT.leastSeconds after the hurt, so the screen shows it.
  const why = b.tick - hurt.at < ticks(YOU_HURT.leastSeconds) ? null : inLitStation ? 'station' : b.tick - quietFrom >= ticks(YOU_HURT.mendQuietSeconds) ? 'quiet' : null
  // R372: with hands of his own it lasts until he has seen to it (aid.ts): by itself it mended at some gates, at some huts, once on an open path, and he "never knew how my bandage worked" (far-5).
  if (why === 'quiet' && b.hands !== undefined) return { state: { ...b, hurt }, events: [] }
  if (why === null) return { state: hurt === b.hurt ? b : { ...b, hurt }, events: [] }
  const { hurt: _mended, ...well } = b
  return { state: well, events: [{ kind: 'mended', why }] }
}

/** Round nineteen (YOU_HURT.mendQuietFromMinded): an animal minds you, coming at you or awake to you; or the big one calls or strikes. */
export function mindedNow(b: Pick<BreachState, 'actors' | 'attention' | 'headline' | 'player' | 'prowl'>): boolean {
  if (bigOneNear(b) || prowlersMind(b)) return true
  return b.actors.some((a) => a.mode !== 'dead' && (MINDING.includes(a.mode) || (b.attention[a.id] !== undefined && b.attention[a.id]!.state !== 'ignoring')))
}

/** The modes of an animal coming at you (animals/step.ts ATTACKING). */
const MINDING: readonly Actor['mode'][] = ['stalk', 'crouch', 'leap', 'alert', 'charge', 'swing']

/** The spell a hurting hit leaves, while it lasts (AnimalTickInput.spell). */
export const spellNow = (b: Pick<BreachState, 'spell' | 'tick'>): BreachState['spell'] =>
  b.spell !== undefined && b.tick < b.spell.until ? b.spell : undefined

/** A pack hunter that hurt you springs back YOU_HURT.recoilMetres from you and comes again: a new stalk, a new window. */
function recoil(level: BreachLevel, b: BreachState, a: Actor): Actor {
  const out = sub(a.at, b.player.at)
  const gap = exact.hypot2(out.x, out.z)
  const dir = gap > 0 ? scale(out, 1 / gap) : forward(b.player.yaw)
  const at = moveCircle(levelColliders(level), a.at, scale(dir, YOU_HURT.recoilMetres), level.geometry.agentRadius).position
  const { toldAt: _told, ...rest } = a
  return { ...rest, at, mode: 'stalk', timer: 0, facing: exact.atan2(-(b.player.at.x - at.x), -(b.player.at.z - at.z)), struck: true }
}

/**
 * The owner, 2026-12-19: "The dinosaur turns and jumps on him instead. Both die". The pack hunter lies where the scene
 * puts it (SAVE.raptorBody: beyond where he falls, to the side he came from), facing him, and drops as the scene ends.
 */
function diesWith(level: BreachLevel, b: BreachState, a: Actor, fell: Vec2, from: 'left' | 'right' | 'behind', sceneSeconds: number, laid: Lies | null): Actor {
  if (laid !== null) return { ...a, at: laid.at, facing: laid.facing, mode: 'feeding', timer: 0, busy: { seconds: sceneSeconds, dies: true } }
  const out = sub(fell, b.player.at)
  const gap = exact.hypot2(out.x, out.z)
  const dir = gap > 0 ? scale(out, 1 / gap) : forward(b.player.yaw)
  const side = from === 'right' ? 1 : -1
  const step = add(scale(dir, SAVE.raptorBody.beyond), scale(rightOf(dir), side * SAVE.raptorBody.aside))
  const at = moveCircle(levelColliders(level), fell, step, level.geometry.agentRadius).position
  const back = sub(fell, at)
  return { ...a, at, facing: exact.atan2(-back.x, -back.z), mode: 'feeding', timer: 0, busy: { seconds: sceneSeconds, dies: true } }
}

/**
 * YOU_HURT.packLetsBeSeconds, SAVE.packLetsBeSeconds: a pack gives you up as a stand-off run out does (FODDER.standoffSeconds)
 * and goes back to its food for `seconds`.
 */
export function letsBe(a: Actor, seconds: number): Actor {
  if (a.mode === 'dead' || a.busy !== undefined || seconds <= 0) return a
  const { toldAt: _t, toldSeen: _s, heldSince: _h, waits: _w, shown: _v, ...rest } = a
  return { ...rest, mode: 'feeding', timer: 0, standoff: -seconds }
}

/**
 * The owner, 2026-12-19: "Larger threats are stunned and damaged but not killed." Down where his scene lays it (`lies`,
 * round twelve: it rises where it fell), then it rises, damaged.
 */
function stunned(a: Actor, lies: Lies | null): Actor {
  return { ...a, ...(lies ?? {}), mode: 'stunned', timer: GUARD_SCENE.stunSeconds + GUARD_SCENE.riseSeconds, damaged: true }
}

function stunnedHeadline(h: HeadlineState, tick: Hit['tick'], lies: Lies | null): HeadlineState {
  const { goal: _g, hits: _h, framed: _f, toldAt: _t, ...rest } = h
  // r93: on the contain walk it stays the contain's, lying stunned where it met him and then back to its gate.
  return { ...rest, ...(lies ?? {}), phase: h.phase === 'contain' ? 'contain' : 'away', unseenFor: 0, until: tickOf(tick + ticks(GUARD_SCENE.stunSeconds + GUARD_SCENE.riseSeconds)), stunned: true, damaged: true }
}

type Lies = { readonly at: Vec2; readonly facing: number }

/** Round twelve, step 3: where a large animal's scene lays it (guardScene.ts stunDownAt), short of anything solid. */
function liesAt(level: BreachLevel, b: BreachState, scene: Extract<GuardScene, { kind: 'stun' }>): Lies {
  const down = stunDownAt(b.player.at, b.player.yaw, scene.species, scene.mirror)
  const at = moveCircle(levelColliders(level), b.player.at, sub(down.at, b.player.at), level.geometry.agentRadius).position
  return { at, facing: down.facing }
}

/** Degrees of `at` off the look from `eye` along `yaw` (Three's camera: yaw 0 looks along -Z), negative to the left. */
function bearingOff(eye: Vec2, yaw: number, at: Vec2): number {
  const dx = at.x - eye.x
  const dz = at.z - eye.z
  const ahead = -exact.sin(yaw) * dx - exact.cos(yaw) * dz
  const right = exact.cos(yaw) * dx - exact.sin(yaw) * dz
  return (exact.atan2(right, ahead) * 180) / Math.PI
}

/** Right of a heading on the ground (Three's camera: yaw 0 looks along -Z, +X on the right). */
const rightOf = (dir: Vec2): Vec2 => ({ x: -dir.z, z: dir.x })

/** Metres open from where you stand, to SAVE.clearCapMetres, each way as you look (05 rule 3: the staging chooses by the ground). */
function groundOf(level: BreachLevel, b: BreachState): { readonly left: number; readonly right: number; readonly ahead: number; readonly behind: number } {
  const you = b.player.at
  const from = spotOf(level, b.player)
  const free = level.heights === undefined
    ? (to: Vec2): boolean => clearLine(levelNav(level), you, to)
    : (to: Vec2): boolean => walksStraight(netOf(level), PERSON, from, { x: to.x, z: to.z, y: floorAt(worldOf(level), to, from.y) })
  const ahead = forward(b.player.yaw)
  const right = rightOf(ahead)
  const open = (dir: Vec2): number => {
    let m = 0
    while (m < SAVE.clearCapMetres && free(add(you, scale(dir, m + SAVE.clearStepMetres)))) m += SAVE.clearStepMetres
    return m
  }
  return { left: open(scale(right, -1)), right: open(right), ahead: open(ahead), behind: open(scale(ahead, -1)) }
}

/**
 * Where the man comes from, by what the ground allows (actors 02:20Z): left or right when SAVE.runMetres is open to that
 * side, behind when SAVE.behind is. Round sixteen (stranger P: "I never saw him come in, only his body after"; actors'
 * round twelve, 07:05Z: the scene comes in from the player's right wherever the right is open, from the left only when it
 * is not, past the shoulder only when neither side is): the right, then the left, and behind last, so he is seen coming
 * whenever the ground lets him be. A large animal's man comes from a side (his run is the long one). Nothing open: the
 * left, the frame's.
 */
function sideOf(ground: ReturnType<typeof groundOf>, large: boolean): 'left' | 'right' | 'behind' {
  const open = (['right', 'left', 'behind'] as const).filter((s) =>
    s === 'behind' ? !large && ground.behind >= SAVE.behind.back && ground.left >= SAVE.behind.left : ground[s] >= SAVE.runMetres - SAVE.nearerMetres,
  )
  return open[0] ?? 'left'
}

/** Where he fires from as the scene begins (actors 02:20Z): SAVE.runMetres to his side of where he falls and SAVE.nearerMetres nearer you; behind, past your left shoulder. */
function shotFromOf(b: BreachState, fell: Vec2, from: 'left' | 'right' | 'behind'): Vec2 {
  const ahead = forward(b.player.yaw)
  const right = rightOf(ahead)
  if (from === 'behind') return add(b.player.at, add(scale(ahead, -SAVE.behind.back), scale(right, -SAVE.behind.left)))
  return add(fell, add(scale(right, (from === 'right' ? 1 : -1) * SAVE.runMetres), scale(ahead, -SAVE.nearerMetres)))
}

/**
 * Where he falls: a pack hunter's scene SAVE.stepInMetres from you toward what struck, short of anything solid; a large
 * animal's SAVE.large ahead of you and to the side he came from (its head is on you, its body beyond). Facing back to
 * where you stood.
 */
function fellAt(level: BreachLevel, b: BreachState, by: Vec2, large: boolean, from: 'left' | 'right' | 'behind'): { readonly at: Vec2; readonly yaw: number } {
  const you = b.player.at
  const gap = distance(you, by)
  const dir = !large && gap > 0 ? scale(sub(by, you), 1 / gap) : forward(b.player.yaw)
  const step = large ? add(scale(dir, SAVE.large.ahead), scale(rightOf(dir), (from === 'right' ? 1 : -1) * SAVE.large.aside)) : scale(dir, Math.min(SAVE.stepInMetres, gap))
  const at = moveCircle(levelColliders(level), you, inTheFrame(step, b.player.yaw), PLAYER.radius).position
  const back = sub(you, at)
  return { at, yaw: exact.atan2(-back.x, -back.z) }
}

/** R160: a step from you turned in toward your look (`yaw`) until it is at most SAVE.fallInFrameDegrees off it. */
function inTheFrame(step: Vec2, yaw: number): Vec2 {
  const ahead = forward(yaw)
  const off = exact.atan2(dot(step, rightOf(ahead)), dot(step, ahead))
  const most = (SAVE.fallInFrameDegrees * Math.PI) / 180
  if (Math.abs(off) <= most) return step
  const turn = Math.sign(off) * most
  const len = exact.hypot2(step.x, step.z)
  return add(scale(ahead, exact.cos(turn) * len), scale(rightOf(ahead), exact.sin(turn) * len))
}

/**
 * Round sixteen: whether a man lost to you is down yet, seen dead (`Hit.downAt`); a man lost before it is. R160: and his
 * body has stood in your frame since he went down (`Hit.seenAt`, `seeTheFallen`).
 */
export function seenDown(b: Pick<BreachState, 'hits' | 'tick'>, member: MemberId): boolean {
  const hit = b.hits.findLast((h) => h.takenBy === member)
  if (hit?.downAt === undefined) return true
  return b.tick >= hit.downAt && (hit.fell === undefined || hit.seenAt !== undefined)
}

/**
 * R160: each man down (`Hit.downAt` passed) and not yet seen so is seen now if his body stands in your frame (within half
 * NIGHT_PRINT's field of your look, nothing between, you not in a refuge): his death is shown from this tick, not before.
 */
export function seeTheFallen(b: BreachState, level: BreachLevel): BreachState {
  const p = b.player
  if (p.inside !== null || underGround(level, p)) return b
  const half = (NIGHT_PRINT.fovDegrees * Math.PI) / 360
  const look = forward(p.yaw)
  const inFrame = (at: Vec2): boolean => {
    const to = sub(at, p.at)
    if (exact.hypot2(to.x, to.z) <= 1e-9) return true
    return Math.abs(exact.atan2(dot(to, rightOf(look)), dot(to, look))) <= half + 1e-9 && (level.heights === undefined ? lineOfSight(levelColliders(level), p.at, at) : youSee(level, p, { at }, 0.4))
  }
  let changed = false
  const hits = b.hits.map((h) => {
    if (h.downAt === undefined || h.fell === undefined || h.seenAt !== undefined || b.tick < h.downAt || !inFrame(h.fell.at)) return h
    changed = true
    return { ...h, seenAt: b.tick }
  })
  return changed ? { ...b, hits } : b
}

/** 05 rule 3: a man's scene began within the longest scene's seconds (guardScene.ts) before `tick`: nothing lands on you then. */
export function shielded(b: Pick<BreachState, 'hits' | 'tick'>): boolean {
  const last = b.hits.findLast((h) => h.takenBy !== 'player')
  return last !== undefined && b.tick - last.tick < ticks(GUARD_SCENE_LONGEST)
}

/** R182 (1), rule 7: the tick the last bite landed (your hurt, or a hit on a man or on you), for AnimalTickInput.lastBite. */
export function lastBiteOf(b: Pick<BreachState, 'hurt' | 'hits'>): { readonly lastBite?: BreachState['tick'] } {
  const hit = b.hits.at(-1)?.tick
  const hurt = b.hurt?.at
  const last = hit === undefined ? hurt : hurt === undefined ? hit : hurt > hit ? hurt : hit
  return last === undefined ? {} : { lastBite: last }
}

/**
 * Round twenty (actors' 14:38Z): while a man's scene plays (`shielded`), where he is and the striker's pack, for the
 * animals to give way (AnimalTickInput.scene).
 */
export function sceneOf(b: Pick<BreachState, 'hits' | 'tick' | 'actors'>): { readonly scene?: NonNullable<AnimalTickInput['scene']> } {
  const last = b.hits.findLast((h) => h.takenBy !== 'player')
  if (last?.fell === undefined || !shielded(b)) return {}
  const striker = typeof last.by === 'number' ? b.actors[last.by] : undefined
  return { scene: { man: last.fell.at, pack: striker?.pack ?? null } }
}

/** Whether a hit list ends in the player's death. */
export const playerDied = (before: BreachState, after: BreachState): boolean =>
  after.hits.slice(before.hits.length).some((h) => h.takenBy === 'player')

/**
 * R129 (2), R131: the night lost begins again at the door as it was when the map was taken (`cut`): the
 * detail, the racks, the animals. What runs on: the relays pulled (R131), a rifle once held with its first
 * load (R131 (3)), the clock, the hit log (the card's), the headline's list of strikes, the map's notes
 * (what you know). R30: the door's grace again. R436: or nearer, at the last thing he came to.
 */
export function nightLost(died: BreachState, level: BreachLevel): BreachState {
  const { reached: _reached, ...door } = atTheDoorAgain(died, level), again = hadItsFill(died, atTheLastThing(died, level, door) ?? door)
  // The gun in his hand is the one that has rounds, if either has (2027-01-01: one woke with the empty rifle in his hand and six in the revolver slung behind it, and believed himself without a round for 484 seconds).
  return { ...(again.armed ? (drawOther(again, []) ?? again) : again), reloads: died.reloads + 1, lostNights: [...(died.lostNights ?? []), died.tick], wokeAt: died.tick }
}

/**
 * R431: from the second time he falls on one ground on, the pair that had him lets him be for a while. All of it is back as it was each time, and he with it: with an empty gun the same two bit him after forty-five
 * seconds and had him after fifty more, seventeen times over (a scripted night on island 29, 2026-12-28).
 */
function hadItsFill(died: BreachState, again: BreachState): BreachState {
  // A tick below nothing is of a leg before this one (journey/legs.ts `stepInto`).
  const last = died.hits.findLast((h) => h.takenBy === 'player'), by = typeof last?.by === 'number' ? died.actors[last.by] : undefined, pack = by === undefined ? null : packOf(by)
  if (pack === null || !(died.lostNights ?? []).some((t) => t >= 0) || died.prowl?.some((m) => m.about !== undefined) !== true) return again
  return { ...again, actors: again.actors.map((a) => (a.pack === pack ? letsBe(a, AGAIN.fillSeconds) : a)) }
}

/**
 * 05 step 4 (no saves): the night begun again at the door, whole, at `b`'s tick, as a lost night begins
 * it, but counting no loss: what a night left in the browser comes back as (src/core/save.ts).
 */
export function atTheDoorAgain(b: BreachState, level: BreachLevel): BreachState {
  // home/rooms (R236; 09 rule 8): with a keeper room reached, the night begins again there.
  const room = atTheRoomAgain(b, level)
  if (room !== null) return room
  const { arrived } = b
  const cut = arrived !== undefined ? arrived.snapshot : b.cut === undefined ? b.save.snapshot : doorSnapshot(level, b.cut.player, b.cut.tick, b.hits)
  // R135 (2): the night begun again keeps nobody's trail (a save, which begins it again, neither).
  // 05 rule 3: at the door again you are well.
  const { containFrom: _from, containFailed: _failed, longerWindow: _longer, shotTrail: _trail, horn: _horn, hurt: _hurt, spell: _spell, racksSeen: _seen, ...rest } = b
  return {
    ...rest,
    ...cut,
    // R131 (2026-12-18): what was pulled stays pulled (a job's socket stays filled, its place crossed on the
    // map); a pull left part-way is as at the door, and a horn still calling falls silent. The rifle is the door's, with its door load (R131 (3)).
    relaysOn: b.relaysOn,
    relayProgress: b.relayProgress.map((s, id) => (b.relaysOn[id] ? s : (cut.relayProgress[id] ?? 0))),
    tick: b.tick,
    save: { at: 'door', snapshot: cut },
    phase: 'crossing',
    holding: null,
    // 05 rule 8: the big one is home again; after the siren it stays deaf to horns there.
    headline: b.headline.siren === true ? { ...cut.headline, siren: true } : cut.headline,
    party: [],
    trail: [],
    map: b.map === null ? null : { ...b.map, raisedSeconds: 0, circle: null },
    doorSince: b.tick,
    ...(b.cables === undefined ? {} : { cables: stoodStill(level, b.cables, b.tick) }),
    ...(b.coasters === undefined ? {} : { coasters: stoodAgain(b.coasters, b.tick) }),
    // lane/way: under the map's night, the door's pistol again and tight bearings (absent on today's night).
    ...(b.mapNight === undefined ? {} : { mapNight: arrived === undefined ? mapNightAtTheDoor(b.mapNight, b.tick) : { ...mapNightAtTheDoor(b.mapNight, b.tick), gun: arrived.gun, ...(arrived.holstered === undefined ? {} : { holstered: arrived.holstered }) } }),
    // R231: every pair on its round again.
    ...(level.prowl === undefined ? {} : { prowl: startMinds(level, b.tick, b.prowl) }),
    // lane/no-screen (R238): and the revolver whole, six in it, the coat empty and the night's loose rounds where they lay.
    ...(b.hands === undefined ? {} : { hands: knowsStill(b.hands, arrived?.hands ?? freshHands()) }),
  }
}


