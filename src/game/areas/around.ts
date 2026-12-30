/**
 * What stands round the area he rides in, seen from his seat (R405): a sky down to the sea, and his other areas as far off as they are. From above each of
 * those is a picture laid flat; from a train it has to stand. Of each only what is large is set up, in the colours it has, without a soul: its hotels, its
 * heart's houses, its yards, the lines and tracks of his rides, its trees, its pens' ground and its walks. One mesh an area, made while he waits for his train.
 */
import { AdditiveBlending, BackSide, BufferGeometry, Color, Float32BufferAttribute, Group, InstancedMesh, Matrix4, Mesh, Points, ShaderMaterial, SphereGeometry, Vector3, type Object3D, type PerspectiveCamera } from 'three'
import { lookStock } from '../../assets/looks/brochure/index.ts'
import { areaPiece } from '../../assets/looks/brochure/areas/hearts.ts'
import { Cut, instance, type V } from '../../assets/looks/brochure/ink.ts'
import { PEN_LOOKS } from '../../assets/looks/brochure/pen-look.ts'
import type { AreaReading } from '../../core/areas/reading.ts'
import type { Area } from '../../core/areas/state.ts'
import { areaSpec, type HeartId } from '../../core/data/areas.ts'
import { PLAN_COLOUR } from '../../core/data/planLook.ts'
import { CELL_WORLD_METRES as M } from '../../core/data/scale.ts'
import { isPath, sideOf, xOf, yOf } from '../../core/frontback/park.ts'
import { runFor } from '../../core/frontback/coaster.ts'
import { createCoasterScene } from '../builder/coasterScene.ts'
import { spotsOf } from '../builder/rideWays.ts'
import type { Light } from '../running/dusk.ts'
import { createGondolaScene } from '../builder/gondolaScene.ts'
import { byFields } from '../../gfx/form/bySize.ts'
import { createEntityLayer } from '../render/entities.ts'
import { areaEntities, areaPieces } from './areaEntities.ts'
import { boardOf } from './breedBoard.ts'

/** Milliseconds of a picture that go to setting them up. */
const SLICE_MS = 4
/** Metres a facet has to be long to be seen from another area: what is shorter is left out. */
const SEEN = 1.1
const SKY = { far: 7000, high: '#58c3e6', low: '#fff2cc', sea: '#8fdfe0' } as const
const GREENS = ['#2f9a4c', '#3fb157', '#58bf4a', '#2a8a55'] as const

export interface Around {
  /** `lens`: whoever sees it, or 'soon' while he waits, or null; `others`: the island's other areas; `base`: where the area in view stands. */
  /** `night`: how dark it is, 0 to 1, what gives light on the ground, and the area he is in: its lamps burn, and there is a string of bulbs along every track. `gently`: no picture may wait for them, and one that is not there yet comes a moment later. `alive`: those that stand there themselves. */
  show(lens: PerspectiveCamera | 'soon' | null, others: readonly AreaReading[], base: { readonly x: number; readonly z: number }, night: { readonly dark: number; readonly lamps: readonly Light[]; readonly here: Area; readonly gently?: boolean; readonly alive?: ReadonlySet<HeartId> }): void
  dispose(): void
}

export function createAround(root: Group): Around {
  const far = new Group(), made = new Map<HeartId, { readonly of: Area; readonly mesh: Mesh }>()
  far.visible = false
  root.add(far)
  let making: { readonly of: Area; readonly steps: ReturnType<typeof standing> } | null = null
  let sky: Mesh<SphereGeometry, ShaderMaterial> | null = null
  /** `base`: the corner they were laid from: he may be in another area by now. */
  let glow: { readonly lamps: readonly Light[]; readonly own: Area['site']['coasters']; readonly base: { readonly x: number; readonly z: number }; readonly points: Points<BufferGeometry, ShaderMaterial> } | null = null
  const drop = (id: HeartId): void => { const m = made.get(id); if (m) { m.mesh.removeFromParent(); m.mesh.geometry.dispose(); made.delete(id) } }
  return {
    show(lens, others, base, { dark, lamps, here: own, gently = false, alive }) {
      far.visible = lens !== null && lens !== 'soon'
      if (glow) glow.points.visible = far.visible && dark > 0
      if (sky) sky.visible = far.visible
      if (lens === null) return
      // A little of one in each picture while he waits, or goes down to his feet with nothing dark between (R444); whatever is still wanting as he sits down in a ride, then.
      // What changes in them while he is there he sees the next time.
      const until = lens === 'soon' || gently ? performance.now() + SLICE_MS : Infinity
      for (const { area, breeds } of others) {
        const is = made.get(area.id)?.of
        if (is === area || (is && lens !== 'soon')) continue
        if (making?.of !== area) { making?.steps.return(undefined as never); making = { of: area, steps: standing(area, boardOf(area, breeds)) } }
        let r = making.steps.next()
        while (!r.done && performance.now() < until) r = making.steps.next()
        if (!r.done) break
        making = null
        drop(area.id)
        far.add(r.value)
        made.set(area.id, { of: area, mesh: r.value })
        if (performance.now() >= until) break
      }
      const lit = (): void => {
        glow?.points.removeFromParent()
        glow?.points.geometry.dispose()
        glow = { lamps, own: own.site.coasters, base, points: glows(lamps, [{ area: own, x: 0, z: 0 }, ...others.map((a) => { const s = areaSpec(a.area.id); return { area: a.area, x: s.x - base.x, z: s.z - base.z } })]) }
        root.add(glow.points)
      }
      if (lens === 'soon') {
        if (glow?.lamps !== lamps || glow.own !== own.site.coasters) lit()
        glow!.points.visible = false
        return
      }
      const here = new Set(others.map((a) => a.area.id))
      for (const [id, { mesh }] of made) { const s = areaSpec(id); mesh.visible = here.has(id) && alive?.has(id) !== true; mesh.position.set(s.x - base.x, 0, s.z - base.z) }
      if (!sky) root.add(sky = skyDome())
      sky.position.copy(lens.position)
      sky.material.uniforms.dark!.value = dark
      if (dark <= 0) return
      if (!glow) lit()
      if (!glow) return
      glow.points.visible = true
      glow.points.position.set(glow.base.x - base.x, 0, glow.base.z - base.z)
      glow.points.material.uniforms.dark!.value = dark
      glow.points.material.uniforms.tall!.value = innerHeight * Math.min(2, devicePixelRatio)
    },
    dispose() {
      for (const id of [...made.keys()]) drop(id)
      far.removeFromParent()
      sky?.removeFromParent()
      sky?.geometry.dispose()
      sky?.material.dispose()
      glow?.points.removeFromParent()
      glow?.points.geometry.dispose()
      glow?.points.material.dispose()
    },
  }
}

/** Blue overhead, warm at the sea's edge. It is drawn first and hides nothing. */
function skyDome(): Mesh<SphereGeometry, ShaderMaterial> {
  const ink = (c: string): Color => new Color(c).convertLinearToSRGB(), dome = new Mesh(new SphereGeometry(SKY.far, 24, 16), new ShaderMaterial({
    side: BackSide, depthWrite: false, depthTest: false,
    uniforms: { high: { value: ink(SKY.high) }, low: { value: ink(SKY.low) }, sea: { value: ink(SKY.sea) }, dark: { value: 0 } },
    vertexShader: 'varying vec3 v;void main(){v=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    // By night there are stars in it, each a square of the dome: the wash of the hour (running/dusk.ts) lies over all of it.
    fragmentShader: `uniform vec3 high,low,sea;uniform float dark;varying vec3 v;
void main(){vec3 d=normalize(v);float h=d.y;vec3 c=mix(low,high,pow(clamp(h*1.5,0.,1.),.55));c=mix(c,c*vec3(.34,.4,.62),dark);
vec3 at=d*150.,cell=floor(at),off=fract(at)-.5;float r=fract(sin(dot(cell,vec3(12.9898,78.233,37.719)))*43758.5453);
c+=dark*smoothstep(.02,.3,h)*step(.9945,r)*smoothstep(.3,.05,length(off))*(.6+90.*(r-.9945));
gl_FragColor=vec4(mix(sea*mix(1.,.45,dark),c,smoothstep(-.02,.012,h)),1.);}`,
  }))
  dome.renderOrder = -10
  dome.frustumCulled = false
  return dome
}

/** Metres over the ground a walk's lamp burns, and a house's windows; and metres of track from one bulb to the next. */
const LAMP = { high: 5.9, house: 7.5 }, BULBS = 5
/** Every lamp as a point of light in the air, and the strings of bulbs along his tracks, over the night's wash. */
function glows(lamps: readonly Light[], areas: readonly { readonly area: Area; readonly x: number; readonly z: number }[]): Points<BufferGeometry, ShaderMaterial> {
  const place: number[] = [], ink: number[] = [], size: number[] = [], c = new Color()
  const put = (x: number, y: number, z: number, colour: string, metres: number): void => { c.set(colour).convertLinearToSRGB(); place.push(x, y, z); ink.push(c.r, c.g, c.b); size.push(metres) }
  for (const l of lamps) if (l.r > 10) put(l.x, l.r > 30 ? LAMP.house : LAMP.high, l.z, l.ink ?? '#ffc36b', l.r > 30 ? 3.4 : 2.6)
  for (const { area, x, z } of areas) for (const t of area.site.coasters ?? []) {
    const run = runFor(t)
    if (!run) continue
    let next = 0
    for (const { at, right, up } of spotsOf(run.points, run.whole).filter((_, i) => run.points[i]!.s * M >= next && (next = run.points[i]!.s * M + BULBS) > 0)) for (const s of [-1, 1]) put(x + at[0] + right[0] * s * 2.1 + up[0] * 0.3, at[1] + right[1] * s * 2.1 + up[1] * 0.3, z + at[2] + right[2] * s * 2.1 + up[2] * 0.3, s > 0 ? '#ffe2a0' : '#ffb45a', 0.95)
  }
  const g = new BufferGeometry()
  g.setAttribute('position', new Float32BufferAttribute(place, 3))
  g.setAttribute('ink', new Float32BufferAttribute(ink, 3))
  g.setAttribute('size', new Float32BufferAttribute(size, 1))
  const points = new Points(g, new ShaderMaterial({
    transparent: true, depthWrite: false, blending: AdditiveBlending, uniforms: { dark: { value: 0 }, tall: { value: 720 } },
    vertexShader: 'attribute vec3 ink;attribute float size;uniform float tall;varying vec3 c;void main(){c=ink;vec4 p=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*p;gl_PointSize=clamp(size*tall*projectionMatrix[1][1]*.5/max(.5,-p.z),2.,150.);}',
    fragmentShader: 'uniform float dark;varying vec3 c;void main(){float d=length(gl_PointCoord-.5)*2.;float a=smoothstep(1.,0.,d);gl_FragColor=vec4(c*dark*(a*a*.75+smoothstep(.3,.12,d)*.8),1.);}',
  }))
  points.frustumCulled = false
  points.renderOrder = 9003
  return points
}

/** An area's large things in one mesh, in the area's own metres. */
function* standing(area: Area, board: ReturnType<typeof boardOf>): Generator<undefined, Mesh> {
  const drops: (() => void)[] = []
  try { return yield* setUp(area, board, drops) } finally { for (const done of drops) done() }
}
function* setUp(area: Area, board: ReturnType<typeof boardOf>, drops: (() => void)[]): Generator<undefined, Mesh> {
  const stock = lookStock('builder'), { site } = area, parts = new Group()
  const add = (o: Object3D, done: () => void): void => { parts.add(o); drops.push(done) }
  for (const p of areaPieces(area, true, [], board)) {
    if (p.name === 'crate') continue
    const a = areaPiece(p.name, p.variant)
    a.root.position.set(p.x, 0.03, p.z)
    a.root.rotation.y = p.turn
    a.root.scale.setScalar(p.scale)
    add(a.root, a.dispose)
    yield
  }
  const all = areaEntities(area), houses = new Group(), layer = createEntityLayer(houses, { instanced: new Set() })
  add(houses, () => layer.dispose())
  yield
  const built = all.filter((e) => /^(building|station)\./.test(e.asset)).map((e) => ({ ...e, clip: null }))
  for (let n = 1; n <= built.length; n++) { layer.sync(built.slice(0, n)); yield }
  const near = { half: 24, mpp: 0.07 }
  if (site.coasters?.length) { const s = createCoasterScene(); s.frame({ park: site, coasters: site.coasters, drawn: null, resting: new Set(site.coasters.map((c) => c.id)), clock: 0, test: null, ...near }, 0); add(s.still, () => s.dispose()) }
  yield
  if (site.lines?.length) { const s = createGondolaScene(); s.frame({ park: site, lines: site.lines, drawn: null, resting: new Set(site.lines.map((l) => l.id)), clock: 0, test: null, ...near }, 0); add(s.still, () => s.dispose()) }

  yield
  // The ground of its pens, its walks, its water and its ridges, and a tree for each of its trees.
  const m = new Cut(stock), square = (ink: string, c: number, y: number, n = 1): void => { const x = xOf(c) * M, z = yOf(c) * M, s = n * M; m.quad(ink, [x, y, z + s], [x + s, y, z + s], [x + s, y, z], [x, y, z]) }
  for (const p of site.pens) { const floor = PEN_LOOKS.ground[p.look?.ground ?? 0]?.floor ?? PLAN_COLOUR.paddock; square(floor, p.corner, 0.16, sideOf(p)); rail(m, xOf(p.corner) * M, yOf(p.corner) * M, sideOf(p) * M) }
  site.terrain.forEach((t, c) => { if (t === 'water') square('#2cb7cf', c, 0.12); else if (t === 'ridge') ridge(m, xOf(c) * M, yOf(c) * M) })
  for (let c = 0; c < site.kind.length; c++) if (isPath(site.kind[c]!)) square(PLAN_COLOUR.ghostPath, c, 0.14)
  for (const [i, e] of all.entries()) if (e.asset.startsWith('plant.')) { tree(m, e.at.x, e.at.z, 7 * e.scale, GREENS[i % GREENS.length]!); if (i % 24 === 0) yield }
  const land = instance(m.finish(false))
  add(land.root, land.dispose)
  yield
  return yield* merged(parts, stock.stock)
}
const rail = (m: Cut, x: number, z: number, s: number): void => {
  for (const [a, b] of [[[x, z], [x + s, z]], [[x + s, z], [x + s, z + s]], [[x + s, z + s], [x, z + s]], [[x, z + s], [x, z]]] as const) m.quad('#f6ead0', [a[0], 0.8, a[1]], [b[0], 0.8, b[1]], [b[0], 2.4, b[1]], [a[0], 2.4, a[1]])
}
const ridge = (m: Cut, x: number, z: number): void => {
  const low = (dx: number, dz: number): V => [x + dx * M, 0, z + dz * M], top = (dx: number, dz: number): V => [x + dx * M, 6, z + dz * M], a = 0.14, b = 0.86
  m.quad('#9cc35a', top(a, b), top(b, b), top(b, a), top(a, a))
  for (const [p, q, r, s] of [[low(0, 1), low(1, 1), top(b, b), top(a, b)], [low(1, 1), low(1, 0), top(b, a), top(b, b)], [low(1, 0), low(0, 0), top(a, a), top(b, a)], [low(0, 0), low(0, 1), top(a, b), top(a, a)]] as const) m.quad('#d58a4c', p, q, r, s)
}
const tree = (m: Cut, x: number, z: number, high: number, ink: string): void => m.lathe(ink, [[high * 0.3, 0.7, 0.7, x, z], [high * 0.55, 3, 3, x, z], [high * 0.82, 2.6, 2.6, x, z], [high, 0.6, 0.6, x, z]], 5)

/** Every facet of these that is large enough to be seen from afar, in one mesh of the look's own stock. */
function* merged(root: Object3D, stock: ShaderMaterial): Generator<undefined, Mesh> {
  root.updateWorldMatrix(true, true)
  const place: number[] = [], paint: number[] = [], uv: number[] = [], normal: number[] = []
  const v = [new Vector3(), new Vector3(), new Vector3()] as const, n = new Vector3(), e = new Vector3(), at = new Matrix4(), one = new Matrix4()
  const all: Mesh[] = []
  root.traverseVisible((o) => { if (o instanceof Mesh && o.material === stock) all.push(o) })
  for (const o of all) {
    const g = o.geometry as BufferGeometry, p = g.getAttribute('position'), c = g.getAttribute('paint'), t = g.getAttribute('uv'), copies = o instanceof InstancedMesh ? o.count : 1
    for (let i = 0; i < copies; i++) {
      at.copy(o.matrixWorld)
      if (o instanceof InstancedMesh) { o.getMatrixAt(i, one); at.multiply(one) }
      for (let k = 0; k + 2 < p.count; k += 3) {
        if (k % 6000 === 5997) yield
        for (let j = 0; j < 3; j++) v[j]!.fromBufferAttribute(p, k + j).applyMatrix4(at)
        if (Math.max(v[0].distanceToSquared(v[1]), v[1].distanceToSquared(v[2]), v[2].distanceToSquared(v[0])) < SEEN * SEEN) continue
        n.subVectors(v[1], v[0]).cross(e.subVectors(v[2], v[0])).normalize()
        for (let j = 0; j < 3; j++) {
          place.push(v[j]!.x, v[j]!.y, v[j]!.z)
          normal.push(n.x, n.y, n.z)
          paint.push(c.getX(k + j), c.getY(k + j), c.getZ(k + j), c.getW(k + j))
          uv.push(t.getX(k + j), t.getY(k + j))
        }
      }
    }
    yield
  }
  const g = new BufferGeometry()
  g.setAttribute('position', new Float32BufferAttribute(place, 3))
  g.setAttribute('normal', new Float32BufferAttribute(normal, 3))
  g.setAttribute('paint', new Float32BufferAttribute(paint, 4))
  g.setAttribute('uv', new Float32BufferAttribute(uv, 2))
  // From another zone he may stand within a stone's throw of this one's edge, and most of it is far off or behind him.
  const mesh = new Mesh(g, stock)
  byFields(mesh, 48)
  return mesh
}
