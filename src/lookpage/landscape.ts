import * as T from 'three'
import { type Cost, meshCost } from '../assets/kit/cost.ts'
import { batch, block, clay, part, random, type Vec } from '../assets/kit/forms.ts'
import { type Lamp, practicals, wetGround } from '../assets/kit/practicals.ts'
import type { AssetDef } from '../contract/assets.ts'

const lamps: Lamp[] = [
  { pos: [-11.6, 5.8, .4], color: '#def8ff', intensity: 79 },
  { pos: [-20.8, 7.25, 11.6], color: '#d8f2ff', intensity: 250 },
  { pos: [-13.7, .63, 7.8], color: '#ffb476', intensity: 16 },
  { pos: [-16, 6.8, -13.5], color: '#ffad57', intensity: 225 },
  { pos: [1.8, 6.8, -14.9], color: '#e3f5ff', intensity: 210 },
]

/**
 * The breach's grey cast on a standard material. The look's kit draws its assets with its own shader
 * (no colour to tint, its night ink does that), which threw on eye-breach: 'reading set' of undefined.
 */
function dim(material: T.Material | T.Material[], hex: string): void {
  for (const m of Array.isArray(material) ? material : [material]) if (m instanceof T.MeshStandardMaterial) m.color.set(hex)
}

function caldera(scene: T.Scene, breach: boolean) {
  const rng = random(142), ground = new T.Group(), mat = clay()
  if (breach) mat.color.set('#587a83')
  mat.flatShading = true
  mat.side = T.DoubleSide
  // Eroded caldera wall: concentric irregular shelves, with offset peaks on the rim.
  for (let layer = 0; layer < 2; layer++) {
    const coords: number[] = [], colors: number[] = [], indices: number[] = [], n = 180
    for (let k = 0; k <= n; k++) {
      const theta = (k % n) * Math.PI * 2 / n,
        height = 6 + layer * 8 + 4 * Math.sin(theta * 3 + .6) + 4 * Math.sin(theta * 9 + layer) +
          Math.pow(.5 + .5 * Math.cos(theta * 5 - layer), 6) * (9 + layer * 6) + 2 * rng()
      for (let j = 0; j < 4; j++) {
        const r = 66 + layer * 41 + j * 4 + 3 * Math.sin(theta * 13) + rng() * 1.9
        coords.push(Math.cos(theta) * r, j === 0 ? -2 : height * [0, .44, .76, 1][j]!, Math.sin(theta) * r)
        const c = new T.Color(
          (layer ? ['#457573', '#509498', '#76a2a0', '#8aa5a0'] : ['#245c57', '#477766', '#6c9179', '#7f9f7e'])[j]!,
        ).multiplyScalar(.90 + rng() * .17)
        c.toArray(colors, colors.length)
        if (k && j) {
          const a = (k - 1) * 4 + j - 1
          indices.push(a, a + 4, a + 1, a + 1, a + 4, a + 5)
        }
      }
    }
    const geom = new T.BufferGeometry()
    geom.setAttribute('position', new T.Float32BufferAttribute(coords, 3))
    geom.setIndex(indices)
    geom.computeVertexNormals()
    part(ground, mat, geom, '#ffffff')
    geom.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  }
  batch(ground)
  ground.traverse((node) => node.castShadow = false)
  scene.add(ground)
}

function waterhole(g: T.Group, m: T.Material) {
  const n = 72, x = -9, z = -3
  const shore = (a: number) => 1 + .11 * Math.sin(3 * a + .2) + .055 * Math.cos(5 * a) + .035 * Math.sin(8 * a + .7)
  // Nested contours descend from the warm bank into the blue spring.
  const bands: [number, number, string][] = [
    [1.12, .042, '#b8ba78'],
    [1.045, .051, '#dec58e'],
    [1, .059, '#98c69f'],
    [.934, .066, '#68bba7'],
    [.84, .073, '#419e97'],
    [.69, .079, '#328e90'],
  ]
  for (const [scale, y, color] of bands) {
    const p = [x, y, z], ix: number[] = []
    for (let i = 0; i <= n; i++) {
      const a = i * 2 * Math.PI / n, r = scale * shore(a)
      p.push(x + r * 6.6 * Math.cos(a), y, z + r * 4.5 * Math.sin(a))
      if (i) ix.push(0, i + 1, i)
    }
    const geo = new T.BufferGeometry()
    geo.setAttribute('position', new T.Float32BufferAttribute(p, 3))
    geo.setIndex(ix)
    geo.computeVertexNormals()
    part(g, m, geo, color)
  }
  const rng = random(288)
  for (let i = 0; i < 63; i++) {
    const a = rng() * 6.28, s = Math.sqrt(rng()) * .82, width = .1 + .42 * rng()
    block(g, m, i % 4 ? '#89c9b0' : '#baddc2', [x + 6.4 * Math.cos(a) * s, .085, z + 4.4 * Math.sin(a) * s], [
      width,
      .008,
      .017 + rng() * .035,
    ])
  }
  // The pool has a raised source on its far bank. The water shelves face the terrace.
  const basalt = ['#586f65', '#708477', '#859484', '#9ca38b']
  for (let k = 0; k < 13; k++) {
    const a = k * 2.4, r = k === 0 ? 0 : 1.25 + rng() * 1.1
    const bx = -12.65 + Math.cos(a) * r, bz = -7.05 + Math.sin(a) * r * .67
    const height = .75 + (1 - r / 3) * 1.16 + rng() * .4, radius = .60 + rng() * .58
    for (let j = 0; j < 3; j++) {
      const face = new T.CylinderGeometry(radius * (1 - .06 * j), radius * (1 - .04 * j), height / 3, 6)
      face.rotateY(a)
      part(g, m, face, basalt[(j + k % 2) % 4]!, [bx, .03 + (j + .5) * height / 3, bz])
    }
  }
  const falls = [
    [-12.65, 1.67, -6.91],
    [-12.48, 1.68, -5.92],
    [-12.42, 1.56, -5.71],
    [-12.36, .63, -5.60],
    [-12.21, .52, -5.27],
    [-12.02, .095, -5.04],
    [-11.94, .092, -4.67],
  ]
  const sheet = (offset: number, width: number, color: string, raise: number) => {
    const verts: number[] = [], idx: number[] = []
    for (const [i, v] of falls.entries()) {
      for (const sign of [-1, 1]) {
        verts.push(v[0]! + offset + sign * width * (1 + .055 * i), v[1]! + raise, v[2]! + raise)
      }
      if (i) {
        const a = (i - 1) * 2
        idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3)
      }
    }
    const geo = new T.BufferGeometry()
    geo.setAttribute('position', new T.Float32BufferAttribute(verts, 3))
    geo.setIndex(idx)
    geo.computeVertexNormals()
    part(g, m, geo, color)
  }
  sheet(0, .42, '#7fcaba', .007)
  sheet(-.17, .061, '#ccdfc4', .016)
  sheet(.13, .027, '#e2ead0', .019)
  for (let i = 0; i < 12; i++) {
    const foam = new T.CircleGeometry(1, 12).rotateX(-Math.PI / 2).scale(.15 + rng() * .34, 1, .06 + rng() * .18)
    part(g, m, foam, '#bedcca', [-11.98 + (rng() - .5) * 1.4, .10, -4.75 + (rng() - .5) * .5])
  }
}
export function habitat(scene: T.Scene, registry: Map<string, AssetDef>, breach: boolean) {
  caldera(scene, breach)
  function place(id: string, x: number, z: number, rot = 0) {
    const asset = registry.get(id)!.make()
    asset.root.position.set(x, 0, z)
    asset.root.rotation.y = rot
    if (breach && !id.startsWith('ground.')) {
      asset.root.traverse((node) => {
        if (node instanceof T.Mesh && node.material.vertexColors) dim(node.material, '#a0b8ba')
      })
    }
    scene.add(asset.root)
    return asset
  }
  practicals(scene, lamps, breach)
  for (const id of ['ground.park', 'ground.pen']) {
    const ground = place(id, 0, 0)
    if (breach) {
      ground.root.traverse((node) => {
        if (node instanceof T.Mesh) wetGround(node.material, lamps)
      })
    }
  }
  for (const x of [-16, -8, 0, 8, 16]) {
    place('fence.heavy', x, -16, Math.PI)
    place('fence.heavy', x, 16)
  }
  for (const z of [-12, -4, 4, 12]) {
    place('fence.heavy', 20, z, Math.PI / 2)
    if (z !== 4) {
      const bay = place('fence.heavy', -20, z, -Math.PI / 2)
      if (breach && z === -4) {
        bay.root.traverse((node) => {
          if (!(node instanceof T.Mesh)) return
          const coords = node.geometry.getAttribute('position')
          for (let i = 0; i < coords.count; i++) {
            const x = coords.getX(i), y = coords.getY(i)
            const bend = T.MathUtils.smoothstep(x, -3.7, 3.9) * Math.max(0, y - .54)
            coords.setXYZ(i, x + .25 * bend, y - .78 * bend, coords.getZ(i) + .65 * bend)
          }
          coords.needsUpdate = true
          node.geometry.computeVertexNormals()
          node.geometry.computeBoundingSphere()
        })
      }
    }
  }
  place('gate.pen', -20, 4, -Math.PI / 2).setPose(breach ? 'open' : 'closed', 1)
  place('platform.viewing', 8, 18.25)
  place('station.security', -24, -3, -Math.PI / 2)
  const landscape = new T.Group(), m = clay(), rng = random(627)
  if (breach) m.color.set('#889ba1')
  waterhole(landscape, m)
  // Service paving wraps behind the viewing deck and leads through the west gate.
  block(landscape, m, '#c6bb98', [0, .002, 21.1], [51, .032, 4.6])
  block(landscape, m, '#c6bb98', [-24, .002, 9.1], [4.9, .032, 24])
  block(landscape, m, '#bbab8e', [-20, .025, 4], [9, .028, 5.3])
  for (let i = 0; i < 28; i++) block(landscape, m, '#968e76', [-25 + i * 1.86, .027, 21.1], [.022, .007, 4.56])
  function rock(x: number, z: number, size: number) {
    const geo = new T.IcosahedronGeometry(1, 1)
    geo.scale(size * (1 + .5 * rng()), size * (.58 + .5 * rng()), size).rotateY(rng() * 6.28)
    const rock = part(landscape, m, geo, ['#7b8976', '#94a18a', '#657d73', '#adac8c'][Math.floor(rng() * 4)]!, [
      x,
      .14 * size,
      z,
    ])
    rock.rotation.z = (rng() - .5) * .28
  }

  // Keep the three sight lines open while framing the habitat with plants of different heights.
  const clusters: Vec[] = [
    [-16, 0, -13.6],
    [-15, 0, -14.1],
    [-3, 0, -14.7],
    [8, 0, -13.9],
    [16, 0, -11],
    [17, 0, -4],
    [16, 0, 10],
    [-17.2, 0, 13.9],
    [-8, 0, 13],
    [-14, 0, -4],
    [-9.4, 0, -5.95],
    [-9, 0, 1],
    [-27, 0, -9],
    [22, 0, 13],
    [16, 0, 24],
    [-15, 0, 24],
  ]
  const flora = new Map<string, T.Matrix4[]>()
  const seedPlant = (name: string, x: number, z: number, size: number) => {
    // Keep a four-metre verge on the pursuit route, including the frond overhang.
    const transform = new T.Object3D()
    transform.position.set(x, 0, z)
    transform.rotation.y = rng() * 6.28
    if (x > -8 && x < 22 && Math.abs(z + 8.8) < 4.1) return
    transform.scale.setScalar(size)
    transform.updateMatrix()
    const list = flora.get(name) ?? []
    list.push(transform.matrix)
    flora.set(name, list)
  }
  for (const [i, [x, , z]] of clusters.entries()) {
    if ([1, 4, 6, 12, 14].includes(i)) seedPlant('plant.sea-almond', x, z, .62 + rng() * .37)
    if ([0, 3, 7, 12, 13, 15].includes(i)) seedPlant('plant.areca', x, z, .82 + rng() * .34)
    for (let j = 0; j < 2; j++) {
      seedPlant('plant.heliconia', x + (rng() - .5) * 2.9, z + (rng() - .5) * 2.9, .53 + rng() * .43)
    }
    for (let j = 0; j < 4; j++) {
      seedPlant('plant.rosette', x + (rng() - .5) * 4.7, z + (rng() - .5) * 4.7, .46 + rng() * .56)
    }
    for (let j = 0; j < 3; j++) rock(x + (rng() - .5) * 3.9, z + (rng() - .5) * 3.9, .30 + rng() * .86)
  }
  // Distant coastal belt. Vary scale, grouping and tree line between mountain layers.
  for (let i = 0; i < 69; i++) {
    const a = rng() * 6.28, r = 34 + rng() * 26, x = Math.cos(a) * r, z = Math.sin(a) * r
    const clearing = x < -25 && z > -21 && z < -5 ? .46 : 1
    seedPlant(
      i % 5 === 0 ? 'plant.areca' : i % 4 === 0 ? 'plant.heliconia' : 'plant.sea-almond',
      x,
      z,
      (.87 + rng() * .79) * clearing,
    )
  }
  const plants: Record<string, Cost> = {}
  for (const [name, matrices] of flora) {
    const prototype = registry.get(name)!.make()
    plants[name] = meshCost(prototype.root)
    const cells = new Map<string, T.Matrix4[]>()
    for (const matrix of matrices) {
      const key = Math.floor(matrix.elements[12]! / 36) + ',' + Math.floor(matrix.elements[14]! / 36)
      const list = cells.get(key) ?? []
      list.push(matrix)
      cells.set(key, list)
    }
    prototype.root.traverse((node) => {
      if (!(node instanceof T.Mesh)) return
      if (breach) dim(node.material, '#94abb1')
      for (const cell of cells.values()) {
        const mesh = new T.InstancedMesh(node.geometry, node.material, cell.length)
        cell.forEach((matrix, i) => mesh.setMatrixAt(i, matrix))
        mesh.castShadow = mesh.receiveShadow = true
        scene.add(mesh)
      }
    })
  }

  // Three splayed toe impressions on the damp approach to the spring.
  for (let i = 0; i < 7; i++) {
    const t = i / 6, x = -5.1 + t * 10.3, z = 3.8 + .54 * Math.sin(3 * t) + (i % 2 - .5) * .75
    for (const toe of [-1, 0, 1]) {
      const pad = new T.CircleGeometry(1, 10).rotateX(-Math.PI / 2).scale(.19, .01, .066).rotateY(toe * .52)
      part(landscape, m, pad, '#a69766', [x + Math.cos(toe * .52) * .13, .028, z + toe * .125])
    }
  }
  // Scattered stands of low grass use tapered, folded geometry and a common draw.
  const vertices: number[] = [], colors: number[] = [], indices: number[] = []
  for (let i = 0; i < 1100; i++) {
    const x = (rng() - .5) * 39, z = (rng() - .5) * 31
    if (((x + 9) / 7.7) ** 2 + ((z + 3) / 5.5) ** 2 < 1.04) continue
    const bright = rng() > .81, scale = .07 + .22 * rng()
    for (let j = 0; j < 5; j++) {
      const a = rng() * Math.PI * 2, dx = Math.cos(a) * scale, dz = Math.sin(a) * scale
      const bx = x + dx * .44, bz = z + dz * .44, k = vertices.length / 3
      vertices.push(
        bx + dz * .19,
        .025,
        bz - dx * .19,
        bx - dz * .19,
        .025,
        bz + dx * .19,
        bx + dx * .57,
        scale * (.76 + rng()),
        bz + dz * .57,
      )
      vertices.push(bx + dx * .10, scale * .40, bz + dz * .10)
      indices.push(k, k + 3, k + 2, k + 3, k + 1, k + 2)
      const c = new T.Color(bright ? '#c4b668' : '#658c4e')
      for (let v = 0; v < 4; v++) c.toArray(colors, colors.length)
    }
  }
  const turf = new T.BufferGeometry()
  turf.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
  turf.setIndex(indices)
  turf.computeVertexNormals()
  const leaves = clay()
  leaves.side = T.DoubleSide
  part(landscape, leaves, turf, '#ffffff')
  turf.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  batch(landscape)
  scene.add(landscape)
  return plants
}
