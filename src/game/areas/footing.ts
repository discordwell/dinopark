/**
 * The ground he walks on by day (R444), read off what the area's stage has laid (areaStage.ts): each triangle that is drawn and stands still, and of which sort it is.
 * It takes some tens of milliseconds for a full area, so it is done a little in each picture while he comes down.
 */
import { InstancedMesh, Matrix4, Mesh, type BufferAttribute, type InterleavedBufferAttribute, type Object3D } from 'three'
import { JOINED, MOVES_JOINED, tile } from '../../assets/looks/brochure/index.ts'
import { SORT, worldMaker, type DrawnWorld, type Sort, type WorldMaker } from '../../core/geom/drawnWorld.ts'

/** What lies on the ground or is only shown there, by the names the stage gives; and what is read piece by piece already, each by its own name. */
const NOT: ReadonlySet<string> = new Set(['shadows', 'flowers and stones', 'lit', JOINED, MOVES_JOINED])
/** Of what the stage moves or poses, these stand where they are. */
const STANDS = /^(gate|building|station|platform|prop)\./
const GROWS = /^(plant\.|corner\.plant|garden\.(flowers|trees)|prop\.flowerbed)/

/** How deep the water is drawn at a place of the island (press.ts, `tile.water`): its bed's red less the mark of the sandbar there; below nothing it is sand. */
export const waterOver = (red: number, x: number, z: number): number => red - 0.18 - 0.42 * (0.5 + 0.32 * Math.sin(0.084 * x + 0.13 * z) + 0.18 * Math.cos(0.163 * x - 0.091 * z))

interface Corner { readonly x: number; readonly z: number }
/** Corners of one mesh read in one piece. */
const PIECE = 9000
type Attribute =BufferAttribute | InterleavedBufferAttribute
const at = new Matrix4(), one = new Matrix4()

/** One mesh, or one copy of it, as triangles of the site. */
function lay(maker: WorldMaker, p: Attribute, paint: Attribute | undefined, index: Attribute | null, from: number, count: number, m: Matrix4, sort: Sort, lies: Corner): void {
  const e = m.elements, a = e[0]!, b = e[4]!, c = e[8]!, d = e[12]!, f = e[1]!, g = e[5]!, h = e[9]!, i = e[13]!, j = e[2]!, k = e[6]!, l = e[10]!, n = e[14]!
  const v = [0, 0, 0, 0, 0, 0, 0, 0, 0], who = [0, 0, 0], deep = (q: number): number => waterOver(paint!.getX(who[q]!), v[q * 3]! + lies.x, v[q * 3 + 2]! + lies.z)
  for (let t = from; t + 2 < count; t += 3) {
    for (let q = 0; q < 3; q++) {
      const o = (who[q] = index ? index.getX(t + q) : t + q), x = p.getX(o), y = p.getY(o), z = p.getZ(o)
      v[q * 3] = a * x + b * y + c * z + d; v[q * 3 + 1] = f * x + g * y + h * z + i; v[q * 3 + 2] = j * x + k * y + l * z + n
    }
    const wet = sort === SORT.thing && paint !== undefined && paint.getW(who[0]!) === tile.water
    maker.add(v[0]!, v[1]!, v[2]!, v[3]!, v[4]!, v[5]!, v[6]!, v[7]!, v[8]!, wet ? SORT.water : sort,
      ...(wet ? [deep(0), deep(1), deep(2)] as const : []))
  }
}

/**
 * All that stands under `root`, whose own metres are the site's: a piece at each asking, and the ground at the end. `more`: what stands on its edge or over it and hangs elsewhere in the scene, the arches
 * and fences between two zones and the gondolas that go over several. `lies`: the site's corner on the island, by which its water is drawn.
 */
export function* footing(root: Object3D, box: { readonly x0: number; readonly z0: number; readonly x1: number; readonly z1: number }, more: readonly Object3D[] = [], lies: Corner = { x: 0, z: 0 }): Generator<undefined, DrawnWorld> {
  const maker = worldMaker(box), meshes: { readonly o: Mesh; readonly sort: Sort; /** Where it stands in the site: as it is now, for the site itself may be moved while its ground is read. */ readonly at: Matrix4 }[] = []
  const walk = (o: Object3D, sort: Sort, moves: boolean): void => {
    const name = o.name.replace(/@.*/, '')
    if ((!o.visible && !o.userData.joined) || NOT.has(name)) return
    if (name === 'what moves') { for (const c of o.children) if (STANDS.test(c.name)) walk(c, SORT.thing, false); return }
    const mine = GROWS.test(name) ? SORT.plant : sort, { stops } = o.userData as { readonly stops?: Float32Array }
    // What says itself where it stops him: the cliffs' net, whose web hangs over him.
    if (stops) for (let i = 0; i + 8 < stops.length; i += 9) maker.add(stops[i]!, stops[i + 1]!, stops[i + 2]!, stops[i + 3]!, stops[i + 4]!, stops[i + 5]!, stops[i + 6]!, stops[i + 7]!, stops[i + 8]!, SORT.thing)
    else if (o instanceof Mesh) meshes.push({ o, sort: mine, at: home.clone().multiply(o.matrixWorld) })
    for (const c of o.children) walk(c, mine, moves)
  }
  for (const o of [root, ...more]) o.updateWorldMatrix(true, true)
  const home = root.matrixWorld.clone().invert()
  for (const o of [root, ...more]) walk(o, SORT.thing, false)
  for (const { o, sort, at: stands } of meshes) {
    const { geometry: g } = o, p = g.getAttribute('position') as Attribute | undefined, paint = g.getAttribute('paint') as Attribute | undefined
    if (!p) continue
    const count = Math.min(g.index?.count ?? p.count, g.drawRange.count)
    if (o instanceof InstancedMesh) for (let i = 0; i < o.count; i++) {
      o.getMatrixAt(i, one)
      lay(maker, p, paint, g.index, 0, count, at.multiplyMatrices(stands, one), sort, lies)
      if (i % 40 === 39) yield
    } else for (let from = 0; from < count; from += PIECE) { lay(maker, p, paint, g.index, from, Math.min(count, from + PIECE), stands, sort, lies); if (from + PIECE < count) yield }
    yield
  }
  return yield* maker.finish()
}
