// Usage: node tools/actors/save-stage.ts <out dir> <played breach state files...> [--kind triceratops]
// Round ten, R140 (the guard who saves you; src/game/fp/save.ts): writes, per state, the moment the raptor on you would
// have killed and a man died for you instead, once per sequence (from the left, the right and behind: a man with you whose
// roster place gives it, save.ts saveFromOf): the player turned to the bearing with the most open ground (no sight-blocking
// collider at all within 7 m ahead or on either side of the spot 3.5 m ahead, COMPANION.stepInMetres), a raptor of the night
// dead on that line 1.2 m ahead (the rules lay a striker dead where it landed), the man dead with his Hit (fell 3.5 m
// ahead, facing you, `by` the raptor) on this tick. tools/actors/rise-frames.ts --script stand:3.3 --fps 24 draws it.
// --kind <large kind> (Addendum 15): a large animal of the night on you instead, alive, its length beyond its head.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { basename, join } from 'node:path'
import type { Hit } from '../../src/contract/breach.ts'
import type { BreachAct } from '../../src/contract/game.ts'
import { COMPANION } from '../../src/core/data/breach.ts'
import { raycast } from '../../src/core/geom/ray.ts'
import { levelColliders } from '../../src/level/geometry.ts'
import { SAVE_FROMS, saveFromOf } from '../../src/game/fp/save.ts'

const args = process.argv.slice(2)
const kindAt = args.indexOf('--kind')
const kind = kindAt < 0 ? 'velociraptor' : args.splice(kindAt, 2)[1]!
const [outDir, ...files] = args
if (!outDir || files.length === 0) throw new Error('usage: node tools/actors/save-stage.ts <out dir> <played breach state files...>')
mkdirSync(outDir, { recursive: true })
for (const file of files) {
  const state = JSON.parse(readFileSync(file, 'utf8')) as BreachAct
  const b = state.breach
  const colliders = levelColliders(state.level)
  const p = b.player.at
  // Any collider, not only those that block sight: the bodies lie on open ground, none of them inside a low wall or rail.
  const open = (from: { x: number; z: number }, dir: { x: number; z: number }, metres: number) => raycast(colliders, from, dir, metres, () => true) === null
  // Yaw 0 looks along -Z; ahead is (−sin, −cos), right (cos, −sin).
  let yaw: number | null = null
  for (let i = 0; i < 72 && yaw === null; i++) {
    const y = (2 * Math.PI * i) / 72
    const ahead = { x: -Math.sin(y), z: -Math.cos(y) }
    const right = { x: Math.cos(y), z: -Math.sin(y) }
    const spot = { x: p.x + ahead.x * COMPANION.stepInMetres, z: p.z + ahead.z * COMPANION.stepInMetres }
    const back = { x: -ahead.x, z: -ahead.z }
    if (open(p, ahead, 7) && open(spot, right, 6) && open(spot, { x: -right.x, z: -right.z }, 6) && open(p, back, 2)) yaw = y
  }
  if (yaw === null) {
    console.log(`${basename(file)}: no open bearing`)
    continue
  }
  const ahead = { x: -Math.sin(yaw), z: -Math.cos(yaw) }
  const raptor = b.actors.find((a) => a.kind === kind && a.mode !== 'dead')
  if (!raptor) throw new Error(`${file}: no living ${kind}`)
  const large = kind !== 'velociraptor'
  // One man for each sequence: the first with you whose roster place gives it.
  const men = SAVE_FROMS.flatMap((from) => b.withYou.filter((m) => saveFromOf(`member:${m}`) === from).slice(0, 1))
  for (const member of men) {
    const fell = { at: { x: p.x + ahead.x * COMPANION.stepInMetres, z: p.z + ahead.z * COMPANION.stepInMetres }, yaw: yaw + Math.PI }
    const hit: Hit = { tick: b.tick, cause: { kind: 'scatter' }, takenBy: member, died: true, fell, by: raptor.id }
    const actors = b.actors.map((a) => (a.id === raptor.id ? (large ? { ...a, at: { ...a.at, x: p.x + ahead.x * 6, z: p.z + ahead.z * 6 } } : { ...a, mode: 'dead' as const, timer: 0, rounds: 0, at: { ...a.at, x: p.x + ahead.x * 1.2, z: p.z + ahead.z * 1.2 } }) : a))
    const staged = { ...state, breach: { ...b, actors, hits: [...b.hits, hit], dead: [...b.dead, member], withYou: b.withYou.filter((m) => m !== member), holding: null, map: b.map === null ? null : { ...b.map, raisedSeconds: 0, circle: null, knocked: false }, player: { ...b.player, yaw, pitch: 0 } } }
    const name = `save-${basename(file, '.json')}${large ? `-${kind}` : ''}-${saveFromOf(`member:${member}`)}.json`
    writeFileSync(join(outDir, name), JSON.stringify(staged))
    console.log(`${name}: member ${member}, raptor a${raptor.id}, yaw ${((yaw * 180) / Math.PI).toFixed(0)}`)
  }
}
