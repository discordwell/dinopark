/**
 * lane/way, 2026-12-19 (Addendum 30 (1); R182 (2): "vague, never wrong"; the brief's step 2 (a) to (c)): a scripted night
 * under the map's night, read every second as the paper shows it (firstPersonView's `mapOf`), and every way it could
 * lie found: (a) a ringed place that moves on the paper, or a paper (its ground, pens and marks) that changes under the
 * rings; (b) a ring whose place on the paper is not the true site cell of the thing it rings; (c) a second when the true
 * place is outside the circle or the true facing outside the fan, the map up or down (with it down, the circle as it
 * would be drawn). Night-local-8's three (frames 099 to 365: "The map draws me on top of the last relay", "my red arrow
 * did not seem to move", "The helicopter icon slid around") are each one of these.
 */
import type { GameState } from '../../contract/game.ts'
import type { MapNight } from '../../contract/way.ts'
import { advanceGame } from '../game.ts'
import { drawnBearings, placeCell } from '../breach/mapNight.ts'
import { wrapAngle } from '../breach/player.ts'
import { TICK_HZ } from '../data/scale.ts'
import { cellOfWorld, cellX, cellY } from '../ids.ts'
import { distance } from '../geom/vec2.ts'
import { hallMarks } from '../paper/hallMarks.ts'
import { FRESH_MIND, nextBreachStep, type BotMind } from '../scripted/breachBot.ts'
import { mapOf } from '../view/firstPersonView.ts'
import { atTheDoor } from './cut.ts'
import { NIGHT_PLAYERS } from './night.ts'
import type { WayPark } from './wayParks.ts'

export interface Lies {
  /** Seconds of armed night read. */
  readonly seconds: number
  /** Rings seen, by kind and job. */
  readonly rings: number
  /** Every lie found: what, and at which second. */
  readonly lies: readonly string[]
}

const EPSILON = 1e-6

/**
 * The skilled map reader's night on `park`, read each second for `seconds` of night from the moment the map is taken.
 * `toTheAirfield`: once armed it stands at the airstrip's radio, so the lockdown's moment rings every job within the
 * seconds read.
 */
export function readTheNight(park: WayPark, seconds: number, toTheAirfield: boolean): Lies {
  const level = park.act.level
  const way = level.way
  if (way === undefined) throw new Error(`${park.name}: not laid for the map's night`)
  const m = level.cellWorldMetres
  const lies: string[] = []
  const placed = new Map<string, string>()
  let paper: string | null = null
  // Come to by road he has it with him, and there is no opening.
  let state: GameState = park.act.breach.opening === null ? park.act : atTheDoor(park.act)
  let mind: BotMind = FRESH_MIND
  let armedTicks = 0
  let moved = false
  const trueCell = (r: MapNight['rings'][number]): number => {
    if (r.kind === 'airfield' || r.kind === 'town') return placeCell(level, way, r.kind)
    const relay = level.relays.find((x) => x.id === r.job), room = relay?.zone === undefined ? undefined : level.rooms?.[relay.zone]
    // A hall is ringed where one goes down to it.
    return (room === undefined ? relay?.cell : cellOfWorld(hallMarks(level, room).stair, m)) ?? -1
  }
  for (let i = 0; state.act === 'breach' && armedTicks < seconds * TICK_HZ; i++) {
    if (i > (seconds + 120) * TICK_HZ) throw new Error(`${park.name}: the map was not taken`)
    let act = state
    const armed = act.breach.mapNight?.armedAt !== undefined
    if (armed && toTheAirfield && !moved) {
      moved = true
      act = { ...act, breach: { ...act.breach, player: { ...act.breach.player, at: way.airfield.radio, inside: null, underground: null } } }
    }
    const step = nextBreachStep(act, NIGHT_PLAYERS.skilled, 'escape', 'skilled', mind)
    mind = step.mind
    const next = advanceGame(act, { act: 'breach', input: step.input })
    if (!next.ok) throw new Error(`${park.name}: the breach refused a scripted input`)
    state = next.state
    if (state.act !== 'breach' || state.breach.mapNight?.armedAt === undefined) continue
    armedTicks++
    if (armedTicks % TICK_HZ !== 0) continue
    const b = state.breach
    const night = state.breach.mapNight!
    const view = mapOf(state)
    const t = `${Math.round(armedTicks / TICK_HZ)} s`
    if (view === null || view.way === undefined) {
      lies.push(`${t}: no paper`)
      continue
    }
    // (a) the paper itself does not change under the rings.
    const now = JSON.stringify([view.ground, view.pens, view.markers])
    if (paper === null) paper = now
    else if (now !== paper) lies.push(`${t}: the paper changed`)
    for (const [k, r] of night.rings.entries()) {
      const drawn = view.way.rings[k]
      if (drawn === undefined) {
        lies.push(`${t}: ring ${r.kind} ${r.job ?? ''} not drawn`)
        continue
      }
      const key = `${r.kind} ${r.job ?? ''}`
      const at = `${drawn.x.toFixed(4)},${drawn.y.toFixed(4)}`
      // (a) a ringed place stays at one place on the paper.
      const was = placed.get(key)
      if (was === undefined) placed.set(key, at)
      else if (was !== at) lies.push(`${t}: ring ${key} moved on the paper from ${was} to ${at}`)
      // (b) its place on the paper is the thing's true site cell.
      const cell = trueCell(r)
      if (Math.floor(drawn.x) !== cellX(cell as never) || Math.floor(drawn.y) !== cellY(cell as never)) lies.push(`${t}: ring ${key} drawn at ${at}, its thing in cell ${cellX(cell as never)},${cellY(cell as never)}`)
    }
    if (b.player.underground !== null) continue
    // (c) the truth inside the circle and the fan, read or unread.
    const circle = view.circle ?? (() => {
      const d = drawnBearings(night.bearings, b.player.at, b.player.yaw)
      return { x: d.centre.x / m, y: d.centre.z / m, radius: d.radiusMetres / m }
    })()
    const off = distance({ x: circle.x * m, z: circle.y * m }, b.player.at)
    if (off > circle.radius * m + EPSILON) lies.push(`${t}: the true place ${off.toFixed(1)} m from the circle's middle, its radius ${(circle.radius * m).toFixed(1)} m`)
    const turn = Math.abs(wrapAngle(b.player.yaw - view.way.fan.yaw))
    if (turn > view.way.fan.halfAngle + EPSILON) lies.push(`${t}: the true facing ${((turn * 180) / Math.PI).toFixed(1)} degrees off the fan's middle, its half angle ${((view.way.fan.halfAngle * 180) / Math.PI).toFixed(1)}`)
  }
  return { seconds: Math.round(armedTicks / TICK_HZ), rings: placed.size, lies }
}
