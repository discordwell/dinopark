// Usage: node tools/actors/walk-at.ts [--park exposed] [--seconds 6] [--metres 12]
// Lane/actors round nine, step 1, the rules' side (stranger K: "a pair of purple eyes stays at eye height in front of me
// wherever I walk"): for one animal of each kind in a played reference night, and each way the rules can set it on you,
// stands you `metres` from it on open ground facing it and walks you at it (turning after it) for `seconds`, then prints
// how far it still is, how much of the walk its pair was drawn, and how far you closed. A pair that keeps its distance
// while you walk at it is the one K describes.
import type { ActorAttention, BreachState } from '../../src/contract/breach.ts'
import { IDLE_INPUT } from '../../src/contract/breach.ts'
import type { BreachAct, GameState } from '../../src/contract/game.ts'
import { HUNTER_SIGHT } from '../../src/core/data/animals.ts'
import { TICK_HZ } from '../../src/core/data/scale.ts'
import { advanceGame } from '../../src/core/game.ts'
import { raycast } from '../../src/core/geom/ray.ts'
import { levelColliders } from '../../src/level/geometry.ts'
import { NIGHT_PLAYERS } from '../../src/core/testing/night.ts'
import { cutAt } from '../../src/core/testing/cut.ts'
import type { ReferenceParkName } from '../../src/core/testing/referenceParks.ts'
import { FRESH_MIND, nextBreachStep, type BotMind } from '../../src/core/scripted/breachBot.ts'
import { buildReferencePark } from '../test-door/parks.ts'
import { lookAt } from './frame.ts'

const args = process.argv.slice(2)
const flag = (name: string): string | null => {
  const i = args.indexOf(name)
  return i >= 0 ? (args[i + 1] ?? null) : null
}
const park = (flag('--park') ?? 'exposed') as ReferenceParkName
const seconds = Number(flag('--seconds') ?? 6)
const metres = Number(flag('--metres') ?? 12)

/** A night a minute past the map, as the first-timer walks it. */
function played(): BreachAct {
  let state: GameState = cutAt(buildReferencePark(park)).act
  let mind: BotMind = FRESH_MIND
  let after = 0
  while (state.act === 'breach' && after < 60 * TICK_HZ) {
    if (state.breach.opening === null) after++
    const step = nextBreachStep(state, NIGHT_PLAYERS.firstTimer, 'escape', 'firstTimer', mind)
    mind = step.mind
    const next = advanceGame(state, { act: 'breach', input: step.input })
    if (!next.ok) throw new Error('refused')
    state = next.state
  }
  if (state.act !== 'breach') throw new Error('the night ended')
  return state
}

const CAUSES: Record<string, ActorAttention> = {
  sight: { state: 'warning', seconds: 0, by: 'sight', noticed: HUNTER_SIGHT.warnSeconds + 0.1 },
  horn: { state: 'warning', seconds: 4, by: 'relay', noticed: 0 },
  shot: { state: 'warning', seconds: 4, by: 'shot', noticed: 0 },
  break: { state: 'warning', seconds: 4, by: 'companion', noticed: 0 },
  ground: { state: 'warning', seconds: 3, by: 'ground', noticed: 0 },
  hostile: { state: 'hostile', seconds: HUNTER_SIGHT.hostileForSeconds, by: 'sight', noticed: HUNTER_SIGHT.hostileSeconds },
}

const base = played()
const colliders = levelColliders(base.level)
const yawTo = (a: { x: number; z: number }, b: { x: number; z: number }): number => Math.atan2(-(b.x - a.x), -(b.z - a.z))
const kinds = new Map<string, number>()
for (const a of base.breach.actors) if (a.mode !== 'dead' && !kinds.has(a.kind)) kinds.set(a.kind, a.id)
for (const [kind, id] of kinds) {
  const a = base.breach.actors[id]!
  // You, `metres` off it with nothing in between, on the first bearing of 16 that has it.
  let at: { x: number; z: number } | null = null
  for (let i = 0; i < 16 && !at; i++) {
    const dir = { x: Math.sin((i * Math.PI) / 8), z: Math.cos((i * Math.PI) / 8) }
    if (raycast(colliders, a.at, dir, metres + 1) === null) at = { x: a.at.x + dir.x * metres, z: a.at.z + dir.z * metres }
  }
  if (!at) continue
  const row: string[] = []
  for (const [cause, att] of Object.entries(CAUSES)) {
    const members = base.breach.actors.filter((o) => (a.pack !== null ? o.pack === a.pack : o.id === a.id)).map((o) => o.id)
    const attention = [...base.breach.attention]
    for (const m of members) attention[m] = att
    const b: BreachState = { ...base.breach, attention, player: { ...base.breach.player, at, yaw: yawTo(at, a.at), pitch: 0 } }
    let state: GameState = { ...base, breach: b }
    let drawn = 0
    let n = 0
    for (let t = 0; t < seconds * TICK_HZ && state.act === 'breach'; t++) {
      const s: BreachAct = state
      const me = s.breach.actors[id]!
      if (t % 3 === 0) {
        n++
        if (lookAt(s, `actor:${id}`).tell) drawn++
      }
      const turn = Math.atan2(Math.sin(yawTo(s.breach.player.at, me.at) - s.breach.player.yaw), Math.cos(yawTo(s.breach.player.at, me.at) - s.breach.player.yaw))
      const next = advanceGame(s, { act: 'breach', input: { ...IDLE_INPUT, moveZ: 1, yawDelta: turn } })
      if (!next.ok) throw new Error('refused')
      state = next.state
    }
    if (state.act !== 'breach') continue
    const end = state.breach
    const me = end.actors[id]!
    const gap = Math.hypot(me.at.x - end.player.at.x, me.at.z - end.player.at.z)
    const walked = Math.hypot(end.player.at.x - at.x, end.player.at.z - at.z)
    row.push(`${cause} ${gap.toFixed(1)} m (walked ${walked.toFixed(1)}, pair ${Math.round((100 * drawn) / Math.max(1, n))}%, ${me.mode}/${end.attention[id]?.state})`)
  }
  console.log(`${kind} actor:${id}: ${row.join('; ')}`)
}
