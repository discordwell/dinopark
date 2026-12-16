import * as T from 'three'
import { batch, block, clay, part, random, type Vec } from '../../assets/style/canopy/forms.ts'
import type { AssetDef } from '../../contract/assets.ts'

export function atmosphere(scene: T.Scene, dusk: boolean) {
  const sky = new T.ShaderMaterial({
    side: T.BackSide,
    depthWrite: false,
    uniforms: { dusk: { value: dusk ? 1 : 0 } },
    vertexShader: `varying vec3 vDir;
    void main(){vDir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}`,
    fragmentShader: `uniform float dusk;varying vec3 vDir;
    float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
    float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
    void main(){vec3 d=normalize(vDir);float y=max(d.y,0.);
      vec3 horizon=mix(vec3(.77,.91,.84),vec3(.99,.73,.32),dusk);
      vec3 zenith=mix(vec3(.17,.65,.83),vec3(.25,.33,.36),dusk);
      vec3 col=mix(horizon,zenith,smoothstep(-.02,.60,y));
      vec2 p=d.xz/(.16+y)*2.8+vec2(13.,5.);
      float n=noise(p)*.51+noise(p*2.)*.28+noise(p*4.1)*.14+noise(p*8.2)*.07;
      float cloud=smoothstep(.43,.68,n)*smoothstep(.01,.12,y);
      col=mix(col,mix(vec3(.95,.97,.87),vec3(.35,.36,.36),dusk),cloud*mix(.69,.79,dusk));
      float sun=dot(d,normalize(vec3(-.83,.23,-.51)));col+=vec3(.15,.085,.02)*pow(max(0.,sun),14.)*dusk;
      gl_FragColor=vec4(col,1.);
    }`,
  })
  const dome = new T.Mesh(new T.SphereGeometry(260, 28, 16), sky)
  dome.renderOrder = -5
  scene.add(dome)
  const rng = random(142), ground = new T.Group(), mat = clay()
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
  function place(id: string, x: number, z: number, rot = 0) {
    const asset = registry.get(id)!.make()
    asset.root.position.set(x, 0, z)
    asset.root.rotation.y = rot
    scene.add(asset.root)
    return asset
  }
  place('ground.reserve', 0, 0)
  place('ground.paddock', 0, 0)
  for (const x of [-16, -8, 0, 8, 16]) {
    place('fence.heavy', x, -16, Math.PI)
    place(x === 8 ? 'fence.light' : 'fence.heavy', x, 16)
  }
  for (const z of [-12, -4, 4, 12]) {
    place('fence.heavy', 20, z, Math.PI / 2)
    if (z !== 4) place('fence.heavy', -20, z, -Math.PI / 2)
  }
  place('gate.sluice', -20, 4, -Math.PI / 2).setPose(breach ? 'open' : 'closed', 1)
  place('platform.overlook', 8, 18.25)
  place('building.security', -24, -3, -Math.PI / 2)
  const landscape = new T.Group(), m = clay(), rng = random(627)
  waterhole(landscape, m)
  // Service paving wraps behind the viewing deck and leads through the west gate.
  block(landscape, m, '#c6bb98', [0, .002, 21.1], [51, .032, 4.6])
  block(landscape, m, '#c6bb98', [-24, .002, 9.1], [4.9, .032, 24])
  block(landscape, m, '#bbab8e', [-20, .025, 4], [9, .028, 5.3])
  for (let i = 0; i < 28; i++) block(landscape, m, '#968e76', [-25 + i * 1.86, .027, 21.1], [.022, .007, 4.56])
  function rock(x: number, z: number, size: number) {
    const geo = new T.DodecahedronGeometry(1, 0)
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
    [-13, 0, -13],
    [-3, 0, -14.7],
    [8, 0, -13],
    [16, 0, -11],
    [17, 0, -4],
    [16, 0, 10],
    [-14, 0, 11],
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
    const transform = new T.Object3D()
    transform.position.set(x, 0, z)
    transform.rotation.y = rng() * 6.28
    transform.scale.setScalar(size)
    transform.updateMatrix()
    const list = flora.get(name) ?? []
    list.push(transform.matrix)
    flora.set(name, list)
  }
  for (const [i, [x, , z]] of clusters.entries()) {
    if ([1, 4, 6, 12, 14].includes(i)) seedPlant('flora.sea-almond', x, z, .62 + rng() * .37)
    if ([0, 3, 7, 12, 13, 15].includes(i)) seedPlant('flora.areca', x, z, .82 + rng() * .34)
    for (let j = 0; j < 2; j++) {
      seedPlant('flora.heliconia', x + (rng() - .5) * 2.9, z + (rng() - .5) * 2.9, .53 + rng() * .43)
    }
    for (let j = 0; j < 6; j++) {
      seedPlant('flora.rosette', x + (rng() - .5) * 4.7, z + (rng() - .5) * 4.7, .46 + rng() * .56)
    }
    for (let j = 0; j < 3; j++) rock(x + (rng() - .5) * 3.9, z + (rng() - .5) * 3.9, .30 + rng() * .86)
  }
  // Distant coastal belt. Vary scale, grouping and tree line between mountain layers.
  for (let i = 0; i < 105; i++) {
    const a = rng() * 6.28, r = 34 + rng() * 26, x = Math.cos(a) * r, z = Math.sin(a) * r
    const clearing = x < -25 && z > -21 && z < -5 ? .46 : 1
    seedPlant(
      i % 5 === 0 ? 'flora.areca' : i % 4 === 0 ? 'flora.heliconia' : 'flora.sea-almond',
      x,
      z,
      (.87 + rng() * .79) * clearing,
    )
  }
  for (const [name, matrices] of flora) {
    const prototype = registry.get(name)!.make()
    const cells = new Map<string, T.Matrix4[]>()
    for (const matrix of matrices) {
      const key = Math.floor(matrix.elements[12]! / 18) + ',' + Math.floor(matrix.elements[14]! / 18)
      const list = cells.get(key) ?? []
      list.push(matrix)
      cells.set(key, list)
    }
    prototype.root.traverse((node) => {
      if (!(node instanceof T.Mesh)) return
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
      indices.push(k, k + 1, k + 2)
      const c = new T.Color(bright ? '#c4b668' : '#658c4e')
      for (let v = 0; v < 3; v++) c.toArray(colors, colors.length)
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
}
