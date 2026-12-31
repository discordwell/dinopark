/** What a scene is drawn with (R464): nothing that can be seen is left out, and once the picture is made everything stands there as it did, for whoever reads it. */
import { BufferAttribute, BufferGeometry, Group, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial, OrthographicCamera, PerspectiveCamera, Raycaster, Scene, Vector3, type Camera, type WebGLRenderer } from 'three'
import { describe, expect, it, vi } from 'vitest'
import { StandingGroup } from '../standing.ts'
import { make, type FormAsk } from './make.ts'
import { byFields, byStretches, drawnPlain, drawsBySize, keepsItsCorners, type BySize } from './bySize.ts'

const chooses = (scene: Scene): BySize => { const by = drawsBySize(scene); by.on = true; return by }
const HIGH = 860, renderer = { getRenderTarget: () => null, domElement: { height: HIGH } } as unknown as WebGLRenderer
const inked = (): MeshBasicMaterial => { const m = new MeshBasicMaterial(); drawnPlain(m, [0]); return m }
/** Posts strewn over a square of ground so many metres wide, each eight-sided. */
function posts(n: number, wide: number): BufferGeometry {
  const p: number[] = []
  let r = 11
  const next = (): number => (r = (Math.imul(1664525, r) + 1013904223) >>> 0) / 4294967296
  for (let k = 0; k < n; k++) {
    const x = (next() - 0.5) * wide, z = (next() - 0.5) * wide, at = (i: number, y: number): [number, number, number] => [x + 0.2 * Math.sin((i * Math.PI) / 4), y, z + 0.2 * Math.cos((i * Math.PI) / 4)]
    for (let i = 0; i < 8; i++) for (const q of [at(i, 0), at(i + 1, 0), at(i + 1, 3), at(i, 0), at(i + 1, 3), at(i, 3), at(i, 3), at(i + 1, 3), [x, 3, z] as [number, number, number]]) p.push(...q)
  }
  const g = new BufferGeometry(), c = p.length / 3
  g.setAttribute('position', new BufferAttribute(new Float32Array(p), 3))
  g.computeVertexNormals()
  g.setAttribute('paint', new BufferAttribute(new Float32Array(c * 4), 4))
  g.setAttribute('uv', new BufferAttribute(new Float32Array(c * 2), 2))
  return g
}
/** What three would draw now: every triangle, in the scene's metres, by where its three corners are. */
function drawn(scene: Scene, camera: Camera): Vector3[][] {
  const out: Vector3[][] = []
  scene.traverseVisible((o) => {
    if (!(o instanceof Mesh) || !o.layers.test(camera.layers)) return
    const g = o.geometry as BufferGeometry, p = g.getAttribute('position'), to = Math.min(p.count, g.drawRange.start + g.drawRange.count), one = new Matrix4()
    for (let j = 0; j < (o instanceof InstancedMesh ? o.count : 1); j++) {
      if (o instanceof InstancedMesh) { o.getMatrixAt(j, one); one.premultiply(o.matrixWorld) } else one.copy(o.matrixWorld)
      for (let i = g.drawRange.start; i + 2 < to; i += 3) out.push([0, 1, 2].map((k) => new Vector3().fromBufferAttribute(p, i + k).applyMatrix4(one)))
    }
  })
  return out
}
const told = (t: readonly Vector3[]): string => t.map((v) => `${v.x.toFixed(2)},${v.y.toFixed(2)},${v.z.toFixed(2)}`).join(' ')
/** Of these, those with a corner in the picture. */
const seen = (all: readonly Vector3[][], camera: Camera): Vector3[][] => all.filter((t) => t.some((v) => { const q = v.clone().project(camera); return Math.abs(q.x) < 1 && Math.abs(q.y) < 1 && Math.abs(q.z) < 1 }))
const lens = (x: number, z: number, turn: number): PerspectiveCamera => { const c = new PerspectiveCamera(60, 1.7, 0.1, 2000); c.position.set(x, 1.7, z); c.lookAt(x + Math.sin(turn), 1.5, z + Math.cos(turn)); c.updateMatrixWorld(true); c.updateProjectionMatrix(); return c }
const above = (x: number, z: number, half: number): OrthographicCamera => { const c = new OrthographicCamera(-half * 1.7, half * 1.7, half, -half, 0.1, 2000); c.position.set(x + 300, 300, z + 300); c.lookAt(x, 0, z); c.updateMatrixWorld(true); c.updateProjectionMatrix(); return c }
const before = (scene: Scene, camera: Camera): void => { scene.updateMatrixWorld(); scene.onBeforeRender(renderer, scene, camera, null as never, null as never, null as never) }
const after = (scene: Scene, camera: Camera): void => { scene.onAfterRender(renderer, scene, camera, null as never, null as never, null as never) }

const eyes: readonly (readonly [string, Camera])[] = [...Array.from({ length: 8 }, (_, i) => [`on foot, ${i}`, lens(i * 23 - 80, 60 - i * 17, i * 0.8)] as const), ...Array.from({ length: 4 }, (_, i) => [`from above, ${i}`, above(i * 60 - 90, 40 - i * 30, 20 + i * 25)] as const)]

describe('what a scene is drawn with', () => {
  it.each(eyes)('leaves out nothing of a wide cut that can be seen, and most of what cannot: %s', (_, camera) => {
    const scene = new Scene(), wide = new Mesh(posts(1500, 500), inked()), zone = new Group()
    byFields(wide, 40)
    zone.position.set(31, 0, -12)
    zone.add(wide)
    scene.add(zone)
    const it_ = chooses(scene)
    it_.atOnce = true
    // Every form whole: what is asked here is only which fields.
    it_.per = 0
    scene.updateMatrixWorld()
    const whole = drawn(scene, camera), can = seen(whole, camera)
    before(scene, camera)
    const now = drawn(scene, camera), is = new Set(now.map(told))
    after(scene, camera)
    expect(can.filter((t) => !is.has(told(t))).length).toBe(0)
    expect(now.length).toBeLessThan(whole.length * 0.75)
    expect(is.size, 'none twice').toBe(now.length)
  })
  it('leaves everything as it was, and nobody else ever meets what it was drawn with', () => {
    const scene = new Scene(), wide = new Mesh(posts(1500, 500), inked()), small = new Mesh(posts(3, 4), inked()), many = new InstancedMesh(posts(4, 3), inked(), 30), camera = eyes[2]![1]
    byFields(wide, 40)
    small.position.set(20, 0, 160)
    for (let i = 0; i < 30; i++) many.setMatrixAt(i, new Matrix4().makeTranslation(i * 9 - 100, 0, 170))
    scene.add(wide, small, many)
    const by = chooses(scene), hits = (): number => new Raycaster(new Vector3(-250, 1, 3), new Vector3(1, 0, 0)).intersectObject(scene, true).length
    by.atOnce = true
    scene.updateMatrixWorld()
    const things = (): string => { const out: string[] = []; scene.traverse((o) => out.push(`${o.uuid} ${o.layers.mask} ${o.visible} ${o instanceof Mesh ? o.geometry.uuid : ''}`)); return out.join('\n') }, was = things(), hit = hits()
    for (const [, c] of eyes) { before(scene, c); expect(by.told().cuts).toBeGreaterThan(0); after(scene, c); expect(things()).toBe(was) }
    expect(hits()).toBe(hit)
    before(scene, camera)
    expect(things()).not.toBe(was)
    after(scene, camera)
  })
  it('draws the same thing whole near by, and with fewer corners from ever farther off', () => {
    const scene = new Scene(), post = new Mesh(posts(6, 3), inked()), counts: number[] = []
    scene.add(post)
    const by = chooses(scene)
    by.atOnce = true
    for (const away of [3, 30, 120, 300, 700]) { post.position.set(0, 0, away); const c = lens(0, 0, 0); before(scene, c); counts.push(drawn(scene, c).length); after(scene, c) }
    expect(counts[0]).toBe(6 * 24)
    counts.slice(1).forEach((n, i) => expect(n, counts.join()).toBeLessThanOrEqual(counts[i]!))
    expect(counts.at(-1)!, counts.join()).toBeLessThan(counts[0]! / 2)
  })
  it('moves no corner of what is pressed flat to look deep', () => {
    const scene = new Scene(), post = keepsItsCorners(new Mesh(posts(6, 3), inked())), c = lens(0, 0, 0)
    scene.add(post)
    const by = chooses(scene)
    by.atOnce = true
    post.position.set(0, 0, 700)
    scene.updateMatrixWorld()
    const was = drawn(scene, c).map(told)
    before(scene, c)
    expect(drawn(scene, c).map(told)).toEqual(was)
    after(scene, c)
  })
  it('draws of what is joined only what is there now, and asks for that after it was placed', () => {
    const scene = new Scene(), joined = new Mesh(posts(100, 50), new MeshBasicMaterial()), camera = eyes[8]![1], at = 24 * 3
    let placed = 0, there = [2, 3, 4, 40, 41, 90]
    joined.onBeforeRender = () => { placed++ }
    byStretches(joined, () => { expect(placed).toBeGreaterThan(0); return there.map((k) => ({ from: k * at, count: at })) })
    scene.add(joined)
    chooses(scene)
    const each = drawn(scene, camera).map(told)
    for (const who of [there, [], [0], [99], Array.from({ length: 100 }, (_, i) => i)]) {
      there = who
      before(scene, camera)
      const now = new Set(drawn(scene, camera).map(told))
      after(scene, camera)
      for (const k of who) for (let t = k * 24; t < (k + 1) * 24; t++) expect(now.has(each[t]!)).toBe(true)
      if (!who.length) expect(now.size).toBe(0)
    }
  })
  it('never draws a cut that was written again in the form of what it was, and leaves one that bends alone', () => {
    const scene = new Scene(), post = new Mesh(posts(6, 3), inked()), camera = lens(0, 0, 0), p = post.geometry.getAttribute('position') as BufferAttribute
    post.position.set(0, 0, 300)
    scene.add(post)
    const by = chooses(scene)
    by.atOnce = true
    for (let k = 0; k < 8; k++) {
      before(scene, camera)
      const high = Math.max(...drawn(scene, camera).flat().map((v) => v.y))
      after(scene, camera)
      expect(Math.abs(high - (3 + k))).toBeLessThan(0.6)
      if (k > 4) expect(by.told().cuts).toBe(0)
      for (let i = 0; i < p.count; i++) if (p.getY(i) > 1) p.setY(i, p.getY(i) + 1)
      p.needsUpdate = true
    }
  })
  it('sees at once what is new in a group that stands, what is taken out of it, and what is hidden', () => {
    const scene = new Scene(), group = new StandingGroup(), camera = lens(0, 0, 0), at = (z: number): Mesh => { const m = new Mesh(posts(6, 3), inked()); m.position.set(0, 0, z); return m }, a = at(200), b = at(300), holds = new Group()
    scene.add(group)
    group.add(a)
    const by = chooses(scene), cuts = (): number => { before(scene, camera); const n = by.told().cuts; after(scene, camera); return n }
    by.atOnce = true
    expect(cuts()).toBe(1)
    holds.add(b)
    group.add(holds)
    expect(cuts()).toBe(2)
    holds.visible = false
    expect(cuts()).toBe(1)
    holds.visible = true
    group.remove(a)
    expect(cuts()).toBe(1)
    // Taken out of something in the group, and nobody has said so.
    b.removeFromParent()
    expect(cuts()).toBe(0)
  })
  it('asks its helper for a little at a time, for everything in the end, and draws all of it meanwhile', () => {
    const asks: FormAsk[] = [], real = globalThis.Worker
    let one: { onmessage: ((e: { data: unknown }) => void) | null } | null = null
    globalThis.Worker = class { onmessage = null; constructor() { one = this } postMessage(a: FormAsk): void { asks.push(structuredClone(a)) } terminate(): void {} } as unknown as typeof Worker
    try {
      const scene = new Scene(), camera = lens(0, 0, 0), group = new StandingGroup()
      for (let i = 0; i < 60; i++) { const m = new Mesh(posts(6, 3), inked()); m.position.set((i % 10) - 5, 0, 300 + i); group.add(m) }
      scene.add(group)
      const by = chooses(scene)
      let pictures = 0, last = 0
      for (; pictures < 60; pictures++) {
        before(scene, camera)
        expect(drawn(scene, camera).length).toBeGreaterThan(0)
        expect(by.told().waits).toBeLessThanOrEqual(16)
        last = by.told().cuts
        after(scene, camera)
        // It says that they are there when a tenth of them at the most is not.
        expect(by.ready()).toBe(last >= 54)
        if (last === 60) break
        // It is done with four of them by the next picture.
        for (const a of asks.splice(0, 4)) one!.onmessage!({ data: make(a) })
      }
      expect(last).toBe(60)
      expect(pictures).toBeGreaterThan(8)
    } finally { globalThis.Worker = real }
  })
  it('waits for nothing any more once its helper has failed, and draws everything as it was made', () => {
    const real = globalThis.Worker, asks: FormAsk[] = []
    let one: { onmessage: ((e: { data: unknown }) => void) | null; onerror: (() => void) | null } | null = null
    globalThis.Worker = class { onmessage = null; onerror = null; constructor() { one = this } postMessage(a: FormAsk): void { asks.push(structuredClone(a)) } terminate(): void {} } as unknown as typeof Worker
    try {
      const scene = new Scene(), camera = lens(0, 0, 0)
      for (let i = 0; i < 20; i++) { const m = new Mesh(posts(6, 3), inked()); m.position.set(i - 10, 0, 300); scene.add(m) }
      scene.updateMatrixWorld()
      const by = chooses(scene), whole = drawn(scene, camera).length
      before(scene, camera); after(scene, camera)
      expect(by.ready()).toBe(false)
      one!.onerror!()
      // One that was under way all the same is not looked at.
      one!.onmessage!({ data: make(asks[0]!) })
      for (let i = 0; i < 4; i++) { before(scene, camera); expect(drawn(scene, camera).length).toBe(whole); after(scene, camera) }
      expect(by.told().waits).toBe(0)
      expect(by.ready()).toBe(true)
    } finally { globalThis.Worker = real }
  })
  it('draws by a layer of its own what is asked for by that, wide or not, and leaves it on the layers it was on', () => {
    const scene = new Scene(), wide = new Mesh(posts(1500, 500), inked()), other = new Mesh(posts(1500, 500), inked()), camera = eyes[8]![1], was = camera.layers.mask
    for (const m of [wide, other]) byFields(m, 40)
    scene.add(wide, other)
    const by = chooses(scene)
    by.atOnce = true
    wide.layers.enable(29)
    before(scene, camera)
    const both = drawn(scene, camera).length
    after(scene, camera)
    camera.layers.set(29)
    try {
      before(scene, camera)
      const one = drawn(scene, camera).length
      after(scene, camera)
      expect(one).toBeGreaterThan(0)
      expect(one).toBe(both / 2)
    } finally { camera.layers.mask = was }
    expect([wide.layers.mask, other.layers.mask]).toEqual([1 | (1 << 29), 1])
  })
  it('draws what is in a copy of the material as it is: what is held in the hand, half seen through', () => {
    const scene = new Scene(), ink = inked(), post = new Mesh(posts(6, 3), ink), held = new Mesh(post.geometry, ink.clone()), shade = new MeshBasicMaterial(), c = lens(0, 0, 0)
    drawnPlain(shade, [0], () => [0.4, 1, 0.3])
    const thrown = new Mesh(posts(6, 3), shade.clone())
    for (const m of [post, held, thrown]) { m.position.set(0, 0, 400); scene.add(m) }
    const by = chooses(scene)
    by.atOnce = true
    before(scene, c)
    expect(by.told().cuts).toBe(1)
    expect(held.geometry).not.toBe(post.geometry)
    after(scene, c)
    expect(held.geometry).toBe(post.geometry)
  })
  it('goes on drawing whatever happens, with everything where it was, and says so', () => {
    const scene = new Scene(), wide = new Mesh(posts(1500, 500), inked()), bad = new Mesh(posts(6, 3), new MeshBasicMaterial()), camera = eyes[8]![1], said = vi.spyOn(console, 'error').mockImplementation(() => {})
    byFields(wide, 40)
    byStretches(bad, () => { throw new Error('no such thing') })
    scene.add(wide, bad)
    const by = chooses(scene), all = (24 * 1506), was = [wide.layers.mask, bad.layers.mask]
    before(scene, camera)
    expect(drawn(scene, camera).length).toBe(all)
    after(scene, camera)
    expect([wide.layers.mask, bad.layers.mask]).toEqual(was)
    expect(by.told().cuts).toBe(0)
    expect(by.ready()).toBe(true)
    expect(said).toHaveBeenCalledTimes(1)
    before(scene, camera); after(scene, camera)
    expect(said).toHaveBeenCalledTimes(1)
    said.mockRestore()
  })
  it('does nothing at all while it is off, and keeps nothing', () => {
    const scene = new Scene(), wide = new Mesh(posts(800, 400), inked()), post = new Mesh(posts(6, 3), inked()), camera = eyes[9]![1]
    byFields(wide, 40)
    post.position.set(0, 0, 40)
    scene.add(wide, post)
    const by = drawsBySize(scene), was = [wide.geometry, post.geometry], made = new Set<BufferGeometry>(), gone = new Set<BufferGeometry>()
    by.atOnce = true
    const as = (): string[] => { before(scene, camera); const d = drawn(scene, camera).map(told); scene.traverse((o) => { if (o instanceof Mesh && !was.includes(o.geometry as BufferGeometry)) { const g = o.geometry as BufferGeometry; if (!made.has(g)) { made.add(g); g.addEventListener('dispose', () => gone.add(g)) } } }); after(scene, camera); return d }
    const whole = as()
    expect(by.makes().times).toBe(0)
    expect(whole.length).toBe(24 * 806)
    by.on = true
    expect(as().length).toBeLessThan(whole.length)
    expect(made.size).toBeGreaterThan(0)
    by.on = false
    expect(as()).toEqual(whole)
    // Wanted again soon after, they are there still; and half a minute later they are gone.
    const { times } = by.makes()
    by.on = true
    as()
    expect(by.makes().times).toBe(times)
    by.on = false
    for (let i = 0; i < 2000; i++) { before(scene, camera); after(scene, camera) }
    expect(as()).toEqual(whole)
    expect(gone).toEqual(made)
    expect([wide.geometry, post.geometry]).toEqual(was)
  })
  it('lets go of all it made when the thing is done with', () => {
    const scene = new Scene(), wide = new Mesh(posts(800, 400), inked()), camera = eyes[9]![1]
    byFields(wide, 40)
    scene.add(wide)
    const by = chooses(scene)
    by.atOnce = true
    before(scene, camera)
    const made = new Set<BufferGeometry>(), gone = new Set<BufferGeometry>()
    scene.traverse((o) => { if (o instanceof Mesh && o !== wide) { const g = o.geometry as BufferGeometry; made.add(g); g.addEventListener('dispose', () => gone.add(g)) } })
    after(scene, camera)
    wide.geometry.dispose()
    expect(made.size).toBeGreaterThan(0)
    expect(gone).toEqual(made)
  })
})
