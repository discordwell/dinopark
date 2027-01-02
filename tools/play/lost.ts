// R215 (round nine, the quiet): two scripted players for the map's night that walk as the three agent playtesters of
// notes/play/night-step-41 to -43 did, where the scripted first-timer walks the short way and ends in about 14 minutes.
//
// - `lost`: the scripted first-timer (src/core/scripted/breachBot.ts, its fights, racks and map reading), except that after
//   a share of its readings it takes the map's fan the wrong way, as the three did ("I misread the facing wedge many
//   times"; "The facing wedge looked much the same pointing south as pointing west"), walks a whole leg on it, reads again
//   and doubles back. It plays on any park; its misreads are the same for the same park and seed.
// - `replay`: one of those nights' own path, from the step tool's record (`op=played`, shots/played.json): it walks where
//   the person walked, at the person's pace, waiting where the person stood; it holds E where the person stood still with
//   something to use in reach, and while something hunts it within reach and it holds a round it fights as the
//   first-timer does, the path waiting for it.
import { readFileSync } from 'node:fs'
import type { BreachAct } from '../../src/contract/game.ts'
import { IDLE_INPUT, type FirstPersonInput } from '../../src/contract/breach.ts'
import { PLAYER } from '../../src/core/data/breach.ts'
import { TICK_HZ } from '../../src/core/data/scale.ts'
import { wrapAngle } from '../../src/core/breach/player.ts'
import { rackAt, rackInReach, relayInReach } from '../../src/core/breach/power.ts'
import * as exact from '../../src/core/geom/exactMath.ts'
import { distance, type Vec2 } from '../../src/core/geom/vec2.ts'
import { FRESH_MIND, nextBreachStep, type BotMind } from '../../src/core/scripted/breachBot.ts'
import { NIGHT_PLAYERS } from '../../src/core/testing/night.ts'
import type { NightPolicy } from './batch.ts'
import { actionsOf } from './nightPlay.ts'

/**
 * The tool's choice (R215, 2026-12-21), set so that the lost player's night on the three test parks lasts about as long
 * as the three playtesters' did (25, 19.1 and 25 minutes, two of them not out): after `misreadShare` of its readings it
 * takes the fan `misreads` off the truth (a quarter turn either way, or about), drawn by a hash of the park's seed and the
 * reading's count. Undo: any; they describe a player, not the game.
 */
export const LOST = { misreadShare: 0.5, misreads: [Math.PI / 2, -Math.PI / 2, Math.PI] } as const

/** A number in [0, 1) from `text`, the same every time (FNV-1a and a final mix). */
export function unitOf(text: string): number {
  let h = 0x811c9dc5
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 0x01000193)
  h = Math.imul(h ^ (h >>> 16), 0x85ebca6b)
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35)
  return ((h ^ (h >>> 16)) >>> 0) / 0x100000000
}

/** The mind after a reading that ended this tick, misread or not (`count`: readings ended before it). */
export function misread(mind: BotMind, seed: number, count: number): BotMind {
  const way = mind.way
  if (way === undefined || unitOf(`${seed}:${count}`) >= LOST.misreadShare) return mind
  const off = LOST.misreads[Math.floor(unitOf(`${seed}:${count}:way`) * LOST.misreads.length)]!
  return { ...mind, way: { ...way, yawOff: wrapAngle(way.yawOff + off) } }
}

export function lostPolicy(seed: number): NightPolicy {
  return {
    name: 'lost',
    sees: 'the whole state',
    reactionMs: 0,
    play(night, mostTicks) {
      let mind: BotMind = FRESH_MIND
      let readings = 0
      while (!night.over && night.tick < mostTicks) {
        const act = night.state as BreachAct
        const step = nextBreachStep(act, NIGHT_PLAYERS.firstTimer, 'escape', 'firstTimer', mind)
        mind = step.mind
        if (mind.way !== undefined && mind.way.readAt === (act.breach.tick as number) && mind.way.readingSince < 0) mind = misread(mind, seed, readings++)
        night.act(actionsOf(step.input), 1)
      }
    },
  }
}

/** One row of the step tool's record: the night's tick and where the player stood. */
interface Placed {
  readonly t: number
  readonly x: number
  readonly z: number
}

/** The record's path: where the player stood, ticks from its first row (the door). */
export function pathOf(file: string): readonly Placed[] {
  const played = JSON.parse(readFileSync(file, 'utf8')) as { rows: { t: number; p: [number, number, ...number[]] }[] }
  const t0 = played.rows[0]!.t
  return played.rows.map((r) => ({ t: r.t - t0, x: r.p[0], z: r.p[1] }))
}

/** The tool's choice (R215): how near the path the replay must be for the path's clock to run, when it fights, and how long it is stuck before it skips on. */
export const REPLAY = { onPathMetres: 2.5, aheadTicks: 15, catchUpMetres: 6, fightMetres: 25, stuckSeconds: 10, skipWindowSeconds: 60, stillMetres: 0.3 } as const

const HUNTING = new Set(['stalk', 'crouch', 'leap', 'charge', 'alert', 'swing'])
const yawTo = (from: Vec2, to: Vec2): number => exact.atan2(-(to.x - from.x), -(to.z - from.z))

export function replayPolicy(file: string): NightPolicy {
  const path = pathOf(file)
  const at = (tick: number): Placed => {
    // Rows come ten a second; the one at or before `tick`, and the next, by straight line between.
    let lo = 0
    let hi = path.length - 1
    if (tick >= path[hi]!.t) return path[hi]!
    while (hi - lo > 1) {
      const mid = (lo + hi) >> 1
      if (path[mid]!.t <= tick) lo = mid
      else hi = mid
    }
    const a = path[lo]!
    const b = path[hi]!
    const k = b.t === a.t ? 0 : (tick - a.t) / (b.t - a.t)
    return { t: tick, x: a.x + (b.x - a.x) * k, z: a.z + (b.z - a.z) * k }
  }
  const end = path[path.length - 1]!.t
  return {
    name: `replay ${file}`,
    sees: 'the whole state',
    reactionMs: 0,
    play(night, mostTicks) {
      let mind: BotMind = FRESH_MIND
      let clock = 0
      let lastMoved = 0
      let skips = 0
      let off = 0
      while (!night.over && night.tick < mostTicks && clock < end) {
        const act = night.state as BreachAct
        const { level, breach: b } = act
        const step = nextBreachStep(act, NIGHT_PLAYERS.firstTimer, 'escape', 'firstTimer', mind)
        mind = step.mind
        const inHand = b.rounds + (b.mapNight?.holstered?.rounds ?? 0)
        const hunted = b.actors.some((a) => a.mode !== 'dead' && HUNTING.has(a.mode) && b.attention[a.id]?.state === 'hostile' && distance(a.at, b.player.at) <= REPLAY.fightMetres)
        let input: FirstPersonInput
        if ((hunted && inHand > 0) || step.input.fire) input = step.input
        else {
          const here = b.player.at
          if (distance(here, at(clock)) <= REPLAY.onPathMetres) {
            clock++
            lastMoved = night.tick
          } else if (night.tick - lastMoved > REPLAY.stuckSeconds * TICK_HZ) {
            // Stuck off the path (a body this build added, an animal in the way): on to the point of the next minute nearest it.
            let best = clock
            for (let k = clock; k <= Math.min(end, clock + REPLAY.skipWindowSeconds * TICK_HZ); k += 3) if (distance(here, at(k)) < distance(here, at(best))) best = k
            clock = best === clock ? clock + REPLAY.skipWindowSeconds * TICK_HZ : best
            lastMoved = night.tick
            skips++
          }
          const now = at(clock)
          const ahead = at(clock + REPLAY.aheadTicks)
          const still = distance(now, at(clock + TICK_HZ)) < REPLAY.stillMetres && distance(here, now) <= REPLAY.onPathMetres
          const usable = relayInReach(level, b) !== null || ((): boolean => {
            const rack = rackInReach(level, b)
            return rack !== null && rackAt(level, b, rack) > 0
          })() || (level.way !== undefined && distance(here, level.way.airfield.radio) <= PLAYER.useRangeMetres)
          if (still) input = usable ? { ...IDLE_INPUT, use: true } : IDLE_INPUT
          else if (distance(here, ahead) < 0.3) input = IDLE_INPUT
          else input = { ...IDLE_INPUT, moveZ: 1, yawDelta: wrapAngle(yawTo(here, ahead) - b.player.yaw), sprint: distance(here, now) > REPLAY.catchUpMetres }
        }
        off += distance(b.player.at, at(clock))
        night.act(actionsOf(input), 1)
      }
      if (process.env.QUIET_TRACE) process.stderr.write(`replay: ${night.tick} ticks for the path's ${end}, ${skips} skips, ${(off / Math.max(1, night.tick)).toFixed(1)} m off the path on average\n`)
    },
  }
}
