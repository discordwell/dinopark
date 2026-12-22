/**
 * Unit `scripted`. R232 (2026-12-22): a player who sneaks, for measuring the prowling night (tools/play/prowl.ts). It walks
 * the first-timer's way (breachBot.ts), and wherever a prowling pair is near enough to see or hear it does what a person
 * who watches does: it goes down, looks which way each animal faces and where it is walking, keeps out of what their eyes
 * reach or behind what stands between, waits for the way to clear, goes round when it does not, and goes on. It reads the
 * whole state, as every scripted player does, but only of animals it could see from where it is or hear walking, and of them
 * only where they are and which way they face. Hunted, it puts something between and walks off behind it when there is
 * something and time, and else fights as the first-timer does.
 */
import { IDLE_INPUT, type Actor, type BreachState, type FirstPersonInput, type PlayerState } from '../../contract/breach.ts'
import type { BreachAct } from '../../contract/game.ts'
import { levelNav } from '../../level/geometry.ts'
import { PROWLERS } from '../data/prowl.ts'
import { TICK_HZ } from '../data/scale.ts'
import { reachOf, shareAt } from '../breach/animals/prowl.ts'
import { roundOf, slotOf, yawOf } from '../breach/animals/prowlRounds.ts'
import { eyeHeightOf } from '../breach/shot.ts'
import { seenShare } from '../breach/hiding.ts'
import { inLampLight } from '../breach/wayLamps.ts'
import { clearLine } from '../breach/way.ts'
import { distance, type Vec2 } from '../geom/vec2.ts'
import * as exact from '../geom/exactMath.ts'
import { BIG_ONE_NIGHT } from '../data/animals.ts'
import { FRESH_MIND, nextBreachStep, type BotMind } from './breachBot.ts'

/** What it goes by; each a judgment of a person who is careful and not perfect. */
export const SNEAK = {
  /** It knows of an animal it has a clear look at within this, or one on its feet within earshot. */
  seesMetres: 34,
  hearsMetres: 20,
  /** It goes down when one is this near (farther where it stands in the light). */
  crouchMetres: 24,
  /** It keeps this far outside what it takes for their sight. */
  marginMetres: 2.5,
  /** It decides this many times a second. */
  decides: 5,
  /** Waiting has gone on too long: it begins to go round. */
  patienceSeconds: 14,
  /** Longer than this about one place, and it takes its chance: down, and straight on. */
  daresSeconds: 45,
  /** Once it has made a noise it gets this far from there, walking while nothing is this near. */
  leavesMetres: 26,
  /** It has got somewhere once it is this far from where it waited. */
  gotOnMetres: 7,
  walksOffMetres: 27,
  /** Hunted, it fights what is nearer than this and tries to be lost by what is farther. */
  fightsMetres: 11,
}

export interface SneakMind {
  readonly bot: BotMind
  readonly input: FirstPersonInput
  readonly at: number
  /** Where it last had got to, and when: it waits for as long as it is still about there, however it shuffles. */
  readonly stoodAt: Vec2 | null
  readonly stoodSince: number
  readonly heading: number | null
}
export const FRESH_SNEAK: SneakMind = { bot: FRESH_MIND, input: IDLE_INPUT, at: -1, stoodAt: null, stoodSince: 0, heading: null }

const wrap = (a: number): number => exact.atan2(exact.sin(a), exact.cos(a))
const ahead = (p: Vec2, yaw: number, metres: number): Vec2 => ({ x: p.x - exact.sin(yaw) * metres, z: p.z - exact.cos(yaw) * metres })

/** The prowling animals it knows are there. */
function known(act: BreachAct): Actor[] {
  const { breach: b, level } = act
  const eye = eyeHeightOf(b.player)
  return b.actors.filter((a) => {
    if (a.mode === 'dead' || a.pack === null || !b.prowl!.some((m) => m.pack === a.pack)) return false
    const d = distance(a.at, b.player.at)
    if (d > SNEAK.seesMetres) return false
    const does = a.prowl?.does
    return (d <= SNEAK.hearsMetres && does !== 'listens' && does !== 'looks') || seenShare(level, b.player.at, eye, a.at, PROWLERS.eyes.height[a.kind] ?? 1.3, 0.3) > 0
  })
}

/** How likely it takes itself to be seen at `p`, crouched and moving or still: 0 safe, 1 at the edge of an eye's reach, more the deeper in. */
function riskAt(act: BreachAct, near: readonly Actor[], p: Vec2, still: boolean, soon: number): number {
  const { level, breach: b, park } = act
  const lit = inLampLight(level, park, b.relaysOn, p, BIG_ONE_NIGHT.lampMetres)
  const you: PlayerState = { ...b.player, at: p, stance: 'crouch' }
  const reach = reachOf(you, lit, still, false)
  let worst = 0
  for (const a of near) {
    const does = a.prowl?.does
    const pace = does === 'walks' ? PROWLERS.round.pace : does === 'goes' ? PROWLERS.search.pace : 0
    // Watching it, it learns its round: where it will be in the next seconds, the farther ahead the less it minds. One that goes
    // to look for something is taken to go on the way it faces.
    const mind = b.prowl!.find((m) => m.pack === a.pack)!
    const round = roundOf(level, a.pack)
    const onRound = mind.knows === 'unaware' && round?.habit === 'rounds'
    const later = (s: number): Vec2 => (onRound ? slotOf(round!, mind.along + PROWLERS.round.pace * s, 0) : ahead(a.at, a.facing, pace * s))
    for (const [at, sure] of onRound || pace > 0 ? ([[a.at, 1], [later(soon), 1], [later(soon + 2), 0.85], [later(soon + 4), 0.65], [later(soon + 6.5), 0.45]] as const) : ([[a.at, 1]] as const)) {
      const d = distance(at, p)
      // One standing turns to each side as it looks: it is taken to see a little wider than it faces.
      const facing = at === a.at || !onRound ? a.facing : yawOf(at, slotOf(round!, mind.along + PROWLERS.round.pace * 8, 0))
      const off = Math.max(0, Math.abs(wrap(yawOf(at, p) - facing)) - (does === 'listens' || does === 'looks' ? 0.6 : 0.2))
      const eyes = does === 'sleeps' ? 0 : does === 'eats' ? reach * 0.7 : reach * shareAt(off)
      const gap = d - Math.max(eyes, 3) - SNEAK.marginMetres
      if (gap >= 3) continue
      if (seenShare(level, at, PROWLERS.eyes.height[a.kind] ?? 1.35, p, PROWLERS.eyes.you.crouch, PROWLERS.eyes.halfWidth) === 0 && d > 5) {
        worst = Math.max(worst, 0.1)
        continue
      }
      worst = Math.max(worst, sure * (gap >= 0 ? (1 - gap / 3) * 0.5 : 1 - gap / 4))
    }
  }
  return worst
}

const hunted = (b: BreachState): boolean => b.prowl!.some((m) => m.knows === 'coming' && b.actors.some((a) => a.pack === m.pack && a.mode !== 'dead' && distance(a.at, b.player.at) < 45))

/** Hunted from far enough off, with something near to put between: it runs for that, and then walks on behind it. Null: it stands and fights. */
function breaks(act: BreachAct, mind: SneakMind): { readonly input: FirstPersonInput; readonly heading: number } | null {
  const { breach: b, level } = act
  const coming = b.actors.filter((a) => a.mode !== 'dead' && b.prowl!.some((m) => m.pack === a.pack && m.knows === 'coming'))
  const near = Math.min(...coming.map((a) => distance(a.at, b.player.at)))
  if (near < SNEAK.fightsMetres || coming.some((a) => a.mode === 'crouch' || a.mode === 'leap')) return null
  const nav = levelNav(level)
  const unseen = (p: Vec2): boolean => coming.every((a) => seenShare(level, a.at, PROWLERS.eyes.height[a.kind] ?? 1.35, p, PROWLERS.eyes.you.stand, PROWLERS.eyes.halfWidth) === 0)
  const hidden = unseen(b.player.at)
  let best: { heading: number; score: number } | null = null
  for (let k = 0; k < 24; k++) {
    const yaw = (k * Math.PI) / 12
    for (const metres of [3, 6, 10, 14]) {
      const p = ahead(b.player.at, yaw, metres)
      if (!clearLine(nav, b.player.at, p) || !unseen(p)) continue
      const from = Math.min(...coming.map((a) => distance(a.at, p)))
      const score = from - metres * 1.5 + (mind.heading !== null && Math.abs(wrap(yaw - mind.heading)) < 0.2 ? 4 : 0)
      if (best === null || score > best.score) best = { heading: yaw, score }
    }
  }
  if (best === null) return null
  return { heading: best.heading, input: { ...IDLE_INPUT, moveZ: 1, sprint: !hidden, yawDelta: wrap(best.heading - b.player.yaw) } }
}

export function nextSneakStep(act: BreachAct, skill: number, mind: SneakMind): { readonly input: FirstPersonInput; readonly mind: SneakMind } {
  const { breach: b, level } = act
  const base = nextBreachStep(act, skill, 'escape', 'firstTimer', mind.bot)
  const tick = b.tick as number
  const stood = mind.stoodAt !== null && distance(mind.stoodAt, b.player.at) < SNEAK.gotOnMetres ? { stoodAt: mind.stoodAt, stoodSince: mind.stoodSince } : { stoodAt: b.player.at, stoodSince: tick }
  const plain = (input: FirstPersonInput): { input: FirstPersonInput; mind: SneakMind } => ({ input, mind: { bot: base.mind, input, at: tick, ...stood, heading: null } })
  if (b.prowl === undefined || b.opening !== null || b.player.inside !== null || b.player.underground !== null) return plain(base.input)
  if (hunted(b)) {
    const away = breaks(act, mind)
    return away === null ? plain(base.input) : { input: away.input, mind: { bot: base.mind, input: away.input, at: tick, ...stood, heading: away.heading } }
  }
  // Between two decisions it does as it was doing, its look held.
  if (mind.at >= 0 && tick - mind.at < TICK_HZ / SNEAK.decides && mind.heading !== null) {
    const off = wrap(mind.heading - b.player.yaw)
    return { input: { ...mind.input, yawDelta: off }, mind: { ...mind, bot: base.mind } }
  }
  const near = known(act)
  // It made a noise here, or was seen here, and something answered: it is somewhere else by the time that comes.
  const hot = b.prowl.find((m) => (m.knows === 'searching' || m.knows === 'curious') && m.sensed !== undefined && distance(m.sensed, b.player.at) < SNEAK.leavesMetres && b.actors.some((a) => a.pack === m.pack && a.mode !== 'dead' && distance(a.at, b.player.at) < 60))?.sensed
  if (near.length === 0 && hot === undefined) return plain(base.input)
  const d = near.length === 0 ? Infinity : Math.min(...near.map((a) => distance(a.at, b.player.at)))
  const lit = inLampLight(level, act.park, b.relaysOn, b.player.at, BIG_ONE_NIGHT.lampMetres)
  if (hot === undefined && d > SNEAK.crouchMetres * (lit ? 1.5 : 1)) return plain(base.input)
  const here = riskAt(act, near, b.player.at, true, 1.2)
  if ((base.input.use || base.input.map === true) && hot === undefined) {
    if (here < 0.8) return plain({ ...base.input, crouch: true, sprint: false })
  }
  const walks = base.input.moveZ !== 0 || base.input.moveX !== 0
  const want = b.player.yaw + base.input.yawDelta
  const nav = levelNav(level)
  // What eats or sleeps there will still be there: waiting for it is no use after a look.
  const stays = near.length > 0 && near.every((a) => act.level.prowl!.rounds.some((r) => r.pack === a.pack && r.habit !== 'rounds'))
  const waited = (tick - stood.stoodSince) / TICK_HZ + (stays ? SNEAK.patienceSeconds - 2 : 0)
  if (walks && hot === undefined && (tick - stood.stoodSince) / TICK_HZ > SNEAK.daresSeconds) return plain({ ...base.input, crouch: true, sprint: false })
  let best = { score: (walks ? 0.55 : 0) + (hot === undefined ? 0 : 1.1) + here * 3 + Math.max(0, waited - SNEAK.patienceSeconds) * 0.05, heading: null as number | null }
  if (walks || here > 0.6 || hot !== undefined) {
    for (let k = 0; k < 16; k++) {
      const yaw = want + (k * Math.PI) / 8
      const p = ahead(b.player.at, yaw, 2.6)
      if (!clearLine(nav, b.player.at, p)) continue
      const dev = walks ? (1 - exact.cos(yaw - want)) * 0.55 : 0.5
      const risk = Math.max(riskAt(act, near, p, false, 1.6), riskAt(act, near, ahead(b.player.at, yaw, 1.2), false, 0.8))
      const same = mind.heading !== null && Math.abs(wrap(yaw - mind.heading)) < 0.3 ? 0.12 : 0
      const leaves = hot === undefined ? 0 : ((distance(p, hot) - distance(b.player.at, hot)) / 2.6) * 0.45
      const score = dev + risk * 3 - same - leaves
      if (score < best.score - 1e-9) best = { score, heading: yaw }
    }
  }
  const face = best.heading ?? b.player.yaw
  // Leaving with nothing near enough to see it, it walks.
  const input: FirstPersonInput = { ...IDLE_INPUT, crouch: !(hot !== undefined && d > SNEAK.walksOffMetres), moveZ: best.heading === null ? 0 : 1, yawDelta: wrap(face - b.player.yaw) }
  return { input, mind: { bot: base.mind, input, at: tick, ...stood, heading: face } }
}
