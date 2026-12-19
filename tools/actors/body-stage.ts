// Usage: node tools/actors/body-stage.ts <out dir> [--parks compact,sprawling,exposed] [--metres 15,25,40] [--kinds velociraptor,dilophosaurus] [--poses face,cross,coming] [--after 30]
// Round ten, step 2 ("a raptor that can be seen where it stands, 15 to 40 m, at night"; feel: "a raptor hit at 18 m in the
// dark is almost invisible; only a pale splash at the sight shows"): plays each reference park's night `after` seconds past
// the map as the first-timer walks it, takes one living animal of each kind and stands it on lit ground (beside a lamp that
// is on) and on dark ground (no lamp on within 12 m, off the water), and
// stands the player at each distance from it on open ground with a clear line (no sight-blocking collider, nothing taller
// than 0.3 m near the line), eye level, looking at it. Each spot is written in each pose: `face`, risen and warning you
// (05 rule 4, as a pack a horn calls stands; a warning one is drawn facing you whatever its heading), `cross`, walking
// across your line side on (R135's crossing raptor), and `coming`, stalking at you (the low body feel's shot met at 18 m). Every other living animal is moved where it cannot be drawn (out past the night's far
// shapes), so the frames' masks hold the one. Writes body-<park>-<kind>-<lit|dark>-<pose>-<metres>m.json for
// body-frames.ts.
import { mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import type { Actor, ActorAttention } from '../../src/contract/breach.ts'
import { assetSpec } from '../../src/contract/asset-names.ts'
import type { BreachAct, GameState } from '../../src/contract/game.ts'
import { HUNTER_SIGHT } from '../../src/core/data/animals.ts'
import { FAR_SHAPES } from '../../src/core/data/look.ts'
import { TICK_HZ } from '../../src/core/data/scale.ts'
import { advanceGame } from '../../src/core/game.ts'
import { raycast } from '../../src/core/geom/ray.ts'
import { FRESH_MIND, nextBreachStep, type BotMind } from '../../src/core/scripted/breachBot.ts'
import { cutAt } from '../../src/core/testing/cut.ts'
import { NIGHT_PLAYERS } from '../../src/core/testing/night.ts'
import { breachScenery, breachView } from '../../src/core/view/firstPersonView.ts'
import { levelColliders } from '../../src/level/geometry.ts'
import { buildReferencePark } from '../test-door/parks.ts'

const args = process.argv.slice(2)
const flag = (name: string): string | null => {
  const i = args.indexOf(name)
  return i >= 0 ? (args[i + 1] ?? null) : null
}
const [outDir] = args.filter((a, i) => !a.startsWith('--') && !(i > 0 && args[i - 1]!.startsWith('--')))
if (!outDir) throw new Error('usage: node tools/actors/body-stage.ts <out dir>')
const parks = (flag('--parks') ?? 'compact,sprawling,exposed').split(',') as ('compact' | 'sprawling' | 'exposed')[]
const metres = (flag('--metres') ?? '15,25,40').split(',').map(Number)
const kinds = (flag('--kinds') ?? 'velociraptor,dilophosaurus').split(',')
const after = Number(flag('--after') ?? 30)
const poses = (flag('--poses') ?? 'face,cross,coming').split(',')
mkdirSync(outDir, { recursive: true })

type Vec = { x: number; z: number }
/** Facing as the rules keep it: yaw 0 looks along -Z, so an actor faces the way (−sin, −cos). */
const yawToward = (from: Vec, to: Vec): number => Math.atan2(-(to.x - from.x), -(to.z - from.z))
/** Risen, warning you by sight 1 s into its warning (eyes-stage.ts `risen`). */
const RISEN: ActorAttention = { state: 'warning', seconds: 0, by: 'sight', noticed: HUNTER_SIGHT.warnSeconds + 1, warned: 1 }
/** Stalking at you (eyes-stage.ts `coming`). */
const COMING: ActorAttention = { state: 'hostile', seconds: HUNTER_SIGHT.hostileForSeconds, by: 'sight', noticed: HUNTER_SIGHT.hostileSeconds }
/** Walking about, paying you no mind. */
const CROSSING: ActorAttention = { state: 'ignoring', seconds: 0, by: null, noticed: 0 }
/** Lit: a spot this far from a lamp that is on. Dark: none on within `DARK_METRES`, and no water within `DRY_METRES`. */
const LIT_METRES = 3
const DARK_METRES = 12
const DRY_METRES = 20

function played(park: (typeof parks)[number]): BreachAct {
  let state: GameState = cutAt(buildReferencePark(park)).act
  let mind: BotMind = FRESH_MIND
  let n = 0
  while (state.act === 'breach' && n < after * TICK_HZ) {
    if (state.breach.opening === null) n++
    const step = nextBreachStep(state, NIGHT_PLAYERS.firstTimer, 'escape', 'firstTimer', mind)
    mind = step.mind
    const next = advanceGame(state, { act: 'breach', input: step.input })
    if (!next.ok) throw new Error(`${park}: a step was refused`)
    state = next.state
  }
  if (state.act !== 'breach') throw new Error(`${park}: the night ended before ${after} s`)
  return state
}

let written = 0
for (const park of parks) {
  const state = played(park)
  const b = state.breach
  const colliders = levelColliders(state.level)
  const standing = breachScenery(state.level, state.park).entities.flatMap((e) => {
    const [w, h, l] = assetSpec(e.asset).size
    if (e.asset.startsWith('ground.') || h * e.scale <= 0.3) return []
    return [{ x: e.at.x, z: e.at.z, reach: (e.length ?? Math.max(w, l) * e.scale) / 2 }]
  })
  const hidden = (a: Vec, m: Vec): boolean => {
    const dx = m.x - a.x, dz = m.z - a.z
    const length2 = dx * dx + dz * dz
    return standing.some((s) => {
      const t = Math.max(0, Math.min(1, ((s.x - a.x) * dx + (s.z - a.z) * dz) / length2))
      return Math.hypot(a.x + t * dx - s.x, a.z + t * dz - s.z) < s.reach + 0.5
    })
  }
  const free = (at: Vec, r = 0.6): boolean => raycast(colliders, at, { x: 1, z: 0 }, r) === null && raycast(colliders, at, { x: -1, z: 0 }, r) === null && raycast(colliders, at, { x: 0, z: 1 }, r) === null && raycast(colliders, at, { x: 0, z: -1 }, r) === null
  const clear = (a: Vec, m: Vec): boolean => {
    const gap = Math.hypot(m.x - a.x, m.z - a.z)
    return raycast(colliders, a, { x: (m.x - a.x) / gap, z: (m.z - a.z) / gap }, gap - 0.5, (c) => c.blocksSight) === null && !hidden(a, m)
  }
  const water = breachScenery(state.level, state.park).entities.filter((e) => e.asset === 'ground.water').map((e) => ({ x: e.at.x, z: e.at.z }))
  const lamps = breachView(state, []).lamps.filter((l) => l.on).map((l) => ({ x: l.at.x, z: l.at.z }))
  const nearestLamp = (at: Vec): number => Math.min(Infinity, ...lamps.map((l) => Math.hypot(l.x - at.x, l.z - at.z)))
  // Every spot of the park on a 2 m grid, as lit (beside a lamp) or dark (none near), nearest the middle of the lamps first.
  const xs = lamps.map((l) => l.x), zs = lamps.map((l) => l.z)
  const mid = { x: xs.reduce((s, x) => s + x, 0) / Math.max(1, xs.length), z: zs.reduce((s, z) => s + z, 0) / Math.max(1, zs.length) }
  const grounds: Record<'lit' | 'dark', Vec[]> = { lit: [], dark: [] }
  for (const l of lamps) for (let i = 0; i < 8; i++) grounds.lit.push({ x: l.x + LIT_METRES * Math.sin((i * Math.PI) / 4), z: l.z + LIT_METRES * Math.cos((i * Math.PI) / 4) })
  for (let gx = -60; gx <= 60; gx++) for (let gz = -60; gz <= 60; gz++) {
    const at = { x: mid.x + gx * 2, z: mid.z + gz * 2 }
    if (nearestLamp(at) >= DARK_METRES && water.every((w) => Math.hypot(w.x - at.x, w.z - at.z) >= DRY_METRES)) grounds.dark.push(at)
  }
  grounds.dark.sort((p, q) => Math.hypot(p.x - mid.x, p.z - mid.z) - Math.hypot(q.x - mid.x, q.z - mid.z))
  for (const kind of kinds) {
    const animal = b.actors.find((a) => a.kind === kind && a.mode !== 'dead')
    if (!animal) {
      console.log(`${park}: no living ${kind}`)
      continue
    }
    for (const ground of ['lit', 'dark'] as const) {
      // The first spot with standing room and, at every distance, a bearing with a clear line to it.
      let found: { spot: Vec; at: Map<number, Vec> } | null = null
      for (const spot of grounds[ground]) {
        if (!free(spot, 1)) continue
        const at = new Map<number, Vec>()
        for (const d of metres) {
          for (let i = 0; i < 72; i++) {
            const turn = (2 * Math.PI * i) / 72
            const p = { x: spot.x + d * Math.sin(turn), z: spot.z + d * Math.cos(turn) }
            if (!free(p) || !clear(p, spot)) continue
            at.set(d, p)
            break
          }
          if (!at.has(d)) break
        }
        if (at.size === metres.length) {
          found = { spot, at }
          break
        }
      }
      if (!found) {
        console.log(`${park} ${kind} ${ground}: no spot with a clear line at ${metres.join(', ')} m`)
        continue
      }
      const { spot } = found
      for (const [d, at] of found.at) {
        for (const pose of poses) {
          const yaw = yawToward(spot, at) + (pose === 'cross' ? Math.PI / 2 : 0)
          const attention = [...b.attention]
          // The rest are stood past the far shapes' reach (FAR_SHAPES.toMetres), where nothing of them is drawn.
          const away = FAR_SHAPES.toMetres * 3
          const actors: Actor[] = b.actors.map((a, i) => {
            if (a.id === animal.id) {
              attention[a.id] = pose === 'coming' ? COMING : pose === 'cross' ? CROSSING : RISEN
              return { ...a, at: { ...a.at, x: spot.x, z: spot.z }, mode: pose === 'coming' ? 'stalk' : pose === 'cross' ? 'wander' : 'feeding', timer: 0, facing: yaw }
            }
            return a.mode === 'dead' ? a : { ...a, at: { ...a.at, x: at.x + away + i * 4, z: at.z + away } }
          })
          const staged = { ...state, breach: { ...b, actors, attention, holding: null, flares: 0, map: b.map === null ? null : { ...b.map, raisedSeconds: 0, circle: null, knocked: false }, player: { ...b.player, at, yaw: yawToward(at, spot), pitch: 0 } } }
          const file = `body-${park}-${kind}-${ground}-${pose}-${d}m.json`
          writeFileSync(join(outDir, file), JSON.stringify(staged))
          written++
        }
        console.log(`${park} ${kind} a${animal.id} ${ground} at ${spot.x.toFixed(1)},${spot.z.toFixed(1)} (lamp ${nearestLamp(spot).toFixed(1)} m), ${d} m: player ${at.x.toFixed(1)},${at.z.toFixed(1)}`)
      }
    }
  }
}
console.log(`${written} states in ${outDir}`)
