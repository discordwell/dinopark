// Usage: node tools/actors/fell.ts [--parks compact,sprawling,exposed] [--players skilled,firstTimer] [--held 05]
// Lane/actors round nine, step 4 (on exposed 24386 "a low red mass hides the man's legs"): for every man of the detail who
// dies taking a hit in a reference park's night, what stands between your eye and where he falls (`Hit.fell`): a
// sight-blocking collider on the line (the rules' lineOfSight), still scenery taller than his knees (breachScenery,
// within its half width and LINE_METRES of the line, short of him), or an animal, alive or dead, within LINE_METRES of
// the line short of him (other than the one that struck). Prints each fall's distance and what hides it.
import type { BreachAct, GameState } from '../../src/contract/game.ts'
import type { Held05 } from '../../src/contract/level.ts'
import { assetSpec } from '../../src/contract/asset-names.ts'
import { TICK_HZ } from '../../src/core/data/scale.ts'
import { ALL_05, HELD_05 } from '../../src/core/data/held.ts'
import { holding05 } from '../../src/core/breach/held.ts'
import { lineOfSight } from '../../src/core/geom/ray.ts'
import { levelColliders } from '../../src/level/geometry.ts'
import { advanceGame } from '../../src/core/game.ts'
import { NIGHT_PLAYERS } from '../../src/core/testing/night.ts'
import { cutAt } from '../../src/core/testing/cut.ts'
import { REFERENCE_PARK_NAMES, type ReferenceParkName } from '../../src/core/testing/referenceParks.ts'
import { breachScenery } from '../../src/core/view/firstPersonView.ts'
import { FRESH_MIND, nextBreachStep, type BotMind } from '../../src/core/scripted/breachBot.ts'
import type { BreachProfile } from '../../src/core/data/bot.ts'
import { buildReferencePark } from '../test-door/parks.ts'

// The measure's own thresholds (a tool's, not the game's).
const LINE_METRES = 0.4
const KNEE_METRES = 0.5
const NIGHT_SECONDS_MAX = 60 * 60

const args = process.argv.slice(2)
const flag = (name: string): string | null => {
  const i = args.indexOf(name)
  return i >= 0 ? (args[i + 1] ?? null) : null
}
const parks = (flag('--parks')?.split(',') ?? REFERENCE_PARK_NAMES) as ReferenceParkName[]
const players = (flag('--players')?.split(',') ?? ['skilled', 'firstTimer']) as BreachProfile[]
const held: Held05 = flag('--held') === '05' ? ALL_05 : HELD_05

/** How far along the line a to b the point p is (0 to 1), and how far off it. */
function along(a: { x: number; z: number }, b: { x: number; z: number }, p: { x: number; z: number }): { t: number; off: number } {
  const dx = b.x - a.x, dz = b.z - a.z
  const l2 = dx * dx + dz * dz
  const t = l2 === 0 ? 0 : ((p.x - a.x) * dx + (p.z - a.z) * dz) / l2
  const c = Math.max(0, Math.min(1, t))
  return { t, off: Math.hypot(a.x + c * dx - p.x, a.z + c * dz - p.z) }
}

let falls = 0
let hidden = 0
for (const park of parks) {
  const start = holding05(cutAt(buildReferencePark(park)).act, held)
  const standing = breachScenery(start.level, start.park).entities.flatMap((e) => {
    const [w, h, l] = assetSpec(e.asset).size
    if (e.asset.startsWith('ground.') || h * e.scale <= KNEE_METRES) return []
    return [{ asset: e.asset, x: e.at.x, z: e.at.z, reach: (e.length ?? Math.max(w, l) * e.scale) / 2 }]
  })
  const colliders = levelColliders(start.level)
  for (const profile of players) {
    let state: GameState = start
    let mind: BotMind = FRESH_MIND
    for (let tick = 0; state.act === 'breach' && tick < NIGHT_SECONDS_MAX * TICK_HZ; tick++) {
      const before: BreachAct = state
      const step = nextBreachStep(state, NIGHT_PLAYERS[profile], 'escape', profile, mind)
      mind = step.mind
      const next = advanceGame(state, { act: 'breach', input: step.input })
      if (!next.ok) throw new Error(JSON.stringify(next.refusal))
      for (const ev of next.events) {
        if (ev.kind !== 'hit' || !ev.hit.fell || ev.hit.takenBy === 'player' || before.breach.opening !== null) continue
        falls++
        const eye = ev.you.at
        const man = ev.hit.fell.at
        const what: string[] = []
        if (!lineOfSight(colliders, eye, man)) what.push('a sight-blocking collider')
        for (const s of standing) {
          const { t, off } = along(eye, man, s)
          if (t > 0 && t < 0.95 && off < s.reach + LINE_METRES) what.push(s.asset)
        }
        const after = next.state.act === 'breach' ? next.state.breach : before.breach
        for (const a of after.actors) {
          if (a.id === ev.hit.by) continue
          const { t, off } = along(eye, man, a.at)
          if (t > 0 && t < 0.95 && off < LINE_METRES + 0.4) what.push(`${a.kind} ${a.mode}`)
        }
        if (what.length) hidden++
        const metres = Math.hypot(man.x - eye.x, man.z - eye.z)
        console.log(`  ${park} ${profile} ${(before.breach.tick / TICK_HZ).toFixed(1)} s member ${ev.hit.takenBy} falls ${metres.toFixed(1)} m off: ${what.length ? what.join(', ') : 'clear'}`)
      }
      state = next.state
    }
  }
}
console.log(`falls ${falls}, with something between your eye and him ${hidden}`)
