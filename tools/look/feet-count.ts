// Run by feet.ts beside this.
import { readFileSync } from 'node:fs'
import { basename } from 'node:path'
import * as T from 'three'
import { getAsset } from '../../src/assets/registry.ts'
import { assetSpec, type AssetName, type ClipName } from '../../src/contract/asset-names.ts'
import type { BreachAct } from '../../src/contract/game.ts'
import { advanceBreach } from '../../src/core/acts/breach.ts'
import { FRESH_DRIVER, nextDriverStep } from '../../src/core/scripted/driverBot.ts'
import { drawnNight } from '../actors/drawnBody.ts'
import { PACKS, SPECIES } from '../../src/core/data/species.ts'
import type { EntityView, FirstPersonView } from '../../src/contract/view.ts'
import { makeHorror } from '../../src/game/horror/index.ts'
import { dayLegs, legGaps, type LegGap } from './feetOf.ts'

const flags = new Map(process.argv.slice(2).map((x) => { const [k, w] = x.replace(/^--/, '').split('='); return [k!, w ?? ''] }))
const HZ = 30
interface At { readonly x: number; readonly z: number; readonly facing: number; readonly clip: ClipName; readonly clipTime: number; readonly more?: Partial<EntityView> }
type Way = (t: number) => At
const go = (speed: number, clip: ClipName, turn = 0): Way => (t) => {
  const facing = turn * t, r = turn === 0 ? 0 : speed / turn
  return { x: turn === 0 ? 0 : r * (1 - Math.cos(facing)), z: turn === 0 ? speed * t : r * Math.sin(facing), facing, clip, clipTime: t }
}
/** One way after another, each from where the last left it. */
const then = (...parts: readonly (readonly [seconds: number, way: Way])[]): Way => (t) => {
  let from = { x: 0, z: 0, facing: 0 }
  for (const [i, [seconds, way]] of parts.entries()) {
    const at = way(Math.min(t, i === parts.length - 1 ? Infinity : seconds)), s = Math.sin(from.facing), c = Math.cos(from.facing)
    const here = { ...at, x: from.x + at.x * c + at.z * s, z: from.z - at.x * s + at.z * c, facing: from.facing + at.facing }
    if (t < seconds || i === parts.length - 1) return here
    from = here
    t -= seconds
  }
  throw new Error('no way')
}
const stand = (clip: ClipName = 'idle'): Way => go(0, clip)
const spin = (rate: number): Way => (t) => ({ x: 0, z: 0, facing: rate * t, clip: 'idle', clipTime: t })
const snap = (by: number): Way => (t) => ({ x: 0, z: 0, facing: t > 0 ? by : 0, clip: 'idle', clipTime: t })
/** The rules' leap: its length at one pace, the clip's time running down to it. */
const leap = (speed: number): Way => (t) => ({ x: 0, z: speed * t, facing: 0, clip: 'leap', clipTime: Math.max(0, 0.625 - t) })
const side = (speed: number, clip: ClipName): Way => (t) => ({ x: speed * t, z: 0, facing: 0, clip, clipTime: t })
const back = (speed: number): Way => (t) => ({ x: 0, z: -speed * t, facing: 0, clip: 'walk', clipTime: t })

/** `top`: how fast the kind ever goes, metres a second (SPECIES, PACKS). */
const ways = (top: number): Readonly<Record<string, readonly [seconds: number, way: Way]>> => ({
  ...Object.fromEntries([0.4, 0.8, 1.6, 2.4].map((s) => [`walk ${s}`, [4, go(s, 'walk')]] as const)),
  ...Object.fromEntries([0.6, 0.8, 1].map((s) => [`run ${(s * top).toFixed(1)}`, [3, go(s * top, 'run')]] as const)),
  ...Object.fromEntries([1, 2.5].flatMap((turn) => [[`walk round ${turn}`, [4, go(1.6, 'walk', turn)]], [`run round ${turn}`, [3, go(0.85 * top, 'run', turn)]]] as const)),
  'turns on the spot': [3, spin(1.5)], 'spins on the spot': [2, spin(5)], 'thrown round': [2, then([0.6, stand()], [1.4, snap(Math.PI)])], 'thrown half round': [2, then([0.6, stand()], [1.4, snap(1.6)])],
  'goes, stops, goes': [6, then([1.5, go(2, 'walk')], [1.2, stand()], [1.5, go(1.2, 'walk')], [0.8, stand()], [1, go(0.85 * top, 'run')])], 'runs and stops': [3, then([1.5, go(top, 'run')], [1.5, stand()])],
  'runs, turns back': [3, then([1.2, go(0.85 * top, 'run')], [0.02, snap(Math.PI)], [1.8, go(0.85 * top, 'run')])], 'goes aside': [3, side(2, 'walk')], 'thrown aside': [2, then([0.6, stand()], [0.25, side(6, 'idle')], [1.1, stand()])], 'backs off': [3, back(1.6)],
  'growls, coils, leaps': [3, then([0.8, go(0.63 * top, 'run')], [0.9, stand('warn')], [0.625, leap(12)], [0.7, stand()])], 'runs and leaps': [2.6, then([0.8, go(top, 'run')], [0.625, leap(12)], [1.1, go(0.7 * top, 'run')])], 'leaps and is gone': [2.6, then([0.4, stand()], [0.625, leap(12)], [1.5, go(top, 'run', 2)])],
  'strikes as it stands': [2.6, then([0.6, stand()], [1, stand('attack')], [1, stand()])], 'strikes as it runs': [2.6, then([0.8, go(0.85 * top, 'run')], [0.8, go(3, 'attack')], [1, stand()])],
})

const view = (hit: boolean): FirstPersonView => ({ camera: { at: { x: 0, y: 1.65, z: 0 }, yaw: Math.PI, pitch: 0, fovDegrees: 52, walked: 0, hitSecondsAgo: null }, entities: [], lamps: [], lighting: 'breachNight', rain: true, hud: {}, sounds: [], moments: [], glints: [], struck: hit ? ['actor:1'] : [] } as unknown as FirstPersonView)
interface Told { most: number; where: string; frames: number; parted: number; slid: number; slidWhere: string }

function play(asset: AssetName, name: string, seconds: number, way: Way, told: Told, hits = false, pace = 1): void {
  const camera = new T.PerspectiveCamera(52, 16 / 9, 0.09, 200), root = new T.Group()
  const horror = makeHorror({ camera, root, viewport: new T.Vector2(320, 180), still: [], scenery: {} }), a = getAsset(asset, assetSpec(asset).size, 0, 'breach')
  root.add(a.root)
  let day: (() => LegGap[]) | null = null, was: T.Vector3[] = []
  for (let i = 0; i < seconds * HZ; i++) {
    const at = way((i / HZ) * pace), now = 1 + i / HZ, clip = a.clips.includes(at.clip) ? at.clip : ('idle' as ClipName)
    const e = { key: 'actor:1', asset, at: { x: at.x, y: 0, z: at.z }, facing: at.facing, clip, clipTime: at.clipTime, scale: 1, length: null, tint: 'none', ...at.more } as EntityView
    camera.position.set(at.x + 3, 1.65, at.z + 4)
    camera.updateMatrixWorld(true)
    horror.begin(view(hits && i === Math.round(seconds * HZ * 0.4)), now)
    a.root.position.set(at.x, 0, at.z)
    a.root.rotation.set(0, at.facing, 0)
    a.setPose(clip, at.clipTime)
    day ??= asset === 'animal.apex' ? dayLegs(a.root) : null
    horror.animal(e, a)
    root.updateMatrixWorld(true)
    let mesh: T.SkinnedMesh | undefined
    root.traverse((o) => void ((o as T.SkinnedMesh).isSkinnedMesh && (mesh = o as T.SkinnedMesh)))
    const gaps = mesh ? legGaps(asset, mesh) : day!()
    told.frames++
    if (gaps.some((g) => Math.max(g.knee, g.ankle, g.foot) > g.thick)) told.parted++
    for (const g of gaps) for (const k of ['knee', 'ankle', 'foot'] as const) if (g[k] > told.most) Object.assign(told, { most: g[k], where: `${name}, ${k} ${g.leg} at ${(i / HZ).toFixed(2)} s` })
    const feet = gaps.map((g) => g.at)
    // The day's legs of the tyrannosaur go by its clip: how they stand on the ground is not this look's.
    if (mesh && clip !== 'leap') feet.forEach((f, k) => { const d = was[k] && f.y < 0.01 && was[k].y < 0.01 ? Math.hypot(f.x - was[k].x, f.z - was[k].z) : 0; if (d > told.slid) Object.assign(told, { slid: d, slidWhere: `${name} at ${(i / HZ).toFixed(2)} s` }) })
    was = feet
  }
  horror.dispose()
  a.dispose()
}

const KINDS = { velociraptor: 'animal.velociraptor', dilophosaurus: 'animal.dilophosaurus', gallimimus: 'animal.gallimimus', compy: 'animal.compy', triceratops: 'animal.triceratops', stegosaurus: 'animal.stegosaurus', diplodocus: 'animal.diplodocus', tyrannosaurus: 'animal.apex' } as const
const TOP: Readonly<Record<keyof typeof KINDS, number>> = { ...Object.fromEntries(Object.values(SPECIES).map((k) => [k.id, k.breach.speedWorld])), ...Object.fromEntries(Object.values(PACKS).map((k) => [k.id, k.speedWorld])) } as never
const fresh = (): Told => ({ most: 0, where: '', frames: 0, parted: 0, slid: 0, slidWhere: '' })
const line = (kind: string, t: Told): string => `${kind.padEnd(14)} most ${t.most.toFixed(3)} m (${t.where})   parted ${t.parted} of ${t.frames} frames   slid ${t.slid.toFixed(3)} m (${t.slidWhere})`
const nights = flags.get('nights')
const CELLS: Readonly<Record<string, { from(cells: number[]): Uint8Array | Int16Array }>> = { kind: Uint8Array, owner: Int16Array, pathParent: Int16Array, laneParent: Int16Array }
/** A park's cells are written as objects (src/game/app/devStates.ts). */
const asWritten = (key: string, value: unknown): unknown => Object.hasOwn(CELLS, key) && typeof value === 'object' && value !== null && !Array.isArray(value) && '0' in value ? CELLS[key]!.from(Object.values(value) as number[]) : value
/** A night played on from a kept state by the scripted driver, every animal of it drawn as its screen draws it. */
function playOn(file: string, seconds: number): void {
  const first = JSON.parse(readFileSync(file, 'utf8'), asWritten) as BreachAct, drawn = drawnNight(first), by = new Map<string, Told>()
  let act = first, mind = FRESH_DRIVER
  for (let i = 0; i < seconds * HZ; i++) {
    const step = nextDriverStep(act, 0.7, mind, true)
    mind = step.mind
    const next = advanceBreach(act, step.input)
    if (!next.ok || next.state.act !== 'breach') break
    act = next.state
    drawn.frame(act, (e) => e.asset.startsWith('animal.'), 1 + i / HZ, next.events)
    for (const { key, asset, mesh } of drawn.skins()) {
      const t = by.get(asset) ?? fresh(), gaps = legGaps(asset, mesh)
      by.set(asset, t)
      t.frames++
      if (gaps.some((g) => Math.max(g.knee, g.ankle, g.foot) > g.thick)) t.parted++
      for (const g of gaps) for (const k of ['knee', 'ankle', 'foot'] as const) if (g[k] > t.most) Object.assign(t, { most: g[k], where: `${key}, ${k} ${g.leg} at ${(i / HZ).toFixed(2)} s` })
    }
  }
  drawn.dispose()
  for (const [asset, t] of by) console.log(`${basename(file, '.json').padEnd(22)} ${line(asset.slice(7), t).replace(/ {3}slid.*/, '')}`)
}
if (nights !== undefined) for (const file of nights.split(',')) playOn(file, Number(flags.get('seconds') ?? 14))
const want = nights !== undefined ? [] : flags.get('kinds')?.split(',') ?? Object.keys(KINDS)
for (const kind of want) {
  const asset = KINDS[kind as keyof typeof KINDS], all = fresh()
  const every = { ...ways(TOP[kind as keyof typeof KINDS]), ...Object.fromEntries(getAsset(asset, assetSpec(asset).size, 0, 'breach').clips.map((c) => [`clip ${c}`, [2.4, then([0.5, go(1.6, 'walk')], [1.4, stand(c as ClipName)], [0.5, stand()])]] as const)) }
  for (const [name, [seconds, way]] of Object.entries(every)) for (const hits of [false, true]) {
    const t = fresh()
    play(asset, hits ? `${name}, hit` : name, seconds, way, t, hits)
    if (flags.has('each') && t.parted > 0) console.log('  ', line(name + (hits ? ', hit' : ''), t))
    all.frames += t.frames
    all.parted += t.parted
    if (t.most > all.most) Object.assign(all, { most: t.most, where: t.where })
    if (t.slid > all.slid) Object.assign(all, { slid: t.slid, slidWhere: t.slidWhere })
  }
  console.log(line(kind, all))
}
