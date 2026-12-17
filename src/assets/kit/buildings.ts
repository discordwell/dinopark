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

/** A thick wall with matching fracture plugs. The mouth retains its exposed aggregate edges. */
export function fracture(
  b: Masonry,
  w: number,
  h: number,
  front: number,
  depth: number,
  color: string,
  window?: Outline,
) {
  const rim: Outline = [
    [-.34, -.29],
    [-.47, -.10],
    [-.41, .04],
    [-.51, .21],
    [-.32, .30],
    [-.26, .46],
    [.01, .41],
    [.20, .47],
    [.37, .31],
    [.34, .21],
    [.50, .07],
    [.41, -.11],
    [.43, -.26],
    [.21, -.36],
    [.06, -.32],
    [-.18, -.40],
  ]
  const hole: Outline = rim.map(([x, y]) => [x * w * .54, h * (.5 + y)])
  const shape = new T.Shape([[-w / 2, 0], [w / 2, 0], [w / 2, h], [-w / 2, h]].map(([x, y]) => new T.Vector2(x, y)))
  shape.holes.push(new T.Path(hole.map(([x, y]) => new T.Vector2(x, y))))
  const intact = b.group('intact'), wreck = b.group('wreck')
  const wall = new T.ExtrudeGeometry(shape, { depth, bevelEnabled: false })
  part(window ? wreck.g : b.g, b.m, wall, color, [0, 0, front - depth])
  if (window) {
    shape.holes = [new T.Path(window.map(([x, y]) => new T.Vector2(x, y)))]
    part(intact.g, b.m, new T.ExtrudeGeometry(shape, { depth, bevelEnabled: false }), color, [0, 0, front - depth])
  } else intact.relief(color, hole, front, depth)
  for (const i of [1, 3, 5, 9, 11, 13]) {
    const [x, y] = hole[i]!
    const tip: Vec = [x * .87, y * .84 + .2, front + .3]
    wreck.bar('#805e48', [x * 1.02, y, front - depth * .55], tip, .038)
    wreck.bar('#9b7861', tip, [tip[0] * .94, tip[1] - .13, tip[2] + .23], .035, .025)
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
