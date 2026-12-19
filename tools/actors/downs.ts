// Usage: node tools/actors/downs.ts [--parks compact,sprawling,exposed] [--players skilled,firstTimer] [--held 05]
// Lane/actors round nine, step 5 (a stranger at full speed: "animal.die heard several times with nothing seen dying and
// the player not firing"): every animal that dies in a reference park's night (the rules' actorDown, each heard as
// animal.die where it fell), by whom (you, or a man of the detail: the striker busy on him dropping as his scene ends),
// and whether it was seen dying: its head in the frame, nothing sight-blocking between (frame.ts), on any tick from the
// down to DYING_SECONDS after it (a kill falls over HIT_READ's 0.9 s). Per night: downs, by whom, unseen, and the unseen's
// distances and what the player was doing (fired within FIRED_SECONDS before).
import type { BreachAct, GameState } from '../../src/contract/game.ts'
import type { Held05 } from '../../src/contract/level.ts'
import { TICK_HZ } from '../../src/core/data/scale.ts'
import { ALL_05, HELD_05 } from '../../src/core/data/held.ts'
import { holding05 } from '../../src/core/breach/held.ts'
import { advanceGame } from '../../src/core/game.ts'
import { NIGHT_PLAYERS } from '../../src/core/testing/night.ts'
import { cutAt } from '../../src/core/testing/cut.ts'
import { REFERENCE_PARK_NAMES, type ReferenceParkName } from '../../src/core/testing/referenceParks.ts'
import { FRESH_MIND, nextBreachStep, type BotMind } from '../../src/core/scripted/breachBot.ts'
import type { BreachProfile } from '../../src/core/data/bot.ts'
import { buildReferencePark } from '../test-door/parks.ts'
import { lookAt } from './frame.ts'

// The measure's own thresholds (a tool's, not the game's).
const DYING_SECONDS = 1
const FIRED_SECONDS = 1
const NIGHT_SECONDS_MAX = 60 * 60

const args = process.argv.slice(2)
const flag = (name: string): string | null => {
  const i = args.indexOf(name)
  return i >= 0 ? (args[i + 1] ?? null) : null
}
const parks = (flag('--parks')?.split(',') ?? REFERENCE_PARK_NAMES) as ReferenceParkName[]
const players = (flag('--players')?.split(',') ?? ['skilled', 'firstTimer']) as BreachProfile[]
const held: Held05 = flag('--held') === '05' ? ALL_05 : HELD_05

interface Down { id: number; kind: string; by: string; t: number; seen: boolean; metres: number; fired: boolean; watch: number }

function play(start: BreachAct, profile: BreachProfile, park: string): void {
  let state: GameState = start
  let mind: BotMind = FRESH_MIND
  const downs: Down[] = []
  const open: Down[] = []
  let lastShot = -Infinity
  for (let tick = 0; state.act === 'breach' && tick < NIGHT_SECONDS_MAX * TICK_HZ; tick++) {
    const t = tick / TICK_HZ
    for (const d of open) if (!d.seen && lookAt(state, `actor:${d.id}`).frame) d.seen = true
    for (let i = open.length - 1; i >= 0; i--) if (t - open[i]!.t > DYING_SECONDS) open.splice(i, 1)
    const step = nextBreachStep(state, NIGHT_PLAYERS[profile], 'escape', profile, mind)
    mind = step.mind
    const next = advanceGame(state, { act: 'breach', input: step.input })
    if (!next.ok) throw new Error(JSON.stringify(next.refusal))
    for (const ev of next.events) {
      if (ev.kind === 'shot') lastShot = t
      if (ev.kind !== 'actorDown' || state.breach.opening !== null) continue
      const a = state.breach.actors[ev.actor]
      const p = state.breach.player.at
      const d: Down = { id: ev.actor, kind: a?.kind ?? '?', by: ev.by ?? '?', t, seen: false, metres: a ? Math.hypot(a.at.x - p.x, a.at.z - p.z) : NaN, fired: t - lastShot <= FIRED_SECONDS, watch: 0 }
      downs.push(d)
      open.push(d)
    }
    state = next.state
  }
  const unseen = downs.filter((d) => !d.seen)
  const byWho = (who: string) => downs.filter((d) => d.by === who)
  console.log(`${park.padEnd(10)} ${profile.padEnd(11)} downs ${downs.length}: by you ${byWho('you').length} (unseen ${byWho('you').filter((d) => !d.seen).length}), by a man ${byWho('member').length} (unseen ${byWho('member').filter((d) => !d.seen).length}); unseen with no shot in the second before: ${unseen.filter((d) => !d.fired).length}`)
  for (const d of unseen) console.log(`    ${d.t.toFixed(1)} s ${d.kind} actor:${d.id} by ${d.by}, ${d.metres.toFixed(1)} m off${d.fired ? ', a shot in the second before' : ''}`)
}

for (const park of parks) {
  const act = holding05(cutAt(buildReferencePark(park)).act, held)
  for (const profile of players) play(act, profile, park)
}
