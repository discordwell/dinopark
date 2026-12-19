// Usage: node tools/actors/eyes-stage.ts <state.json> <out dir> [--metres 48,36,24] [--packs 2] [--kills 0,1] [--tag name] [--pack id] [--stay] [--loose] [--others] [--best]
// Round seven, step 1 (05 rule 4: "eyes show at 48 m"; a pair for each raptor of a pack that faces the player, countable at
// 48, 36 and 24 m at 320 by 180): moves a whole raptor pack of a played breach state, laid out as the rules laid it, to open
// ground and stands the player at each distance from its middle with a clear line to every member (sight-blocking colliders,
// as fireRay) and no other living animal within EYES.showMetres + 12 m, looking at the pack's middle, every member turned to face the player, and writes
// the pack in each of the three states 05 names: `still` (feeding, ignoring you), `risen` (warning you by sight, 1 s into
// its warning) and `coming` (hostile, stalking). With --kills 1 a second set has one member dead where it stood, so a pair
// and two pairs are both counted. Nothing standing (scenery taller than 0.3 m) lies near a line from the player to a member,
// and the player stands with only the rifle (R153 took the flares, whose red light reddened every pair). Each state is eyes-<tag>-p<pack>-<state>-<metres>m-k<kills>-n<raptors>.json (tag: the state file's name) for eyes-frames.ts.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import type { Actor, ActorAttention } from '../../src/contract/breach.ts'
import { assetSpec } from '../../src/contract/asset-names.ts'
import type { GameState } from '../../src/contract/game.ts'
import { HUNTER_SIGHT } from '../../src/core/data/animals.ts'
import { EYES } from '../../src/core/data/look.ts'
import { raycast } from '../../src/core/geom/ray.ts'
import { breachScenery } from '../../src/core/view/firstPersonView.ts'
import { levelColliders } from '../../src/level/geometry.ts'

const args = process.argv.slice(2)
const flag = (name: string): string | null => {
  const i = args.indexOf(name)
  return i >= 0 ? (args[i + 1] ?? null) : null
}
const [stateFile, outDir] = args
if (!stateFile || !outDir) throw new Error('usage: node tools/actors/eyes-stage.ts <state.json> <out dir>')
const metres = (flag('--metres') ?? '48,36,24').split(',').map(Number)
const packsWanted = Number(flag('--packs') ?? 2)
const kills = (flag('--kills') ?? '0,1').split(',').map(Number)
const tag = flag('--tag') ?? stateFile.replace(/^.*\//, '').replace(/\.json$/, '')
const state = JSON.parse(readFileSync(stateFile, 'utf8')) as Extract<GameState, { act: 'breach' }>
const b = state.breach
const colliders = levelColliders(state.level)
/** What stands taller than a raptor's eye feeding (fences, posts, tables) and could hide a pair on the print. */
const standing = breachScenery(state.level, state.park).entities.flatMap((e) => {
  const [w, h, l] = assetSpec(e.asset).size
  if (e.asset.startsWith('ground.') || h * e.scale <= 0.3) return []
  return [{ x: e.at.x, z: e.at.z, reach: (e.length ?? Math.max(w, l) * e.scale) / 2 }]
})
/** Whether anything standing comes within its reach and half a metre of the line from `a` to `b`. */
const hidden = (a: { x: number; z: number }, b: { x: number; z: number }): boolean => {
  const dx = b.x - a.x, dz = b.z - a.z
  const length2 = dx * dx + dz * dz
  return standing.some((s) => {
    const t = Math.max(0, Math.min(1, ((s.x - a.x) * dx + (s.z - a.z) * dz) / length2))
    return Math.hypot(a.x + t * dx - s.x, a.z + t * dz - s.z) < s.reach + 0.5
  })
}
mkdirSync(outDir, { recursive: true })

const RAPTORS = new Set(['velociraptor', 'dilophosaurus'])
const packs = new Map<number, Actor[]>()
for (const a of b.actors) if (a.pack !== null && RAPTORS.has(a.kind) && a.mode !== 'dead') packs.set(a.pack, [...(packs.get(a.pack) ?? []), a])
const only = flag('--pack')
/** --stay: the pack where the rules laid it, on its own ground (a warned raptor keeps to it, HUNTER_SIGHT.tetherMetres). */
const stay = args.includes('--stay')
/** --loose: as the night stands, with what grows and stands about and other animals near (a pack's own ground, step 2). */
const loose = args.includes('--loose')
/** --others (round nine): other animals may stand near, but nothing standing lies near a line to a member. */
const others = loose || args.includes('--others')
/** --best (round nine): of 72 bearings with no sight-blocking collider to a member, the one with the fewest behind standing scenery. */
const bestOf = args.includes('--best')
const whole = [...packs.entries()].filter(([id, members]) => members.length >= 2 && (only === null || id === Number(only)))

/** Facing as the rules keep it: yaw 0 looks along -Z (src/core/breach), so an actor faces the way (−sin, −cos). */
const yawToward = (from: { x: number; z: number }, to: { x: number; z: number }): number => Math.atan2(-(to.x - from.x), -(to.z - from.z))
const STATES = {
  still: (): Pick<Actor, 'mode'> & { att: ActorAttention } => ({ mode: 'feeding', att: { state: 'ignoring', seconds: 0, by: null, noticed: 0 } }),
  risen: () => ({ mode: 'feeding' as const, att: { state: 'warning' as const, seconds: 0, by: 'sight' as const, noticed: HUNTER_SIGHT.warnSeconds + 1, warned: 1 } }),
  coming: () => ({ mode: 'stalk' as const, att: { state: 'hostile' as const, seconds: HUNTER_SIGHT.hostileForSeconds, by: 'sight' as const, noticed: HUNTER_SIGHT.hostileSeconds } }),
}
let written = 0
let used = 0
const free = (at: { x: number; z: number }): boolean => raycast(colliders, at, { x: 1, z: 0 }, 0.5) === null && raycast(colliders, at, { x: -1, z: 0 }, 0.5) === null
const clearOfColliders = (a: { x: number; z: number }, m: { x: number; z: number }): boolean => {
  const gap = Math.hypot(m.x - a.x, m.z - a.z)
  return raycast(colliders, a, { x: (m.x - a.x) / gap, z: (m.z - a.z) / gap }, gap - 0.5, (c) => c.blocksSight) === null
}
const clear = (a: { x: number; z: number }, m: { x: number; z: number }): boolean => clearOfColliders(a, m) && (loose || !hidden(a, m))
for (const [pack, members] of whole) {
  if (used >= packsWanted) break
  const middle = { x: members.reduce((s, a) => s + a.at.x, 0) / members.length, z: members.reduce((s, a) => s + a.at.z, 0) / members.length }
  const offsets = members.map((m) => ({ x: m.at.x - middle.x, z: m.at.z - middle.z }))
  const ids = new Set(members.map((m) => m.id))
  const lonely = (at: { x: number; z: number }): boolean => others || b.actors.every((o) => ids.has(o.id) || o.mode === 'dead' || Math.hypot(o.at.x - at.x, o.at.z - at.z) >= EYES.showMetres + 12)
  // The pack is moved, as the rules laid it out, to the first open ground (a 4 m grid from the pack's own place outward)
  // with a clear view of every member from `d` metres.
  const spots: { d: number; at: { x: number; z: number }; to: { x: number; z: number } }[] = []
  for (const d of metres) {
    search: for (let ring = 0; ring < (stay ? 1 : 60); ring++) {
      for (let gx = -ring; gx <= ring; gx++)
        for (let gz = -ring; gz <= ring; gz++) {
          if (Math.max(Math.abs(gx), Math.abs(gz)) !== ring) continue
          const to = { x: middle.x + gx * 4, z: middle.z + gz * 4 }
          const placed = offsets.map((o) => ({ x: to.x + o.x, z: to.z + o.z }))
          if (!placed.every(free) || !lonely(to)) continue
          let best: { at: { x: number; z: number }; hides: number } | null = null
          for (let i = 0; i < (bestOf ? 72 : 24); i++) {
            const turn = (2 * Math.PI * i) / (bestOf ? 72 : 24)
            // The farthest member at `d` (EYES.showMetres is a hard edge: one past it shows no pair).
            const dir = { x: Math.sin(turn), z: Math.cos(turn) }
            const back = Math.max(...offsets.map((o) => -(o.x * dir.x + o.z * dir.z)))
            const at = { x: to.x + dir.x * (d - back), z: to.z + dir.z * (d - back) }
            if (!free(at) || !lonely(at)) continue
            if (bestOf) {
              // --best: no sight-blocking collider to any member; of those, the bearing with the fewest members behind standing scenery.
              if (!placed.every((m) => clearOfColliders(at, m))) continue
              const hides = placed.filter((m) => hidden(at, m)).length
              if (best === null || hides < best.hides) best = { at, hides }
              continue
            }
            if (!placed.every((m) => clear(at, m))) continue
            spots.push({ d, at, to })
            break search
          }
          if (best) {
            console.log(`  at ${d} m: ${best.hides} of ${placed.length} members behind standing scenery`)
            spots.push({ d, at: best.at, to })
            break search
          }
        }
    }
  }
  if (spots.length === 0) continue
  used++
  for (const { d, at, to } of spots) {
    for (const k of kills) {
      for (const [name, make] of Object.entries(STATES)) {
        const { mode, att } = make()
        const dead = new Set(members.slice(0, k).map((m) => m.id))
        const attention = [...b.attention]
        const actors = b.actors.map((a) => {
          const i = members.findIndex((m) => m.id === a.id)
          if (i < 0) return a
          const placed = { x: to.x + offsets[i]!.x, z: to.z + offsets[i]!.z }
          if (dead.has(a.id)) return { ...a, at: placed, mode: 'dead' as const, timer: 10 }
          attention[a.id] = att
          return { ...a, at: placed, mode, timer: 0, facing: yawToward(placed, at) }
        })
        const yaw = yawToward(at, to)
        const staged = { ...state, breach: { ...b, actors, attention, holding: null, map: b.map === null ? null : { ...b.map, raisedSeconds: 0, circle: null, knocked: false }, player: { ...b.player, at, yaw, pitch: 0 } } }
        const file = `eyes-${tag}-p${pack}-${name}-${d}m-k${k}-n${members.length - k}.json`
        writeFileSync(join(outDir, file), JSON.stringify(staged))
        written++
      }
    }
    console.log(`pack ${pack} (${members[0]!.kind} x${members.length}) moved to ${to.x.toFixed(1)},${to.z.toFixed(1)}, at ${d} m: player ${at.x.toFixed(1)},${at.z.toFixed(1)}`)
  }
}
console.log(`${written} states in ${outDir}`)
