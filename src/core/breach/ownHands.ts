/**
 * lane/no-screen, 2026-12-22 (R237, R238): your own two hands under the night with no screen (`BreachState.hands`): the
 * revolver's six chambers, raising and lowering, the hammer, the pull, the kick, the cylinder looked into and loaded, the guns
 * changing hands, and where a round goes. The owner, 2026-12-22: "Yes this means you have to count bullets. I'm inclined to say
 * that your pistol is a dirty harry magnum revolver."
 *
 * One tick is `stepOwnHands`, in the place of the tick's own shooting (src/core/acts/breach.ts). `BreachState.rounds` stays the
 * rounds in the gun in hand and `MapNight.holstered.rounds` the other's, for every rule and tool that counts them; the revolver's
 * live chambers are always as many.
 */
import type { BreachState, FirstPersonInput, PlayerState } from '../../contract/breach.ts'
import type { BreachAct, GameEvent } from '../../contract/game.ts'
import type { BreachLevel } from '../../contract/level.ts'
import type { Chamber, HandsState, LooseRounds } from '../../contract/ownHands.ts'
import type { Gun } from '../../contract/way.ts'
import { AMMO, JOB } from '../data/breach.ts'
import { TRUCE } from '../data/animals.ts'
import { CHECKPOINT } from '../data/mapNight.ts'
import { AIM, BINDING, FILLS, LEVER_FIGHTS, LOOK_IN, LOOSE, REVOLVER, SWAP, TAKING_UP, takingUpSeconds, tookFor } from '../data/ownHands.ts'
import { TICK_HZ, TICK_SECONDS } from '../data/scale.ts'
import * as exact from '../geom/exactMath.ts'
import { heartUp } from './aid.ts'
import { heavinessOf } from './breath.ts'
import { layLooseRounds } from './looseRounds.ts'
import { wrapAngle } from './player.ts'
import { triedAs } from './locked.ts'
import { aidAt } from './power.ts'
import { TREATS } from '../data/unasked.ts'
import { usableOf } from './usable.ts'

const ticks = (seconds: number): number => Math.round(seconds * TICK_HZ)
const liveIn = (chambers: readonly Chamber[]): number => chambers.filter((c) => c === 'live').length

/** The hands as they take the revolver at the guard post: six in it, none loose, nothing taken. */
export function freshHands(): HandsState {
  return {
    chambers: Array.from({ length: REVOLVER.chambers }, (): Chamber => 'live'),
    turned: 0, loose: 0, raised: 0, steady: 0, hammer: 0, stir: 0, kick: { yaw: 0, pitch: 0 }, open: 0, looked: 0, taken: [],
  }
}

/**
 * The night with no screen, a part of the night's face (`withFace`, nightFace.ts), on the map's night only: its
 * hands, its loose rounds, and the revolver's six as the night's first load. The plain address never calls it.
 */
export function withNoScreen(act: BreachAct): BreachAct {
  if (act.level.way === undefined) return act
  const level: BreachLevel = { ...act.level, loose: layLooseRounds(act.level), start: { ...act.level.start, rounds: REVOLVER.chambers } }
  return { ...act, level, breach: { ...act.breach, hands: freshHands() } }
}

/** The guard post's scene by this night's clock (CHECKPOINT): with hands of your own it is longer by the loading of the revolver (R271). */
export function guardPostTimes(b: Pick<BreachState, 'hands'>): { readonly pistolAt: number; readonly mapAt: number; readonly seconds: number; readonly loads: number } {
  const loads = b.hands === undefined || !TAKING_UP.on ? 0 : takingUpSeconds
  const more = loads === 0 ? 0 : loads - CHECKPOINT.freeAfterSeconds
  return { pistolAt: CHECKPOINT.pistolAt, mapAt: CHECKPOINT.mapAt + more, seconds: CHECKPOINT.seconds + more, loads }
}

/** The rounds in each gun: the revolver's and the rifle's, null while the rifle is not found. */
export function gunRounds(b: Pick<BreachState, 'rounds' | 'mapNight'>): { readonly revolver: number; readonly rifle: number | null } {
  const other = b.mapNight?.holstered
  return b.mapNight?.gun === 'pistol' ? { revolver: b.rounds, rifle: other?.rounds ?? null } : { revolver: other?.rounds ?? 0, rifle: b.rounds }
}

/** The rounds the hand gun holds: the revolver's six, or `other` on any other night. */
export const handGunHolds = (b: Pick<BreachState, 'hands'>, other: number): number => (b.hands === undefined ? other : REVOLVER.chambers)

/** How far a shot is heard, site cells: the revolver's farther than the rifle's (TRUCE.noise.shot). */
export const shotCells = (b: Pick<BreachState, 'hands' | 'mapNight'>): number =>
  b.hands !== undefined && b.mapNight?.gun === 'pistol' ? REVOLVER.heardCells : TRUCE.noise.shot.cells

// ---------------------------------------------------------------- where it points

/** A number in [0, 1) from three integers, the same every time (no state, no clock). */
function unit(a: number, b: number, salt: number): number {
  let h = Math.imul(a ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul(b + salt * 0x27d4eb2f, 0xc2b2ae35)
  h = Math.imul(h ^ (h >>> 16), 0x7feb352d)
  h = Math.imul(h ^ (h >>> 15), 0x846ca68b)
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296
}

const gunOf = (b: Pick<BreachState, 'mapNight'>): Gun => b.mapNight?.gun ?? 'rifle'

/**
 * Where the gun points off the middle of the look now, radians, yaw left and pitch up: the sway (crouched steadier; walking, hurt
 * and breathless worse), the drag of a double-action pull, and what is left of the kick. At the eye the round goes there and the
 * picture draws the sights there: the sights are the sight.
 */
export function aimOf(b: Pick<BreachState, 'hands' | 'mapNight' | 'player' | 'tick' | 'hurt'>): { readonly yaw: number; readonly pitch: number } {
  const h = b.hands
  if (h === undefined) return { yaw: 0, pitch: 0 }
  const S = AIM.sway
  const heavy = heavinessOf(b.player.sprintLeft)
  const times = (b.player.stance === 'crouch' ? S.crouched : 1) * (1 + (S.walking - 1) * h.stir) * (b.hurt === undefined ? 1 : S.hurt) * (1 + (S.breathless - 1) * heavy)
  const amp = S[gunOf(b)] * times
  const t = b.tick / TICK_HZ
  const turn = 2 * Math.PI
  const across = exact.sin(turn * AIM.swayHz.across * t) * 0.7 + exact.sin(turn * AIM.swayHz.across * 2.7 * t + 1.3) * 0.3
  const up = exact.sin(turn * AIM.swayHz.up * t + 0.8) * 0.7 + exact.sin(turn * AIM.swayHz.up * 2.3 * t) * 0.3
  const pulled = h.pull === undefined ? 0 : Math.min(1, h.pull / ticks(REVOLVER.pullSeconds))
  return { yaw: amp * across + AIM.drag.left * pulled + h.kick.yaw, pitch: amp * up - AIM.drag.down * pulled + h.kick.pitch }
}

/** The line a round takes now: your look turned by where the gun points; from the hip, a guess of its own (AIM.hip) drawn from the night's seed and the tick. */
export function lineOf(seed: number, b: Pick<BreachState, 'hands' | 'mapNight' | 'player' | 'tick' | 'hurt'>): { readonly yaw: number; readonly pitch: number; readonly atEye: boolean } {
  const h = b.hands!
  const at = aimOf(b)
  const atEye = h.raised >= AIM.atEye
  if (atEye) return { yaw: b.player.yaw + at.yaw, pitch: b.player.pitch + at.pitch, atEye }
  const H = AIM.hip[gunOf(b)]
  // Two draws a side, so the middle is likelier than the edge.
  const off = (salt: number): number => unit(seed, b.tick, salt) + unit(seed, b.tick, salt + 1) - 1
  const k = 1 - h.raised * 0.5
  return { yaw: b.player.yaw + h.kick.yaw + off(11) * H.across * k, pitch: b.player.pitch + h.kick.pitch + off(21) * H.up * k, atEye }
}

// ---------------------------------------------------------------- one tick

/** What the tick around the hands knows and they do not. */
export interface HandsTick {
  /** Both hands, or your mind, are elsewhere: the map is up, a lever is being pulled, a waking, a man's scene has you. */
  readonly busy: boolean
  /** You walked this tick. */
  readonly moving: boolean
  /** The trigger pressed this tick, or pressed before it could fall and still wanted (PlayerState.fireHeld). */
  readonly pressed: boolean
  /** The night's seed. */
  readonly seed: number
  /** The round flown along `player`'s look (src/core/acts/breach.ts fireRay); `sure`: from the eye, where 05 rule 2's sure shot stands. */
  fire(player: PlayerState, sure: boolean): void
}

/**
 * R369 (far-4, 107 and 184: two rounds taken off the ground, the key pressed to see, "nothing to put in", and never learned what they were): the cylinder's key
 * pressed does what held it does. Let go of while it still swings out, the hands go on: a look, and whatever the coat has for it. Any of what stops a look stops it.
 */
export function pressedOpen(b: BreachState, given: FirstPersonInput): BreachState {
  const h = b.hands
  if (h === undefined || h.open === 0) return b
  if (given.open === true) { if (h.pressed === undefined) return b; const { pressed: _p, ...held } = h; return { ...b, hands: held } }
  return h.pressed === undefined && h.open < 1 && h.looked >= 0 ? { ...b, hands: { ...h, pressed: true } } : b
}

/** The tick's input as your hands allow it: no run with the gun at the eye or the cylinder open, and no paper up while either is asked for. */
export function handsInput(b: Pick<BreachState, 'hands' | 'mapNight' | 'player'>, given: FirstPersonInput): FirstPersonInput {
  if (b.hands === undefined) return given
  // R333: both hands at a dressing. You may walk with it, and that is all.
  if (b.hands.binding !== undefined) {
    const { map: _map, aim: _aim, open: _open, swap: _swap, ...feet } = given
    return { ...feet, sprint: false, use: false, fire: false }
  }
  // R372: and at the one he winds on himself, for as long as he holds it: his look comes down to it, and what he hears he does not see.
  if (b.hands.arm !== undefined && b.hands.roll === true && given.use) {
    const { map: _map, aim: _aim, open: _open, swap: _swap, ...feet } = given, O = BINDING.own
    return { ...feet, sprint: false, fire: false, yawDelta: given.yawDelta * O.turns, pitchDelta: (O.pitch - b.player.pitch) * O.comes }
  }
  // 2026-12-23 (playtest one-1 pressed the key for a third of a second: "the magazine shows for a blink"): a look begun is a look had.
  // The gun stays out until it has been looked into (LOOK_IN.lookSeconds), unless your hands or your legs are wanted for something else.
  const { open, looked } = b.hands
  const loads = b.hands.pressed === true && b.mapNight?.gun === 'pistol' && b.hands.loose > 0 && liveIn(b.hands.chambers) < b.hands.chambers.length
  const glances = open > 0 && looked >= 0 && (looked < LOOK_IN.lookSeconds || loads) && given.aim !== true && !given.fire && !given.sprint && !given.use && given.swap !== true && given.map !== true
  const input: FirstPersonInput = glances ? { ...given, open: true } : given
  const wanted = input.aim === true || input.open === true
  // The gun or its cylinder asked for with the paper up: the paper goes down for it.
  const { map: up, ...rest } = input
  const freed: FirstPersonInput = wanted && up === true ? rest : input
  return freed.sprint && (wanted || b.hands.open > 0) ? { ...freed, sprint: false } : freed
}

/** The hands with a gun just put in them (at a rack): the second half of a change of guns, the new one coming up. */
export const comingUp = (h: HandsState, to: Gun): HandsState => ({ ...h, raised: 0, steady: 0, hammer: 0, swap: { ticks: ticks(SWAP.seconds / 2), to } })

/** `h` with the revolver's live chambers made `rounds` in number (a rack, a swap or a test set them elsewhere). */
function counted(h: HandsState, rounds: number): HandsState {
  if (liveIn(h.chambers) === rounds) return h
  return { ...h, chambers: h.chambers.map((_, i): Chamber => (i < rounds ? 'live' : 'empty')) }
}

/** One tick of the hands. Shoots, loads, swaps; returns the state with the gun's rounds as they now are. */
export function stepOwnHands(b: BreachState, input: FirstPersonInput, t: HandsTick, events: GameEvent[]): BreachState {
  const night = b.mapNight
  if (b.hands === undefined || night === undefined || !b.armed) return b
  let state = b
  let h = b.hands
  const gun = night.gun
  if (gun === 'pistol') h = counted(h, b.rounds)
  const K = REVOLVER.kick.keepsATick
  h = { ...h, stir: h.stir + ((t.moving ? 1 : 0) - h.stir) * 0.2, kick: { yaw: h.kick.yaw * K, pitch: h.kick.pitch * K } }

  // ---- the guns changing hands
  if (h.swap !== undefined) {
    const n = h.swap.ticks + 1
    const half = ticks(SWAP.seconds / 2)
    if (n === half) {
      const other = night.holstered
      if (other !== undefined && other.gun === h.swap.to) {
        state = { ...state, rounds: other.rounds, mapNight: { ...night, gun: other.gun, holstered: { gun: night.gun, rounds: b.rounds } } }
        events.push({ kind: 'drawn', gun: other.gun, rounds: other.rounds })
      }
    }
    const { swap, ...rest } = h
    h = n >= ticks(SWAP.seconds) ? rest : { ...rest, swap: { ...swap, ticks: n } }
    return { ...state, hands: { ...h, raised: Math.max(0, h.raised - TICK_SECONDS / AIM.lowerSeconds), steady: 0, hammer: 0 } }
  }
  const other = night.holstered
  const idle = !t.busy && h.pull === undefined && state.player.cooldown === 0
  if (input.swap === true && idle && other !== undefined && h.open === 0) return { ...state, hands: { ...h, swap: { ticks: 0, to: other.gun }, steady: 0, hammer: 0 } }

  // ---- the cylinder (or the magazine) looked into, and loaded
  const wants = input.open === true && !t.busy && h.pull === undefined
  if (wants || h.open > 0) h = stepOpen(h, gun, wants, events)
  const open = h.open > 0
  // As many rounds in the revolver as chambers live, after a round went in.
  if (gun === 'pistol') state = { ...state, rounds: liveIn(h.chambers) }

  // ---- up to the eye and down
  const up = input.aim === true && !open && !t.busy && state.player.stance !== 'sprint'
  const raised = Math.max(0, Math.min(1, h.raised + (up ? TICK_SECONDS / AIM.raiseSeconds[gun] : -TICK_SECONDS / AIM.lowerSeconds)))
  // The thumb cocks it once it stands steady at the eye; brought down, the hammer is let down with it.
  const steady = up && raised >= 1 && h.pull === undefined && state.player.cooldown === 0 ? h.steady + TICK_SECONDS : 0
  const cocks = gun === 'pistol' && steady >= REVOLVER.cockAfterSeconds
  const hammer = cocks ? Math.min(1, h.hammer + TICK_SECONDS / REVOLVER.cockSeconds) : raised < AIM.atEye ? 0 : h.hammer
  if (hammer >= 1 && h.hammer < 1) events.push({ kind: 'hands', did: 'cock', gun })
  h = { ...h, raised, steady, hammer }

  // ---- the trigger
  const cooldown = state.player.cooldown
  // 465 (far-10, 887: "pressed again, gun not ready; the shot went off 0.6 s later when it had already turned its head away; it died. I did not want that one any more"): a press that waits is
  // forgotten in a moment, and at once where the gun has been taken off what it was on.
  const { kept: was, ...free } = h, kept = input.fire || was === undefined ? { since: b.tick, yaw: state.player.yaw, pitch: state.player.pitch } : was
  h = free
  const gone = !input.fire && (b.tick - kept.since > ticks(REVOLVER.kept.seconds) || exact.hypot2(wrapAngle(state.player.yaw - kept.yaw), state.player.pitch - kept.pitch) > (REVOLVER.kept.degrees * Math.PI) / 180)
  const waits = (): void => { state = { ...state, player: { ...state.player, fireHeld: true } }; h = { ...h, kept } }
  const pressed = !open && !t.busy && t.pressed && !gone
  if (h.pull === undefined && pressed) {
    // 2026-12-23 (playtest one-2, 136: "the gun goes off late if you click too early"): a press while the gun is still coming down is a press
    // on a trigger that has not come back, and nothing is kept of it; only one in the last moment is, and goes with the next.
    if (cooldown > 0) { if (cooldown <= ticks(REVOLVER.earlySeconds)) waits() }
    // 2026-12-24 (far-4, 83 and 90: "a click given while the sights come up", one of his last two rounds into a stone, and a second one for the second click): pressed on the way up to the eye it
    // waits for the sights, and however often it is pressed it is one. The gun let down again before that, it is none.
    else if (up && raised < 1) waits()
    else if (!up && raised > 0 && !input.fire) { /* let down */ }
    else if (gun === 'rifle') return falls({ ...state, hands: h }, t, events)
    // Cocked, it falls at once; hammer down, the finger lifts it first and the cylinder turns with it.
    else if (h.hammer >= 1) return falls({ ...state, hands: h }, t, events)
    else h = { ...h, pull: 0 }
  } else if (h.pull !== undefined) {
    const n = h.pull + 1
    if (t.busy) {
      const { pull: _off, ...rest } = h
      h = rest
    } else if (n >= ticks(REVOLVER.pullSeconds)) return falls({ ...state, hands: h }, t, events)
    else h = { ...h, pull: n }
  }
  return { ...state, hands: h }
}

/** The hammer falls (or the rifle's striker): a round goes where the gun points, or it clicks on a fired case or nothing, and the hands go for the other gun if it has rounds. */
function falls(b: BreachState, t: HandsTick, events: GameEvent[]): BreachState {
  const night = b.mapNight!
  const gun = night.gun
  const { pull: _pulled, flew: _flew, ...h } = b.hands!
  const again = ticks(gun === 'pistol' ? REVOLVER.againSeconds : AMMO.fireSeconds)
  const player: PlayerState = { ...b.player, cooldown: again }
  const heavy = gun === 'pistol' ? { heavy: true as const } : {}
  // The chamber that was next comes under the hammer, and the one after it will be next.
  const [now, ...rest] = h.chambers
  const turned = gun === 'pistol' ? { chambers: [...rest, now === 'live' ? ('spent' as const) : now!], turned: h.turned + 1 } : {}
  if (gun === 'pistol' ? now !== 'live' : b.rounds === 0) {
    events.push({ kind: 'dryFire', ...heavy })
    const other = night.holstered
    // Fired dry: the click says so, and the hands go for the other gun by themselves if it has rounds.
    const swap = b.rounds === 0 && other !== undefined && other.rounds > 0 ? { swap: { ticks: 0, to: other.gun } } : {}
    return { ...b, player, hands: { ...h, ...turned, hammer: 0, steady: 0, ...swap } }
  }
  const line = lineOf(t.seed, b)
  const rounds = b.rounds - 1
  t.fire({ ...b.player, yaw: line.yaw, pitch: line.pitch }, line.atEye)
  const side = unit(b.tick, h.turned, 31) < 0.35 ? 1 : -1
  const share = gun === 'pistol' ? 1 : 0.35
  const kick = { yaw: h.kick.yaw + side * REVOLVER.kick.side * share, pitch: h.kick.pitch + REVOLVER.kick.up * share }
  return { ...b, rounds, player, hands: { ...h, ...turned, hammer: 0, steady: 0, shotAt: b.tick, kick, ...(line.atEye ? {} : { flew: { yaw: line.yaw - b.player.yaw, pitch: line.pitch - b.player.pitch } }) } }
}

/** One tick of the open cylinder or the magazine drawn (LOOK_IN), `wants` while the key is held. */
function stepOpen(was: HandsState, gun: Gun, wants: boolean, events: GameEvent[]): HandsState {
  let h = was
  if (!wants) {
    const open = Math.max(0, h.open - TICK_SECONDS / LOOK_IN.shutSeconds)
    if (open === 0 && h.open > 0) events.push({ kind: 'hands', did: 'shut', gun })
    // A round still between the fingers goes back in the coat: it was never out of `loose`.
    const { loading: _kept, pressed: _done, ...rest } = h
    // Shut, the first live chamber is brought round to come up next.
    return { ...rest, open, looked: open === 0 ? 0 : -1, chambers: open === 0 && gun === 'pistol' ? liveFirst(rest.chambers) : rest.chambers }
  }
  if (h.open === 0) events.push({ kind: 'hands', did: 'open', gun })
  const open = Math.min(1, h.open + TICK_SECONDS / LOOK_IN.openSeconds)
  h = { ...h, open, looked: open >= 1 ? Math.max(0, h.looked) + TICK_SECONDS : 0, hammer: 0, steady: 0 }
  if (gun === 'rifle' || h.looked < LOOK_IN.lookSeconds) return h
  // ---- loading, for as long as the key is held
  const spent = h.chambers.filter((c) => c === 'spent').length
  const place = h.chambers.findIndex((c) => c === 'empty')
  const loading = h.loading ?? (h.loose === 0 || liveIn(h.chambers) === h.chambers.length ? undefined : { of: spent > 0 ? ('cases' as const) : ('round' as const), seconds: 0 })
  if (loading === undefined) return h
  const seconds = loading.seconds + TICK_SECONDS
  if (loading.of === 'cases') {
    if (seconds < LOOK_IN.casesSeconds) return { ...h, loading: { of: 'cases', seconds } }
    events.push({ kind: 'hands', did: 'cases', gun, count: spent })
    const { loading: _done, ...rest } = h
    return { ...rest, chambers: rest.chambers.map((c): Chamber => (c === 'spent' ? 'empty' : c)) }
  }
  if (seconds < LOOK_IN.roundSeconds) return { ...h, loading: { of: 'round', seconds } }
  events.push({ kind: 'hands', did: 'round', gun })
  const { loading: _done, ...rest } = h
  return { ...rest, loose: h.loose - 1, chambers: rest.chambers.map((c, i): Chamber => (i === place ? 'live' : c)) }
}

/** The cylinder turned so a live chamber comes up next, if there is one. */
function liveFirst(chambers: readonly Chamber[]): readonly Chamber[] {
  const i = chambers.indexOf('live')
  return i <= 0 ? chambers : [...chambers.slice(i), ...chambers.slice(0, i)]
}

// ---------------------------------------------------------------- what he took up goes in by itself (R381)

/** Rounds he has just taken up, with his revolver empty and nothing near him that he could know of: his hands put them in as soon as they are done looking at them (`what`: tookFor). */
export function fillsWith(b: BreachState, what: LooseRounds['what']): BreachState {
  if (!FILLS.on || b.hands === undefined || b.mapNight === undefined || b.hands.loose === 0 || heartUp(b)) return b
  const { revolver, rifle } = gunRounds(b)
  return revolver > 0 ? b : { ...b, hands: { ...b.hands, fills: { from: b.tick + ticks(tookFor(what)), back: b.mapNight.gun === 'rifle' && (rifle ?? 0) > 0 ? 'rifle' : 'pistol' } } }
}

/**
 * One tick of that: the revolver comes to hand, is opened, filled and shut, and the gun he had before comes back. Either gun asked for by its key, it is his own business again; anything else he
 * wants, or something near, and the cylinder shuts on what is in it, and his hands go back to the rest a little later, once it is quiet (FILLS.againSeconds).
 */
export function fillsOn(b: BreachState, given: FirstPersonInput): readonly [BreachState, FirstPersonInput] {
  const h = b.hands, gun = b.mapNight?.gun
  if (h?.fills === undefined || h.swap !== undefined || b.bottles?.held !== undefined) return [b, given]
  const { fills, ...without } = h, live = gunRounds(b).revolver, room = h.loose > 0 && live < h.chambers.length
  if (given.swap === true || given.open === true) return [{ ...b, hands: without }, given]
  const shoots = given.aim === true || given.fire, sits = b.player.jeep === undefined ? undefined : b.jeeps?.[b.player.jeep.id]
  const elsewhere = shoots || given.sprint || given.use || given.map === true || h.binding !== undefined || h.arm !== undefined || sits?.runs === true || heartUp(b)
  if (!elsewhere && room && b.tick >= fills.from) return [b, gun === 'pistol' ? { ...given, open: true } : { ...given, swap: true }]
  if (!elsewhere && room && h.open === 0) return [b, given]
  if (h.open > 0) return [h.looked < 0 ? b : { ...b, hands: { ...h, looked: -1 } }, given]
  if (gun !== fills.back) return shoots && live > 0 ? [{ ...b, hands: without }, given] : [b, { ...given, swap: true }]
  // 2026-12-26 (playtest far-7, 44:12: "DEAD CLICK twice though by my count one round was left"; a cartridge had stayed in his coat when he turned the key as he loaded, for with one round in it was forgotten): it is done when nothing is left to put in.
  return !room ? [{ ...b, hands: without }, given] : [{ ...b, hands: { ...h, fills: { ...fills, from: b.tick + ticks(FILLS.againSeconds) } } }, given]
}

// ---------------------------------------------------------------- the free hand

/** What the picture has told him of his hands' keys (R404, 442) he knows, whatever else a night begun again takes from him. */
export const knowsStill = (was: HandsState | undefined, hands: HandsState): HandsState =>
  was === undefined ? hands : { ...hands, ...(was.asked === undefined ? {} : { asked: was.asked }), ...(was.lampTold === undefined ? {} : { lampTold: true as const }), ...(was.rollTold === undefined ? {} : { rollTold: true as const }) }

/** Use pressed at rounds lying in the night: they go in the coat. Null: none there. */
export function takeLoose(level: BreachLevel, b: BreachState, events: GameEvent[]): BreachState | null {
  const u = usableOf(level, b)
  if (b.hands === undefined || u === null || u.kind !== 'rounds') return null
  const { id, what, rounds, at } = u.rounds
  if (what === 'roll') {
    events.push({ kind: 'tried', what: 'aid', at: u.at })
    return { ...b, hands: { ...b.hands, roll: true, taken: [...b.hands.taken, id], took: { tick: b.tick, what, rounds: 0 } } }
  }
  // R381: it burns as he takes it up, so that he sees what he has.
  if (what === 'lamp') {
    events.push({ kind: 'lamp', on: true })
    return { ...b, hands: { ...b.hands, lamp: { on: true, at: b.tick, ...(b.hands.lampTold === true ? { told: true as const } : {}) }, lampTold: true, taken: [...b.hands.taken, id], took: { tick: b.tick, what, rounds: 0 } } }
  }
  // R389: a paper bag of them off the counter of the stables' store.
  if (what === 'treats') {
    events.push({ kind: 'tried', what: 'aid', at: u.at })
    return { ...b, hands: { ...b.hands, treats: TREATS.bag, taken: [...b.hands.taken, id], took: { tick: b.tick, what, rounds: 0 } } }
  }
  events.push({ kind: 'roundsTaken', what, rounds, at })
  return fillsWith({ ...b, hands: { ...b.hands, loose: Math.min(LOOSE.coat, b.hands.loose + rounds), taken: [...b.hands.taken, id], took: { tick: b.tick, what, rounds } } }, what)
}

/** Use pressed at what cannot be used: it answers, and the hand knows it from then on. Null: none there. */
export function tryLocked(level: BreachLevel, b: BreachState, events: GameEvent[]): BreachState | null {
  const u = usableOf(level, b)
  if (b.hands === undefined || u === null || u.kind !== 'locked') return null
  const tried = b.hands.tried ?? []
  const as = triedAs(u.thing), again = tried.includes(as)
  events.push({ kind: 'tried', what: u.thing.what, at: u.at, ...(again ? { again: true as const } : {}) })
  // 430: there is a dressing in it, and he has one: he takes his own out and looks at it, at every press.
  const { took } = b.hands, full = u.thing.what === 'aid' && b.hands.roll === true && (u.thing.lies === true || (u.thing.station !== undefined && aidAt(level, b, u.thing.station)))
  const shows = full && (took?.own !== true || b.tick - took.tick >= ticks(tookFor('roll', true))) ? { took: { tick: b.tick, what: 'roll' as const, rounds: 0, own: true as const } } : {}
  return { ...b, hands: { ...b.hands, ...shows, ...(again ? {} : { tried: [...tried, as] }) } }
}

/** How far a job's bar has come after one more tick of leaning on it, `seconds` of the pull already made (LEVER_FIGHTS): it sticks at each of its sticks. */
export function pulledBy(seconds: number, dt: number): { readonly seconds: number; readonly stuck: boolean; readonly event: 'stick' | 'give' | null } {
  const at = seconds / JOB.pullSeconds
  // The stretch of the pull that a stick is: it takes `stickSeconds` to lean through.
  const width = 0.012
  const crawl = (width * dt) / LEVER_FIGHTS.stickSeconds
  const past = LEVER_FIGHTS.sticks.map((s) => at - s + 1e-9).filter((x) => x >= 0)
  const into = past.length === 0 ? Infinity : Math.min(...past)
  const stuck = into < width
  const event = into < crawl ? 'stick' : into >= width && into < width + dt / JOB.pullSeconds ? 'give' : null
  // It stops at a stick it comes to, however far a tick would have carried it.
  const to = stuck ? at + crawl : Math.min(at + dt / JOB.pullSeconds, LEVER_FIGHTS.sticks.find((s) => s > at + 1e-9) ?? Infinity)
  return { seconds: to * JOB.pullSeconds, stuck, event }
}

/** A job's bar let go: back toward the last stick it passed. */
export function sprungBack(seconds: number, dt: number): number {
  const at = seconds / JOB.pullSeconds
  const last = [0, ...LEVER_FIGHTS.sticks].filter((s) => s <= at + 1e-9).pop()! * JOB.pullSeconds
  return Math.max(last, seconds - LEVER_FIGHTS.backPerSecond * dt)
}
