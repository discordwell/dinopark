/**
 * What moves in an area besides its pens and its people: the herds on its ranges, the jeeps among them and the riders round
 * the loop. Drawn only: where each stands is the screen's, how many there are is the rules'.
 */
import { Group, type Object3D } from 'three'
import { batchCopies, setCoat } from '../../assets/looks/brochure/index.ts'
import { areaPiece } from '../../assets/looks/brochure/areas/hearts.ts'
import { Cut } from '../../assets/looks/brochure/ink.ts'
import { saddle } from '../../assets/looks/brochure/island/facilities.ts'
import { lookStock } from '../../assets/looks/brochure/index.ts'
import { getAsset } from '../../assets/registry.ts'
import { assetSpec } from '../../contract/asset-names.ts'
import type { AssetInstance } from '../../contract/assets.ts'
import type { SpeciesId } from '../../contract/park.ts'
import { CELL_WORLD_METRES as M } from '../../core/data/scale.ts'
import { HEART } from '../../core/data/areas.ts'
import { SPECIES } from '../../core/data/species.ts'
import { herdLook } from '../../core/areas/range.ts'
import type { AreaReading } from '../../core/areas/reading.ts'
import { bornCoat, lookKey, lookOf, type Genes } from '../../core/data/genes.ts'
import { W, xOf, yOf } from '../../core/frontback/park.ts'
import { createRng, type Rng } from '../../core/rng.ts'
import { mid } from './areaEntities.ts'

/** Heads drawn of a herd at most: past it the range's sign carries the count. */
const MOST = 26

interface Mover { readonly asset: AssetInstance; readonly batch: string; x: number; z: number; facing: number; tx: number; tz: number; rest: number; speed: number; readonly phase: number; readonly kind: 'prey' | 'hunter' | 'jeep'; /** Null for a jeep. */ readonly species: SpeciesId | null }

interface Flock { readonly key: string; readonly movers: Mover[]; readonly cells: readonly number[]; readonly rng: Rng; focus: number; until: number }

export interface Herds {
  /** Moves everything on by `seconds` and draws it, the jeeps and the riders home when it is not `open`, animals `grow` times life size; true when who is drawn changed. */
  draw(area: AreaReading, seconds: number, grow: number, open: boolean): boolean
  readonly root: Object3D
  dispose(): void
}

/** One of a kind, or of a herd that takes after its founders (range.ts herdLook). */
const animal = (s: SpeciesId, g?: Genes): AssetInstance => {
  const a = getAsset(SPECIES[s].asset, assetSpec(SPECIES[s].asset).size, 0, 'builder', g && lookOf(s, g))
  if (g?.coat) setCoat(a, bornCoat(g))
  return a
}

/** An animal under a rider: the stables' saddle, and a guest on it. */
function mounted(s: SpeciesId, outfit: number): AssetInstance {
  const a = animal(s)
  const seat = new Cut(lookStock('builder'))
  saddle(seat)
  const [, high] = assetSpec(SPECIES[s].asset).size
  const on = seat.finish()
  // The saddle is cut for a triceratops 3.9 m tall: it sits as high on another as its back is.
  const k = Math.max(0.5, Math.min(1.5, high / 3.9)) * (s === 'gallimimus' ? 0.62 : 1)
  on.scale.setScalar(k)
  if (s === 'gallimimus') on.position.y = high * 0.62 - 2.96 * k
  if (s === 'diplodocus') on.position.y = 1.1
  a.root.add(on)
  const rider = getAsset('person.guest', assetSpec('person.guest').size, outfit)
  rider.setPose('idle', 0)
  rider.root.position.set(0, on.position.y + 3.1 * k - 0.75, -0.4 * k)
  a.root.add(rider.root)
  return a
}

export function createHerds(parent: Object3D): Herds {
  const root = new Group()
  parent.add(root)
  let flocks: Flock[] = []
  let riders: { asset: AssetInstance; batch: string; phase: number }[] = []
  let ridersKey = ''
  let batch: ReturnType<typeof batchCopies> | null = null
  let clock = 0
  const cellOfPoint = (x: number, z: number): number => Math.floor(z / M) * W + Math.floor(x / M)
  const place = (f: Flock, m: Mover): void => {
    // A new place to walk to: near where the herd is making for, anywhere on the range for a jeep.
    const from = m.kind === 'jeep' ? f.cells[f.rng.int(f.cells.length)]! : f.cells.reduce((a, c, i) => (i % 3 === f.rng.int(3) && Math.hypot(xOf(c) - xOf(f.focus), yOf(c) - yOf(f.focus)) < 3.6 ? c : a), f.focus)
    m.tx = (xOf(from) + 0.15 + 0.7 * f.rng.next()) * M
    m.tz = (yOf(from) + 0.15 + 0.7 * f.rng.next()) * M
  }
  const release = (): void => { batch?.root.removeFromParent(); batch?.dispose(); batch = null }
  const sync = (a: AreaReading): boolean => {
    let changed = false
    const next: Flock[] = []
    for (const r of a.ranges) {
      const look = herdLook(r.range.founders), wears = look ? `${lookKey(look)}/${bornCoat(look) ?? ''}` : ''
      const n = Math.min(MOST, r.range.prey?.n ?? 0), h = Math.min(MOST >> 1, r.range.pack?.n ?? 0), jeeps = r.jeeps && r.wanted > 2 ? 1 + Math.min(2, Math.floor(r.wanted / 14)) : 0
      const key = `${r.range.id}:${r.range.prey?.kind}:${n}:${r.range.pack?.kind}:${h}:${jeeps}:${r.ground.cells.length}:${r.ground.cells[0]}:${wears}`
      const was = flocks.find((f) => f.key.split(':')[0] === String(r.range.id))
      if (was?.key === key) { next.push(was); continue }
      changed = true
      const cells = r.ground.cells.filter((c) => a.area.site.terrain[c] !== 'water')
      const f: Flock = { key, movers: [], cells, rng: createRng(a.area.site.mapSeed * 31 + r.range.id * 7 + n), focus: was && cells.includes(was.focus) ? was.focus : cells[Math.floor(cells.length / 2)]!, until: 0 }
      const want: [Mover['kind'], SpeciesId | null, string, number, () => AssetInstance, number][] = [
        ['prey', r.range.prey?.kind ?? null, `h:${r.range.prey?.kind}${wears}`, n, () => animal(r.range.prey!.kind, look), 1.6],
        ['hunter', r.range.pack?.kind ?? null, `h:${r.range.pack?.kind}`, h, () => animal(r.range.pack!.kind), 2.4],
        ['jeep', null, 'jeep', jeeps, () => areaPiece('jeep'), 7],
      ]
      for (const [kind, species, id, count, make, speed] of want) {
        const had = was?.movers.filter((m) => m.kind === kind && m.batch === id) ?? []
        for (let i = 0; i < count; i++) {
          const old = had.shift()
          if (old && cells.includes(cellOfPoint(old.x, old.z))) { f.movers.push(old); continue }
          old?.asset.dispose()
          const c = cells[f.rng.int(cells.length)]!
          const m: Mover = { asset: make(), batch: id, x: mid(c).x, z: mid(c).z, facing: f.rng.next() * 6, tx: 0, tz: 0, rest: f.rng.next() * 6, speed: speed * (0.8 + 0.4 * f.rng.next()), phase: f.rng.next() * 5, kind, species }
          place(f, m)
          f.movers.push(m)
        }
        for (const m of had) m.asset.dispose()
      }
      next.push(f)
    }
    for (const f of flocks) if (!next.includes(f) && !next.some((g) => g.key.split(':')[0] === f.key.split(':')[0])) { changed = true; for (const m of f.movers) m.asset.dispose() }
    flocks = next
    const saddled = a.ride ? a.ride.saddled.flatMap((id) => a.area.site.pens.find((p) => p.id === id)?.species ?? []) : []
    const rk = a.area.ride ? saddled.slice(0, 7).join() : ''
    if (rk !== ridersKey) {
      changed = true
      for (const r of riders) r.asset.dispose()
      riders = rk ? saddled.slice(0, 7).map((s, i) => ({ asset: mounted(s, i % 12), batch: `r:${s}:${i}`, phase: i / Math.min(7, saddled.length) })) : []
      ridersKey = rk
    }
    if (changed) {
      release()
      const copies = [...flocks.flatMap((f) => f.movers.map((m) => ({ key: m.batch, asset: m.asset }))), ...riders.map((r) => ({ key: r.batch, asset: r.asset }))]
      if (copies.length) { batch = batchCopies(copies); root.add(batch.root) }
    }
    return changed
  }
  return {
    root,
    draw(a, seconds, grow, open) {
      const changed = sync(a)
      clock += seconds
      for (const f of flocks) {
        if (clock > f.until) { f.until = clock + 9 + f.rng.next() * 10; f.focus = f.cells[f.rng.int(f.cells.length)]! }
        for (const m of f.movers) {
          const dx = m.tx - m.x, dz = m.tz - m.z, d = Math.hypot(dx, dz)
          const [, , long] = assetSpec(m.species ? SPECIES[m.species].asset : 'prop.jeep').size
          let walking = false
          if (m.rest > 0) m.rest -= seconds
          else if (d < 1.5) { m.rest = m.kind === 'jeep' ? 4 : 1 + f.rng.next() * 6; place(f, m) }
          else {
            const step = Math.min(d, m.speed * seconds * (grow > 1.6 ? 1.5 : 1)), want = Math.atan2(dx, dz)
            const turn = Math.atan2(Math.sin(want - m.facing), Math.cos(want - m.facing))
            m.facing += Math.max(-2.4 * seconds, Math.min(2.4 * seconds, turn))
            const nx = m.x + (dx / d) * step, nz = m.z + (dz / d) * step
            // Round water, not over it.
            if (f.cells.includes(cellOfPoint(nx, nz))) { m.x = nx; m.z = nz; walking = true } else place(f, m)
          }
          const s = m.kind === 'jeep' ? (open ? 0.21 * Math.max(1.2, grow) : 0) : grow * (long > 8 ? 0.75 : 1)
          m.asset.root.position.set(m.x, 0.05, m.z)
          m.asset.root.rotation.y = m.facing
          m.asset.root.scale.setScalar(s)
          if (m.kind !== 'jeep') m.asset.setPose(walking ? 'walk' : m.rest > 3 && m.asset.clips.includes('eat') ? 'eat' : 'idle', clock * (walking ? 1 : 0.7) + m.phase)
        }
      }
      const line = a.area.ride
      if (line && riders.length) {
        // Once round in the time a walk takes, resting in the yard before the next.
        const lap = line.length * M, pace = 6.5
        for (const r of riders) {
          const at = ((clock * pace) / lap + r.phase) % 1.18
          const s = Math.min(line.length - 1.001, at * line.length)
          const home = at >= 1 || !open
          const i = Math.floor(s), a0 = mid(line[i]!), a1 = mid(line[Math.min(line.length - 1, i + 1)]!), k = s - i
          const x = a0.x + (a1.x - a0.x) * k, z = a0.z + (a1.z - a0.z) * k
          if (!home) { r.asset.root.position.set(x, 0.1, z); const want = Math.atan2(a1.x - a0.x, a1.z - a0.z), was = r.asset.root.rotation.y; r.asset.root.rotation.y = was + Math.atan2(Math.sin(want - was), Math.cos(want - was)) * Math.min(1, seconds * 5) }
          else r.asset.root.position.set(mid(line[0]!).x + 18 + r.phase * 40, 0.1, mid(line[0]!).z - 40)
          r.asset.root.scale.setScalar(Math.min(grow, 2.4) * 0.85)
          r.asset.setPose(home ? 'idle' : 'walk', clock * 1.1 + r.phase * 9)
        }
      }
      batch?.update()
      return changed
    },
    dispose() {
      release()
      for (const f of flocks) for (const m of f.movers) m.asset.dispose()
      for (const r of riders) r.asset.dispose()
      root.removeFromParent()
    },
  }
}
