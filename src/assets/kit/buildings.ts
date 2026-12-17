import * as T from 'three'
import { type AssetName, assetSpec } from '../../contract/asset-names.ts'
import type { AssetDef } from '../../contract/assets.ts'
import { batch, block, clay, joint, part, rod, type Vec } from './forms.ts'
import { disposeTree } from './materials.ts'
import { buildingEmitter } from './practicals.ts'
import { cream, foot, iron, mint, ochre, steel } from './palette.ts'

export { cream, foot, iron, mint, ochre, steel }
export type { Vec }
export type Outline = [number, number][]
export const sea = '#408e88', glass = '#45939a', pale = '#bde7d1', coral = '#c5664f'

/** Rigid pieces in a common joint share their vertex-painted finish and are batched together. */
export class Masonry {
  readonly g: T.Group
  readonly m: T.Material
  readonly luminous: T.Material
  constructor(g: T.Group, m: T.Material, luminous: T.Material) {
    this.g = g
    this.m = m
    this.luminous = luminous
  }
  box(c: string, pos: Vec, size: Vec) {
    return block(this.g, this.m, c, pos, size)
  }
  lit(c: string, pos: Vec, size: Vec) {
    return block(this.g, this.luminous, c, pos, size)
  }
  bar(c: string, a: Vec, b: Vec, r: number, end = r, sides = 8) {
    return rod(this.g, this.m, c, a, b, r, end, sides)
  }
  group(name: string, pos: Vec = [0, 0, 0]) {
    const group = joint(this.g, ...pos)
    group.name = name
    return new Masonry(group, this.m, this.luminous)
  }
  /** Bake a construction frame into its parent before batching the fixed surfaces. */
  bake() {
    const parent = this.g.parent!
    for (const child of [...this.g.children]) parent.attach(child)
    this.g.removeFromParent()
  }
  // A solid outlined in the XY plane, extending back from its front face.
  relief(c: string, xy: Outline, front: number, depth: number) {
    const shape = new T.Shape(xy.map(([x, y]) => new T.Vector2(x, y)))
    const geo = new T.ExtrudeGeometry(shape, { depth, bevelEnabled: false })
    return part(this.g, this.m, geo, c, [0, 0, front - depth])
  }
  // Chamfer the corners in plan. Successive courses can step back to carry a roof.
  course(c: string, pos: Vec, size: Vec, cut: number) {
    const [w, h, d] = size, x = w / 2, z = d / 2
    const shape = new T.Shape([
      [-x + cut, -z],
      [x - cut, -z],
      [x, -z + cut],
      [x, z - cut],
      [x - cut, z],
      [-x + cut, z],
      [-x, z - cut],
      [-x, -z + cut],
    ].map(([a, b]) => new T.Vector2(a!, b!)))
    const geo = new T.ExtrudeGeometry(shape, { depth: h, bevelEnabled: false }).rotateX(-Math.PI / 2)
    return part(this.g, this.m, geo, c, [pos[0], pos[1] - h / 2, pos[2]])
  }
}

/** Extend a closed cross-section (z,y) along the span axis, with solid end faces. */
export function tunnelSection(
  b: Masonry,
  profile: [number, number][],
  x0: number,
  x1: number,
  pigment: string,
  mat: T.Material = b.m,
) {
  const shape = new T.Shape(profile.map(([z, y]) => new T.Vector2(-z, y)))
  const geometry = new T.ExtrudeGeometry(shape, { depth: x1 - x0, bevelEnabled: false }).rotateY(Math.PI / 2)
  return part(b.g, mat, geometry, pigment, [x0, 0, 0])
}

type Bind = (root: T.Group) => (clip: string, seconds: number) => void
export function structure(
  name: AssetName,
  build: (b: Masonry) => void,
  bind?: Bind,
  lengths: Record<string, number> = {},
  grainPerMetre = 48,
): AssetDef {
  const spec = assetSpec(name)
  const durations = new Map(Object.entries(lengths))
  let prototype: T.Group | undefined, live = 0
  return {
    name,
    size: spec.size,
    make() {
      if (!prototype) {
        const built = new T.Group()
        const finish = clay()
        // Fine-grained cast aggregate breaks up the broad concrete and enamel faces at eye height.
        finish.customProgramCacheKey = () => `cast-aggregate-${grainPerMetre}`
        finish.onBeforeCompile = (shader) => {
          shader.vertexShader = 'varying vec3 castPosition;\n' + shader.vertexShader.replace(
            '#include <begin_vertex>',
            '#include <begin_vertex>\ncastPosition = position;',
          )
          shader.fragmentShader = 'varying vec3 castPosition;\n' + shader.fragmentShader.replace(
            '#include <color_fragment>',
            `#include <color_fragment>
          vec3 cell=floor(castPosition*${grainPerMetre.toFixed(1)});
          float grain=fract(sin(dot(mod(cell,211.),vec3(17.13,53.71,37.49)))*15731.);
          diffuseColor.rgb*=mix(.89,1.035,grain);`,
          )
        }
        const light = buildingEmitter()
        build(new Masonry(built, finish, light))
        batch(built)
        prototype = built
      }
      const root = prototype.clone(true)
      live++
      let disposed = false
      const setPose = bind?.(root) ?? (() => {})
      if (spec.clips[0]) setPose(spec.clips[0], 0)
      return {
        root,
        clips: spec.clips,
        setPose,
        clipLength: (clip) => durations.get(clip) ?? 0,
        dispose() {
          if (disposed) return
          disposed = true
          if (--live === 0 && prototype) {
            disposeTree(prototype)
            prototype = undefined
          }
        },
      }
    },
  }
}

/** Both command shells lose the same rear wall, right through the roof line.
 * The observation glass replaces the armoured shutter in the playable room. */
export function fracture(
  b: Masonry,
  w: number,
  h: number,
  front: number,
  depth: number,
  color: string,
  window?: Outline,
) {
  const intact = b.group('intact'), wreck = b.group('wreck')
  const shape = new T.Shape([[-w / 2, 0], [w / 2, 0], [w / 2, h], [-w / 2, h]].map(([x, y]) => new T.Vector2(x, y)))
  if (window) shape.holes.push(new T.Path(window.map(([x, y]) => new T.Vector2(x, y))))
  part(intact.g, b.m, new T.ExtrudeGeometry(shape, { depth, bevelEnabled: false }), color, [0, 0, front - depth])
  const left: Outline = [
    [-w / 2, 0], [-3.28, 0], [-2.82, .63], [-3.46, 1.10], [-3.18, 1.82],
    [-4.06, 2.22], [-3.64, 2.89], [-4.36, h], [-w / 2, h],
  ]
  const right: Outline = [
    [w / 2, 0], [3.32, 0], [2.83, .60], [3.55, 1.28], [3.13, 1.80],
    [3.68, 2.49], [3.32, 2.99], [4.10, h], [w / 2, h],
  ]
  for (const cheek of [left, right]) {
    wreck.relief(color, cheek, front, depth)
    const s = Math.sign(cheek[0]![0])
    // Anchor each dog-leg in a broken facet. The low bars leave a clear middle path.
    for (const i of [3, 5, 6]) {
      const [x, y] = cheek[i]!
      const elbow: Vec = [x - s * .72, y - .11, front - depth * .83]
      wreck.bar('#946247', [x + s * .13, y, front - depth * .42], elbow, .055, .052, 5)
      wreck.bar('#c99568', elbow, [elbow[0] - s * .28, y - .39, front - depth - .13], .052, .032, 5)
    }
    wreck.relief(foot, [[s * 3.22, .10], [s * 3.04, .76], [s * 2.12, .51], [s * 1.63, .10]], front, depth)
    wreck.bar(sea, [s * 2.45, .31, front - .16], [s * 2.30, 1.17, front], .087, .079, 4)
    wreck.bar(mint, [s * 2.30, 1.17, front], [s * 2.04, 1.37, front + .25], .079, .055, 4)
  }
  return { intact, wreck }
}

export function door(b: Masonry, x: number, z: number, width: number, h: number) {
  b.box(iron, [x, h / 2, z], [width + .26, h, .26])
  b.relief(
    steel,
    [[x - width / 2, .05], [x + width / 2, .05], [x + width / 2, h - .42], [x + width / 2 - .32, h - .13], [
      x - width / 2 + .32,
      h - .13,
    ], [x - width / 2, h - .42]],
    z + .19,
    .1,
  )
  b.box(mint, [x, h * .72, z + .25], [width * .58, .2, .08])
  b.box(ochre, [x + width * .32, h * .40, z + .27], [.09, .4, .09])
}

export function easing(t: number, seconds: number) {
  return T.MathUtils.smoothstep(t, 0, seconds)
}
