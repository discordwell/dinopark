// Usage: node tools/look/r17-states.ts <out dir> [--parks compact,sprawling,exposed] [--players firstTimer] [--held 05]
// Look round seventeen: plays the reference parks' nights (cut to the end) with a scripted night player and keeps the
// states tools/look/live.ts opens for step 1's frames, named <park>-<player>[-05]-<moment>.json:
//   last      the first tick no man is left to step in and you stand (the row is six crosses and your own face);
//   join      3 s before a man the cut cut off joins you at his station (memberJoined);
//   again     2 s after the night begins again (R131: the row whole, the pulled sockets filled, the rifle held);
//   pull      3 s before the first job's pull completes (relayOn or jobPulled, whichever the rules send);
//   after     5 s after the first job's pull completes (the corner's door large, the map's door filled);
//   home      3 s before the last socket (lastSocket), and `home-after` 4 s after it;
//   hurt, save  3 s before the first hit that hurts you, and before the first man's scene (round twenty); save-2 and
//             save-3 3 s before the second and third men's scenes;
//   near      the first tick a key's thing is within two steps of its reach and an empty cap shows on it (KEYCAP_NEAR);
//   tell      the first tick a striker has told (R139's mark);
//   armed     the first tick the rifle is held (the brass row; one row of 12 with --held 05's rifle at the door);
//   made-last, made-again  made, not played: 20 s after the first tick armed with a job pulled, every man spent, and
//             that state's night begun again by the rules' own nightLost (src/core/breach/hits.ts), for a player who
//             never loses one.
// With --held 05 the night is made with every held decision of 05 on (src/core/breach/held.ts holding05).
import { mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import type { BreachAct, GameState } from '../../src/contract/game.ts'
import type { BreachProfile } from '../../src/core/data/bot.ts'
import { ALL_05, HELD_05 } from '../../src/core/data/held.ts'
import { TICK_HZ } from '../../src/core/data/scale.ts'
import { advanceGame } from '../../src/core/game.ts'
import { holding05 } from '../../src/core/breach/held.ts'
import { nightLost } from '../../src/core/breach/hits.ts'
import { FRESH_MIND, nextBreachStep, type BotMind } from '../../src/core/scripted/breachBot.ts'
import { cutAt } from '../../src/core/testing/cut.ts'
import { NIGHT_PLAYERS } from '../../src/core/testing/night.ts'
import { REFERENCE_PARK_NAMES, type ReferenceParkName } from '../../src/core/testing/referenceParks.ts'
import { buildReferencePark } from '../test-door/parks.ts'
import { keycapsOf } from '../../src/core/view/keycaps.ts'

const args = process.argv.slice(2)
const flag = (name: string): string | null => {
  const i = args.indexOf(name)
  return i >= 0 ? (args[i + 1] ?? null) : null
}
const out = args[0]
if (!out || out.startsWith('--')) throw new Error('usage: node tools/look/r17-states.ts <out dir> [--parks ...] [--players ...] [--held 05]')
mkdirSync(out, { recursive: true })
const parks = (flag('--parks')?.split(',') ?? REFERENCE_PARK_NAMES) as ReferenceParkName[]
const players = (flag('--players')?.split(',') ?? ['firstTimer']) as BreachProfile[]
const held = flag('--held') === '05' ? ALL_05 : HELD_05
const tag = flag('--held') === '05' ? '-05' : ''
const NIGHT_TICKS = 30 * 60 * TICK_HZ
const BACK = 3 * TICK_HZ

for (const name of parks) {
  for (const profile of players) {
    let state: GameState = holding05(cutAt(buildReferencePark(name)).act, held)
    let mind: BotMind = FRESH_MIND
    const ring: BreachAct[] = []
    const kept = new Set<string>()
    let againAt: number | null = null
    let madeAt: number | null = null
    let afterAt: number | null = null
    let homeAt: number | null = null
    let saves = 0
    const keep = (moment: string, s: BreachAct) => {
      if (kept.has(moment)) return
      kept.add(moment)
      const file = `${name}-${profile}${tag}-${moment}.json`
      writeFileSync(join(out, file), JSON.stringify(s))
      console.log(`${name} ${profile}${tag} ${(s.breach.tick / TICK_HZ).toFixed(1)} s: ${moment} -> ${file}`)
    }
    for (let tick = 0; state.act === 'breach' && tick < NIGHT_TICKS; tick++) {
      state = holding05(state, held)
      if (state.act !== 'breach') break
      ring.push(state)
      if (ring.length > BACK) ring.shift()
      const act = state
      const b = act.breach
      if (b.opening === null && b.armed) keep('armed', act)
      if (b.opening === null && b.armed && b.relaysOn.some(Boolean) && madeAt === null) madeAt = b.tick + 20 * TICK_HZ
      if (madeAt !== null && b.tick >= madeAt && !kept.has('made-last')) {
        const spent = { ...act, breach: { ...b, withYou: [], waiting: [], dead: act.park.detail.map((d) => d.id).filter((m) => !act.level.detail.culled.includes(m)) } }
        keep('made-last', spent)
        keep('made-again', { ...act, breach: nightLost(spent.breach, act.level) })
      }
      const standing = act.park.detail.some((d) => !b.dead.includes(d.id) && !act.level.detail.culled.includes(d.id) && !b.waiting.some((w) => w.members.includes(d.id)))
      if (b.opening === null && !standing) keep('last', state)
      if (againAt !== null && b.tick >= againAt) keep('again', state)
      if (afterAt !== null && b.tick >= afterAt) keep('after', act)
      if (homeAt !== null && b.tick >= homeAt) keep('home-after', act)
      if (!kept.has('near') && b.tick % 3 === 0 && keycapsOf(act).some((c) => c.near)) keep('near', act)
      const step = nextBreachStep(state, NIGHT_PLAYERS[profile], 'escape', profile, mind)
      mind = step.mind
      const next = advanceGame(state, { act: 'breach', input: step.input })
      if (!next.ok) throw new Error(`refused: ${JSON.stringify(next.refusal)}`)
      for (const e of next.events) {
        const kind = e.kind as string
        if (kind === 'memberJoined') keep('join', ring[0]!)
        // Look round twenty: 3 s before the first hit that hurts you, before the first man's scene, and the tick of the first tell.
        if (kind === 'hurt') keep('hurt', ring[0]!)
        if (kind === 'guardSaves') keep(++saves === 1 ? 'save' : `save-${saves}`, ring[0]!)
        if (kind === 'tell') keep('tell', next.state as BreachAct)
        if (kind === 'relayOn' || kind === 'jobPulled') {
          keep('pull', ring[0]!)
          afterAt ??= b.tick + 5 * TICK_HZ
        }
        if (kind === 'lastSocket') {
          keep('home', ring[0]!)
          homeAt ??= b.tick + 4 * TICK_HZ
        }
        if (e.kind === 'reloaded' && e.nightLost && againAt === null) againAt = b.tick + 2 * TICK_HZ
      }
      state = next.state
    }
    console.log(`${name} ${profile}${tag}: ${state.act} after ${state.act === 'breach' ? (state.breach.tick / TICK_HZ).toFixed(0) : '?'} s; kept ${[...kept].join(', ')}`)
  }
}
