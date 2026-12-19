// Usage: node tools/actors/save-stage.ts <out dir> <played breach state files...> [--kind triceratops]
// Round ten, R140 (the guard who saves you; src/game/fp/save.ts): writes, per state, the moment the raptor on you would
// have killed and a man died for you instead, once per scene of Astra's (saveSide, saveShoulder, saveAhead, each also
// mirrored: `-r`), each with the first man with you whose roster place gives it (save.ts saveClipOf): the player turned to
// the first bearing whose ground the scene needs is clear of every collider (saveClearance), a raptor of the night dead
// 1.2 m ahead (the rules lay a striker dead where it landed), the man dead with his Hit (fell 3.5 m ahead, facing you,
// `by` the raptor) on this tick. tools/actors/rise-frames.ts --script stand:4 --fps 24 draws it.
// --kind <kind>: that animal of the night on you instead (Addendum 15: a large one alive, its stun drawn by stageStun),
// once from the left and once from the right.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { basename, join } from 'node:path'
import type { Hit } from '../../src/contract/breach.ts'
import type { BreachAct } from '../../src/contract/game.ts'
import { COMPANION } from '../../src/core/data/breach.ts'
import { raycast } from '../../src/core/geom/ray.ts'
import { assetSpec } from '../../src/contract/asset-names.ts'
import { breachScenery } from '../../src/core/view/firstPersonView.ts'
import { levelColliders } from '../../src/level/geometry.ts'
import { saveClearance } from '../../src/assets/looks/brochure/save.ts'
import { stunTracks } from '../../src/assets/looks/brochure/stun.ts'
import { saveArtOf } from '../../src/game/fp/save.ts'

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
  const open = (from: { x: number; z: number }, dir: { x: number; z: number }, metres: number) => metres <= 0 || raycast(colliders, from, dir, metres, () => true) === null
  // The art's ground (saveClearance: left, right, ahead, behind of the eye, the sides swapped when mirrored) is clear at this yaw.
  // Fences and rails have no collider but stand knee to chest high: a rail 5 m ahead hid the bodies (round ten's frames).
  // Each is a run of points along its width.
  const fences = breachScenery(state.level, state.park).entities
    .filter((e) => e.asset.startsWith('fence.') || e.asset.startsWith('gate.'))
    .flatMap((e) => {
      const half = assetSpec(e.asset).size[0] / 2
      const along = { x: Math.cos(e.facing), z: -Math.sin(e.facing) }
      return Array.from({ length: Math.ceil(half * 4) + 1 }, (_, i) => { const k = -half + i * 0.5; return { x: e.at.x + along.x * k, z: e.at.z + along.z * k } })
    })
  const fits = (y: number, [left, right, front, back]: readonly [number, number, number, number]) => {
    const ahead = { x: -Math.sin(y), z: -Math.cos(y) }
    const r = { x: Math.cos(y), z: -Math.sin(y) }
    const along = [0, front / 2, front].map((k) => ({ x: p.x + ahead.x * k, z: p.z + ahead.z * k }))
    const inside = (q: { x: number; z: number }) => {
      const dx = q.x - p.x, dz = q.z - p.z
      const a = dx * ahead.x + dz * ahead.z, s = dx * r.x + dz * r.z
      return a > -back && a < front && s > -left && s < right
    }
    return open(p, ahead, front) && open(p, { x: -ahead.x, z: -ahead.z }, Math.max(back, 1)) && along.every((o) => open(o, r, right) && open(o, { x: -r.x, z: -r.z }, left)) && !fences.some(inside)
  }
  const raptor = b.actors.find((a) => a.kind === kind && a.mode !== 'dead')
  if (!raptor) throw new Error(`${file}: no living ${kind}`)
  const asset = `animal.${kind}`
  const artOf = (m: number) => {
    const art = saveArtOf(`member:${m}`, asset)
    if (!art) throw new Error(`no scene is drawn for ${asset}`)
    return art
  }
  const large = artOf(0).art.kind === 'stun'
  // One man for each scene: the first with you whose roster place gives it.
  const sceneOf = (m: number) => (({ art, mirror }) => `${art.kind === 'pack' ? art.clip : kind}${mirror ? '-r' : ''}`)(artOf(m))
  const men = [...new Set(b.withYou.map(sceneOf))].map((scene) => b.withYou.find((m) => sceneOf(m) === scene)!)
  for (const member of men) {
    const { art, mirror } = artOf(member)
    const [l, r, f, k] = art.kind === 'pack' ? saveClearance[art.hunter][art.clip as 'saveSide'] : stunTracks[art.species].clearance
    const need: [number, number, number, number] = mirror ? [r, l, f, k] : [l, r, f, k]
    let yaw: number | null = null
    for (let i = 0; i < 72 && yaw === null; i++) if (fits((2 * Math.PI * i) / 72, need)) yaw = (2 * Math.PI * i) / 72
    if (yaw === null) {
      console.log(`${basename(file)} ${sceneOf(member)}: no open bearing`)
      continue
    }
    const ahead = { x: -Math.sin(yaw), z: -Math.cos(yaw) }
    const fell = { at: { x: p.x + ahead.x * COMPANION.stepInMetres, z: p.z + ahead.z * COMPANION.stepInMetres }, yaw: yaw + Math.PI }
    const hit: Hit = { tick: b.tick, cause: { kind: 'scatter' }, takenBy: member, died: true, fell, by: raptor.id }
    const actors = b.actors.map((a) => (a.id === raptor.id ? (large ? { ...a, at: { ...a.at, x: p.x + ahead.x * 6, z: p.z + ahead.z * 6 } } : { ...a, mode: 'dead' as const, timer: 0, rounds: 0, at: { ...a.at, x: p.x + ahead.x * 1.2, z: p.z + ahead.z * 1.2 } }) : a))
    const staged = { ...state, breach: { ...b, actors, hits: [...b.hits, hit], dead: [...b.dead, member], withYou: b.withYou.filter((m) => m !== member), holding: null, map: b.map === null ? null : { ...b.map, raisedSeconds: 0, circle: null, knocked: false }, player: { ...b.player, yaw, pitch: 0 } } }
    const name = `save-${basename(file, '.json')}-${sceneOf(member)}.json`
    writeFileSync(join(outDir, name), JSON.stringify(staged))
    console.log(`${name}: member ${member}, raptor a${raptor.id}, yaw ${((yaw * 180) / Math.PI).toFixed(0)}`)
  }
}
