/**
 * The island seen from high up is another drawing than near by (assets/looks/brochure/areas/high/): this says what of a zone is in it, keeps one of each, and lets it come in as he goes up. It is shapes and
 * no picture: nothing has to be taken the first time he looks at the whole island, and its lines are sharp at every height.
 *
 * It lies over all that is drawn from near, in the list of what is whole, for the gondolas, the plane and the jeeps are drawn over it (renderOrder 8 and on): the pale ground, then a clean depth, then the
 * drawing, by its own depth first wherever it is half there, or one would see into its houses.
 */
import { AddEquation, CustomBlending, DoubleSide, DstAlphaFactor, Group, LessEqualDepth, Mesh, OneFactor, OneMinusSrcAlphaFactor, ShaderMaterial, SrcAlphaFactor, type BufferGeometry, type WebGLRenderer } from 'three'
import { coatInk, coatTin, lookStock } from '../../assets/looks/brochure/index.ts'
import { planScale } from '../../assets/looks/brochure/day-pen.ts'
import { HighCut, type P, type V } from '../../assets/looks/brochure/areas/high/cut.ts'
import { landFromHigh, veilFromHigh, type HighLand } from '../../assets/looks/brochure/areas/high/land.ts'
import type { HighHouse, HighPlan } from '../../assets/looks/brochure/areas/high/plan.ts'
import { alarmFromHigh, zoneFromHigh } from '../../assets/looks/brochure/areas/high/zone.ts'
import type { Line } from '../../assets/looks/brochure/areas/land.ts'
import { lineInk } from '../../assets/looks/brochure/gondola/index.ts'
import { natural } from '../../assets/looks/brochure/island/portraits.ts'
import { assetSpec } from '../../contract/asset-names.ts'
import type { SpeciesId } from '../../contract/park.ts'
import { crossingsOn } from '../../core/areas/crossings.ts'
import { waysOn, zonesOn, type Area, type Isle } from '../../core/areas/state.ts'
import { NURSERY, SQUARE_M, areaSpec, heartOf, kindOf, zoneOf, type HeartId } from '../../core/data/areas.ts'
import { BUILDING_SIDE } from '../../core/data/frontBack.ts'
import { bornCoat } from '../../core/data/genes.ts'
import { isHunterKind } from '../../core/data/island.ts'
import { SQUARE_CELLS, colOf, rowOf, squareAt, squareIs } from '../../core/data/squares.ts'
import { stretchesOf } from '../../core/frontback/coaster.ts'
import { ropeAt, ropeOf } from '../../core/frontback/line.ts'
import { KIND, W, isPath, sideOf, xOf, yOf, type FbBuilding, type FbPen } from '../../core/frontback/park.ts'
import { DEEP, WIDE, type IsleGround } from '../../core/squares/ground.ts'
import { hotelKind } from './areaEntities.ts'
import { createWalkersFromHigh } from './walkersFromHigh.ts'

const M = SQUARE_M / SQUARE_CELLS
/** Half the view's height, metres: where it begins to come, where it is all there, and where what stands in it is as large as it gets. */
const COMES = { from: 320, all: 420, top: 1000 } as const
/** From here up a zone that has changed is drawn anew; nearer he builds, and each thing he sets down changes it. */
const READIES = 220
/** So long, seconds, he has not moved up or down, and it is all there or not at all, whichever is nearer: half of each is a stretch of the way and no picture to rest on. */
const RESTS = 0.12
/** Seconds it takes at the least from nothing to all of it: one notch of the wheel is a third of the way in height, and would be a jump. */
const TAKES = 0.3

/** Metres that anything of a zone reaches farther from high up than its own size. */
const GROWS = 60

const HOUSE: Readonly<Partial<Record<FbBuilding['kind'], HighHouse>>> = { visitorCenter: 'gate', lab: 'yard', yard: 'yard', station: 'station', control: 'control', shelter: 'shelter' }
const inkOf = (who: SpeciesId, coat: string | undefined): string => { const tin = coatTin(coat); return tin ? coatInk[tin] : natural[who] }
const LONG = (who: SpeciesId): number => assetSpec(who === 'tyrannosaurus' ? 'animal.apex' : `animal.${who}`).size[2] * planScale(who, COMES.from)
const penOf = (p: FbPen): HighPlan['pens'][number] => ({ x: xOf(p.corner) * M, z: yOf(p.corner) * M, side: sideOf(p) * M, who: p.species, ink: inkOf(p.species, p.coat ?? bornCoat(p.genes)), hunts: isHunterKind(p.species), long: LONG(p.species) })

/** Who is out, or may go at any moment, and where. */
export interface Alarm { readonly area: HeartId; readonly pens: readonly number[]; readonly out: boolean }

/** What there is of a zone to be drawn. */
export function planOf(isle: Pick<Isle, 'areas'>, area: Area): HighPlan {
  const { site, id } = area, s = areaSpec(id), squares = zonesOn(isle).find((z) => z.id === id)!.squares, his = new Set<number>()
  for (const q of squares) for (let y = 0; y < SQUARE_CELLS; y++) for (let x = 0; x < SQUARE_CELLS; x++) his.add((rowOf(q) * SQUARE_CELLS - s.z / M + y) * W + colOf(q) * SQUARE_CELLS - s.x / M + x)
  const lies = (what: (typeof site.terrain)[number]): ReadonlySet<number> => new Set([...his].filter((c) => site.terrain[c] === what && (site.kind[c] === KIND.free || what === 'water'))), mid = (c: number): P => [(xOf(c) + 0.5) * M, (yOf(c) + 0.5) * M]
  const walks: [P, P][] = []
  const walk = (c: number): boolean => his.has(c) && isPath(site.kind[c]!)
  for (const c of his) if (walk(c)) { if (xOf(c) < W - 1 && walk(c + 1)) walks.push([mid(c), mid(c + 1)]); if (walk(c + W)) walks.push([mid(c), mid(c + W)]) }
  const house = (what: HighHouse, x: number, y: number, w: number, d: number, high: number, nth = 0): HighPlan['houses'][number] => ({ what, x: (x + w / 2) * M, z: (y + d / 2) * M, w: w * M, d: d * M, high, nth })
  const houses: HighPlan['houses'][number][] = [], floors: HighPlan['floors'][number][] = []
  for (const p of heartOf(area).pieces) {
    if (p.what === 'strip' || p.what === 'rideYard' || p.what === 'jeepYard' || p.what === 'gorge' || p.what === 'nursery') floors.push({ what: p.what, x: (p.x + p.w / 2) * M, z: (p.y + p.d / 2) * M, w: p.w * M, d: p.d * M })
    else houses.push(house(p.what, p.x, p.y, p.w, p.d, p.highM))
  }
  for (const b of site.buildings) { const what = HOUSE[b.kind]; if (what) houses.push(house(what, xOf(b.corner), yOf(b.corner), BUILDING_SIDE, BUILDING_SIDE, 14)) }
  for (const r of area.resorts) if (!r.given) houses.push(house('resort', xOf(r.corner), yOf(r.corner), r.side, r.side, 36, hotelKind(r.id)))
  if (area.nursery) houses.push(house('lampHouse', xOf(area.nursery.corner), yOf(area.nursery.corner), NURSERY.side, NURSERY.side, 24))
  const ways = waysOn(isle), gates = [ways.halt(id), ...crossingsOn(isle).flatMap((c) => (c.a.id === id || c.b.id === id ? [c.at] : []))].map((p): P => [p.x - s.x, p.z - s.z])
  for (const c of crossingsOn(isle)) { const end = c.a.id === id ? c.a : c.b.id === id ? c.b : null; if (end) walks.push([mid(end.cell), [c.at.x - s.x, c.at.z - s.z]]) }
  return {
    kind: kindOf(id), nth: zoneOf(id).n, wide: W, cell: M, ground: his, water: lies('water'), woods: lies('forest'), rocks: lies('ridge'), gates, walks, ride: (area.ride ?? []).map(mid),
    pens: [...site.pens.map(penOf), ...site.grounds.flatMap((g) => (g.empty ? [{ ...penOf(g.empty.pen), who: null }] : []))],
    fields: area.ranges.map((r) => ({ cells: new Set(site.grounds.find((g) => g.id === r.id)?.cells ?? []), herds: [r.prey, r.pack].flatMap((h) => (h ? [{ who: h.kind, ink: natural[h.kind], n: h.n }] : [])) })),
    houses, floors, net: area.sky ? { masts: area.sky.masts.map(mid), flyers: area.sky.flyers.length } : null,
    tracks: [
      ...(site.coasters ?? []).flatMap((c) => stretchesOf(c).map((t) => ({ ink: lineInk[c.ink.rails], line: t.points.filter((_, i, all) => i % 3 === 0 || i === all.length - 1).map((p): V => [p.x * M, Math.max(3, p.h), p.y * M]) }))),
      ...(site.lines ?? []).map((l) => { const rope = ropeOf(site, l), n = Math.ceil(rope.long); return { ink: lineInk[l.ink.cabins], line: Array.from({ length: n + 1 }, (_, i): V => { const p = ropeAt(rope, (rope.long * i) / n); return [p.x * M, p.h, p.y * M] }) } }),
    ],
  }
}

/** And of the land that is not his. */
export function landOf(isle: Pick<Isle, 'areas'>, ground: IsleGround, roads: readonly Line[], tin: string | undefined): HighLand {
  const his = new Set(zonesOn(isle).flatMap((z) => z.squares)), water = new Set<number>(), woods = new Set<number>(), rocks = new Set<number>(), into = { water, forest: woods, ridge: rocks, open: null }
  for (let y = 0; y < DEEP; y++) for (let x = 0; x < WIDE; x++) { const c = y * WIDE + x, set = into[ground.cells[c]!], q = squareAt(Math.floor(x / SQUARE_CELLS), Math.floor(y / SQUARE_CELLS)), is = squareIs(q); if (set && is !== 'sea' && is !== 'town' && !his.has(q)) set.add(c) }
  return { wide: WIDE, cell: M, water, woods, rocks, roads, ...(tin === undefined ? {} : { tin }) }
}

/** Written as it is seen, as the look's own inks are. `rise`: how far up he is, 0 to 1; `seen`: how much of it is there. */
const ink = (more: Partial<ConstructorParameters<typeof ShaderMaterial>[0]> = {}): ShaderMaterial => new ShaderMaterial({
  uniforms: { rise: { value: 0 }, seen: { value: 0 } },
  vertexShader: 'attribute vec4 ink; attribute vec3 root; uniform float rise; varying vec4 v; void main() { vec3 foot = vec3(root.x, 0.0, root.y); v = ink; gl_Position = projectionMatrix * modelViewMatrix * vec4(foot + (position - foot) * mix(1.0, root.z, rise), 1.0); }',
  fragmentShader: 'uniform float seen; varying vec4 v; void main() { gl_FragColor = vec4(v.rgb, v.a * seen); }',
  blending: CustomBlending, blendEquation: AddEquation, blendSrc: SrcAlphaFactor, blendDst: OneMinusSrcAlphaFactor, blendSrcAlpha: OneFactor, blendDstAlpha: DstAlphaFactor, transparent: false, side: DoubleSide, depthFunc: LessEqualDepth, toneMapped: false, ...more,
})

/** After the pictures of the zones (6 and a little), and before what goes over them (8). */
const ORDER = { veil: 7, first: 7.1, deep: 7.2, solid: 7.3, soft: 7.4, walkers: 7.5 } as const
interface Drawn { readonly root: Group; readonly deep: readonly Mesh[]; dispose(): void }

export interface FromHigh {
  /** Hangs in the island's own metres. */
  readonly root: Group
  /** How much of it is there, 0 to 1: with all of it there nothing of the near drawing is to be seen. */
  readonly there: number
  /** `half`: half the view's height; `near`: something is in his hand that goes down here, or he is on his feet: the near drawing is wanted. One zone that has changed is drawn anew a picture. */
  frame(s: { readonly isle: Pick<Isle, 'areas'>; readonly half: number; readonly seconds: number; readonly near: boolean; readonly ground: IsleGround; readonly roads: readonly Line[]; readonly tin: string | undefined; /** What roads and wild land change with. */ readonly key: string; readonly alarm: Alarm | null; /** Seconds of the island's life, and how many guests are in each zone. */ readonly time: number; readonly guests: ReadonlyMap<HeartId, number> }): void
  dispose(): void
}

export function createFromHigh(renderer: WebGLRenderer): FromHigh {
  const root = new Group(), deep = ink({ colorWrite: false }), solid = ink(), soft = ink({ depthWrite: false }), veiled = ink({ depthTest: false, depthWrite: false }), inks = [deep, solid, soft, veiled]
  root.name = 'from high up'
  root.visible = false
  const mesh = (g: BufferGeometry, of: ShaderMaterial, order: number): Mesh => { const m = new Mesh(g, of); m.renderOrder = order; return m }
  const drawn = (cut: (m: HighCut) => void, veil = false): Drawn => {
    const m = new HighCut(), all = new Group()
    cut(m)
    const { solid: whole, soft: shades } = m.finish(), deeps: Mesh[] = []
    // As far round as what stands in it grows.
    for (const g of [whole, shades]) if (g) { g.computeBoundingSphere(); g.boundingSphere!.radius += GROWS }
    if (whole.getAttribute('position').count) { const d = mesh(whole, deep, ORDER.deep); deeps.push(d); all.add(d, mesh(whole, solid, ORDER.solid)) }
    if (shades) all.add(mesh(shades, veil ? veiled : soft, veil ? ORDER.veil : ORDER.soft))
    root.add(all)
    return { root: all, deep: deeps, dispose() { all.removeFromParent(); whole.dispose(); shades?.dispose() } }
  }
  const pale = drawn(veilFromHigh, true)
  // A clean depth for all that comes after: a mesh of nothing, whose turn it is.
  const clean = mesh(drawn((m) => m.tri('#000000', [0, 0, 0], [0, 0, 0], [0, 0, 0])).deep[0]!.geometry, deep, ORDER.first)
  clean.frustumCulled = false
  clean.onBeforeRender = () => { renderer.state.buffers.depth.setMask(true); renderer.clearDepth() }
  const walkers = createWalkersFromHigh((more) => { const m = ink(more); inks.push(m); return m })
  walkers.mesh.renderOrder = ORDER.walkers
  root.add(clean, walkers.mesh)
  const zones = new Map<HeartId, { readonly of: Area; readonly beside: string; readonly is: Drawn }>()
  let land: { readonly key: string; readonly is: Drawn } | null = null, wrong: { readonly key: string; readonly is: Drawn } | null = null, there = 0, was = 0, still = 0
  return {
    root,
    get there() { return there },
    frame({ isle, half, seconds, near, ground, roads, tin, key, alarm, time, guests }) {
      const by = Math.min(1, Math.max(0, Math.log(half / COMES.from) / Math.log(COMES.all / COMES.from)))
      still = Math.abs(half - was) < 0.5 ? still + seconds : 0
      was = half
      const wants = near ? 0 : still > RESTS ? Math.round(by) : by * by * (3 - 2 * by)
      there += Math.min(seconds / TAKES, Math.max(-seconds / TAKES, wants - there))
      if (Math.abs(wants - there) < 1e-3) there = wants
      root.visible = there > 0
      const rise = Math.min(1, Math.max(0, Math.log(half / COMES.from) / Math.log(COMES.top / COMES.from)))
      for (const m of inks) { m.uniforms.rise!.value = rise * rise * (3 - 2 * rise); m.uniforms.seen!.value = there }
      for (const d of [...zones.values()].map((z) => z.is).concat(land ? [land.is] : [], wrong ? [wrong.is] : [])) for (const m of d.deep) m.visible = there < 1
      if (root.visible) walkers.frame(time, guests)
      // Its shadows are drawn after all that is whole, and would lie on this: while it is there they are among the rest.
      lookStock('builder').shadow!.transparent = there === 0
      for (const [id, z] of zones) if (!isle.areas.some((a) => a.id === id)) { z.is.dispose(); zones.delete(id); walkers.zone(id, null) }
      const his = alarm && isle.areas.find((a) => a.id === alarm.area), bad = his ? `${his.id}:${alarm.pens.join()}:${alarm.out}` : ''
      if ((wrong?.key ?? '') !== bad) {
        wrong?.is.dispose()
        wrong = null
        if (his) {
          const s = areaSpec(his.id), is = drawn((m) => alarmFromHigh(m, planOf(isle, his), his.site.pens.flatMap((p): P[] => (alarm.pens.includes(p.id) ? [[(xOf(p.corner) + sideOf(p) / 2) * M, (yOf(p.corner) + sideOf(p) / 2) * M]] : [])), alarm.out ? '#ed4034' : '#ffb928'))
          is.root.position.set(s.x, 0, s.z)
          wrong = { key: bad, is }
        }
      }
      const wild = `${key}#${tin ?? ''}`
      if (land?.key !== wild) {
        land?.is.dispose()
        land = { key: wild, is: drawn((m) => landFromHigh(m, landOf(isle, ground, roads, tin))) }
        return
      }
      const beside = crossingsOn(isle).map((c) => `${c.at.x},${c.at.z}`).join('|')
      for (const a of isle.areas) {
        const z = zones.get(a.id)
        if (z && (half < READIES || (z.of === a && z.beside === beside))) continue
        z?.is.dispose()
        const plan = planOf(isle, a), is = drawn((m) => zoneFromHigh(m, plan)), s = areaSpec(a.id)
        walkers.zone(a.id, plan.walks.map(([p, q]) => [[p[0] + s.x, p[1] + s.z], [q[0] + s.x, q[1] + s.z]]))
        is.root.position.set(s.x, 0, s.z)
        zones.set(a.id, { of: a, beside, is })
        break
      }
    },
    dispose() {
      lookStock('builder').shadow!.transparent = true
      for (const z of zones.values()) z.is.dispose()
      land?.is.dispose()
      wrong?.is.dispose()
      pale.dispose()
      walkers.dispose()
      clean.geometry.dispose()
      for (const m of inks) m.dispose()
      root.removeFromParent()
    },
  }
}
