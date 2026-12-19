// Usage: node tools/actors/painted-stage.ts <out dir> [--parks compact,sprawling,exposed] [--metres 12,20]
// Lane/actors round fifteen, step 6 (R150, the owner: "if you spent forever painting a dinosaur, then that painted dinosaur
// should show up a lot"; core's LevelAnimal.coat): each test park's painted animal as its night has it once its opening is over (the first-timer's), the
// player stood `metres` from it with standing room and a clear line, facing it, everything else as the night left it. The
// coat comes from the level (the view's `coats`), not from the staging. Writes painted-<park>-<metres>m.json for
// tools/actors/scene-frames.ts, naming the animal and its coat in `_read` for tools/actors/coat-read.ts.
import { mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { raycast } from '../../src/core/geom/ray.ts'
import type { GameState } from '../../src/contract/game.ts'
import { TICK_HZ } from '../../src/core/data/scale.ts'
import { advanceGame } from '../../src/core/game.ts'
import { FRESH_MIND, nextBreachStep } from '../../src/core/scripted/breachBot.ts'
import { cutAt } from '../../src/core/testing/cut.ts'
import { NIGHT_PLAYERS } from '../../src/core/testing/night.ts'
import { REFERENCE_PARK_NAMES, type ReferenceParkName } from '../../src/core/testing/referenceParks.ts'
import { breachView } from '../../src/core/view/firstPersonView.ts'
import { levelColliders } from '../../src/level/geometry.ts'
import { buildReferencePark } from '../test-door/parks.ts'

const args = process.argv.slice(2)
const flag = (name: string): string | null => {
  const i = args.indexOf(name)
  return i >= 0 ? (args[i + 1] ?? null) : null
}
const out = args.find((a, i) => !a.startsWith('--') && !args[i - 1]?.startsWith('--'))
if (!out) throw new Error('usage: node tools/actors/painted-stage.ts <out dir>')
const parks = (flag('--parks')?.split(',') ?? REFERENCE_PARK_NAMES) as ReferenceParkName[]
const distances = (flag('--metres') ?? '12,20').split(',').map(Number)
mkdirSync(out, { recursive: true })
const yawToward = (from: { x: number; z: number }, to: { x: number; z: number }): number => Math.atan2(-(to.x - from.x), -(to.z - from.z))

for (const park of parks) {
  // The night past its opening, as the first-timer plays it (the opening's own scene holds the frame till then).
  let played: GameState = cutAt(buildReferencePark(park)).act
  let mind = FRESH_MIND
  for (let tick = 0; played.act === 'breach' && played.breach.opening !== null && tick < 120 * TICK_HZ; tick++) {
    const step = nextBreachStep(played, NIGHT_PLAYERS.firstTimer, 'escape', 'firstTimer', mind)
    mind = step.mind
    const next = advanceGame(played, { act: 'breach', input: step.input })
    if (!next.ok) throw new Error(JSON.stringify(next.refusal))
    played = next.state
  }
  const state = played
  if (state.act !== 'breach' || state.breach.opening !== null) throw new Error(`${park}: no night past its opening`)
  const b = state.breach
  const coats = breachView(state, []).coats ?? {}
  const [key, coat] = Object.entries(coats)[0] ?? []
  if (key === undefined) {
    console.log(`${park}: nothing painted`)
    continue
  }
  const at = key === 'headline' ? b.headline.at : b.actors.find((a) => `actor:${a.id}` === key)!.at
  const colliders = levelColliders(state.level)
  for (const metres of distances) {
    let eye: { x: number; z: number } | null = null
    for (let i = 0; i < 72 && eye === null; i++) {
      const turn = (2 * Math.PI * i) / 72
      const p = { x: at.x + Math.sin(turn) * metres, z: at.z + Math.cos(turn) * metres }
      const dir = { x: (at.x - p.x) / metres, z: (at.z - p.z) / metres }
      const room = raycast(colliders, p, { x: 1, z: 0 }, 0.5) ?? raycast(colliders, p, { x: -1, z: 0 }, 0.5)
      const wall = raycast(colliders, p, dir, metres - 2, (c) => c.blocksSight)
      if (!room && !wall) eye = p
    }
    if (eye === null) {
      console.log(`${park}: ${key} (${coat}) has no clear place ${metres} m off`)
      continue
    }
    const staged = { ...state, breach: { ...b, holding: null, map: b.map === null ? null : { ...b.map, raisedSeconds: 0, circle: null, knocked: false }, player: { ...b.player, at: eye, yaw: yawToward(eye, at), pitch: 0 } }, _read: { key, coat } }
    const file = join(out, `painted-${park}-${metres}m.json`)
    writeFileSync(file, JSON.stringify(staged))
    console.log(`${file}: ${key} painted ${coat} at ${at.x.toFixed(1)},${at.z.toFixed(1)}, you at ${eye.x.toFixed(1)},${eye.z.toFixed(1)}`)
  }
}
