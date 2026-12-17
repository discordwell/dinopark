import {
  BoxGeometry,
  BufferGeometry,
  CylinderGeometry,
  Float32BufferAttribute,
  IcosahedronGeometry,
  MeshStandardMaterial,
  PlaneGeometry,
} from 'three'
import { part, type Vec } from '../kit/forms.ts'
import { fadeInDaylight, glowingPane, halo, spill } from '../kit/practicals.ts'
import { litSign } from '../kit/facilities.ts'
import { coral, cream, foot, mint, ochre, pale, sea, steel, structure } from '../kit/buildings.ts'

export const visitorCenter = structure('building.visitor-center', (b) => {
  b.course(foot, [0, .16, 0], [36, .32, 30], 3.8)
  // Terrace steps follow the broad front of a round ticket hall.
  for (const [y, r] of [[.33, 13.7], [.55, 13.17], [.77, 12.64]] as const) {
    part(b.g, b.m, new CylinderGeometry(r, r, .23, 28).scale(1.19, 1, .94), cream, [0, y, -.6])
  }
  const radius = 8.35, center = -1.3
  const glazing = new MeshStandardMaterial({
    color: '#96c8c1',
    transparent: true,
    opacity: .28,
    roughness: .18,
    depthWrite: false,
  })
  for (let i = 0; i < 20; i++) {
    const a = (i + .5) * Math.PI / 10, sx = Math.sin(a), cz = Math.cos(a)
    if (i === 0 || i === 19) continue
    const panel = glowingPane(
      b,
      new PlaneGeometry(2.43, 3.70),
      [(radius - .76) * sx, 2.65, center + (radius - .76) * cz],
      i % 3 ? '#747c69' : '#827963',
      i % 3 ? '#edc992' : '#f4dba6',
    )
    panel.rotation.y = a
    part(b.g, glazing, new PlaneGeometry(2.67, 3.69), '#ffffff', [radius * sx, 2.65, center + radius * cz]).rotation.y =
      a
    if (i % 3 === 1) {
      const px = (radius - .37) * sx, pz = center + (radius - .37) * cz
      b.box(sea, [px, 3.98, pz], [.045, .87, .045])
      b.box('#a98255', [px, 3.52, pz], [.53, .18, .26]).rotation.y = a
      b.lit('#ffe6ad', [px, 3.41, pz], [.45, .052, .23]).rotation.y = a
    }
    b.box(cream, [radius * Math.sin(a - Math.PI / 20), 2.70, center + radius * Math.cos(a - Math.PI / 20)], [
      .22,
      3.78,
      .24,
    ])
    b.box(mint, [radius * sx, 1.48, center + radius * cz], [2.7, .18, .40]).rotation.y = a
  }
  for (const x of [-1, 1]) {
    const pane = glowingPane(b, new BoxGeometry(1.61, 2.53, .10), [x * .86, 2.19, 6.8], '#586e69', '#d6bb92')
    for (const edge of [-.8, .8]) b.box(sea, [pane.position.x + edge, 2.19, 6.88], [.085, 2.62, .14])
    b.box(ochre, [x * .22, 1.94, 6.96], [.066, .64, .065])
  }
  b.box(cream, [0, 3.53, 6.83], [3.49, .18, .23])
  b.box('#ad895e', [2.87, 1.75, 6.57], [1.94, .17, .57]).rotation.y = .32
  b.box(sea, [0, 1.44, 3.9], [5.8, 1.1, 1.08])
  b.box(cream, [0, 2.05, 3.9], [6.0, .16, 1.23])
  // Overlapping radial roof leaves have rolled fascias, folded ridges and ochre soffits.
  const panels = 18
  for (let i = 0; i < panels; i++) {
    const a = i * 2 * Math.PI / panels, right = (i + 1) * 2 * Math.PI / panels, mid = (a + right) / 2
    const coord = (
      angle: number,
      r: number,
      h: number,
    ): Vec => [Math.sin(angle) * r * 1.14, h, center + Math.cos(angle) * r]
    const edge = 13.34 + 1.30 * Math.cos(a), next = 13.34 + 1.30 * Math.cos(right)
    const rise = 5.55 + 1.20 * Math.cos(a), nextRise = 5.55 + 1.20 * Math.cos(right)
    const points = [
      coord(a, 2.25, 10.4),
      coord(right, 2.25, 10.4),
      coord(right, next, nextRise),
      coord(mid, (edge + next) * .51, (rise + nextRise) / 2 + .52),
      coord(a, edge, rise),
      coord(mid, 7.5, 8.83),
    ]
    const pigment = '#519a8e'
    for (const [dy, col] of [[0, pigment], [-.25, '#b6946e']] as const) {
      const geo = new BufferGeometry()
      geo.setAttribute('position', new Float32BufferAttribute(points.flatMap(([x, y, z]) => [x, y + dy, z]), 3))
      const idx = [0, 5, 1, 1, 5, 2, 2, 5, 3, 3, 5, 4, 4, 5, 0]
      geo.setIndex(dy ? idx.reverse() : idx)
      geo.computeVertexNormals()
      part(b.g, b.m, geo, col)
    }
    // Follow the folds with a continuous collar around the raised roof lantern.
    const band = new BufferGeometry(), verts: number[] = []
    for (const t of [.24, .40]) {
      for (const [inner, outer] of [[0, 4], [0, 5], [1, 5], [1, 2]] as const) {
        const u = points[inner]!, v = points[outer]!
        verts.push(u[0] + t * (v[0] - u[0]), u[1] + t * (v[1] - u[1]) + .025, u[2] + t * (v[2] - u[2]))
      }
    }
    band.setAttribute('position', new Float32BufferAttribute(verts, 3))
    band.setIndex([0, 4, 1, 1, 4, 5, 1, 5, 2, 2, 5, 6, 2, 6, 3, 3, 6, 7])
    band.computeVertexNormals()
    part(b.g, b.m, band, '#dbc999')
    for (const k of [2, 3]) {
      const p = points[k]!, q = points[k + 1]!
      b.bar(cream, p, q, .15, .15, 5)
    }
    b.bar('#65988c', points[0]!, points[4]!, .048, .048, 4)
    if (i > 0 && i % 2 === 0) {
      const base = coord(a, 11.2, .86), cap = coord(a, 12.72, rise - .15)
      b.bar('#b69066', base, cap, .30, .18, 6)
      b.bar(cream, [base[0], 3.67, base[2]], coord(a + .13, 12.68, rise - .13), .16, .12, 6)
    }
  }
  // A warm clerestory above the canopy, capped by eight teal panes in a gold rim.
  b.bar(steel, [0, 10.12, center], [0, 10.48, center], 2.55, 2.48, 16)
  glowingPane(b, new CylinderGeometry(2.29, 2.42, 1.16, 16, 1, true), [0, 11.04, center], '#b77e40', '#ffe7ac')
  b.bar(ochre, [0, 11.60, center], [0, 11.74, center], 2.49, 2.49, 16)
  b.bar('#3f9397', [0, 11.73, center], [0, 11.94, center], 2.26, .27, 16)
  for (let i = 0; i < 8; i++) {
    const x = Math.sin(i * Math.PI / 4), z = Math.cos(i * Math.PI / 4)
    b.bar(steel, [x * 2.42, 10.46, center + z * 2.42], [x * 2.3, 11.61, center + z * 2.3], .078, .078, 4)
    b.bar(pale, [x * 2.25, 11.76, center + z * 2.25], [0, 11.95, center], .052, .052, 4)
  }
  halo(b, [0, 11.66, center + 2.4], '#ffbe62', 5.45, .56)
  // Hang the fascia from the front fold and keep the approach clear of posts.
  for (const x of [-3.84, 3.84]) {
    b.bar('#b69066', [x, .82, 10.1], [x, 6.98, 12.64], .28, .18, 6)
    b.lit('#ffe8bc', [x, 5.37, 12.89], [.52, .14, .41])
  }
  b.course(coral, [0, 6.12, 13.13], [9.67, 1.44, .86], .20)
  litSign(b.g, 9.23, 1.21, [0, 6.13, 13.58], 'CALDERA RESERVE', 'V I S I T O R   C E N T R E     /     BASIN WALK')
  b.lit('#ffdf9c', [0, 3.46, 7.0], [3.32, .085, .12])
  spill(b, [0, 3.41, 7.09], '#ffcf88', 4.25, 1.74, .52, 'wall')
  spill(b, [0, .895, 8.48], '#ffc06f', 6.3, 6.27, .93)
  // Follow both front facets of the stepped drum. At eye height the risers
  // receive more visible light than the narrow horizontal treads.
  for (const [y, r] of [[.33, 13.7], [.55, 13.17], [.77, 12.64]] as const) {
    for (const s of [-1, 1]) {
      const wash = spill(b, [s * 1.65, y, .94 * r - .73], '#ffbd66', 3.76, .26, .66, 'wall', true)
      wash.rotation.y = s * .089
    }
  }
  for (const [y, z] of [[.68, 11.53], [.46, 12.02], [.332, 12.9]] as const) {
    spill(b, [0, y, z], '#ffc276', 7.43, 2.6, .77)
  }
  for (const x of [-9.0, 9.0]) {
    b.course('#b7785c', [x, .72, 10.23], [3.59, .8, 1.48], .42)
    for (let i = 0; i < 5; i++) {
      const leaf = new IcosahedronGeometry(1, 0).scale(.29, .85, .31)
      leaf.rotateZ((i - 2) * .38)
      part(b.g, b.m, leaf, i % 2 ? '#5c9576' : '#387e70', [x + (i - 2) * .41, 1.48, 10.22])
    }
  }
  for (const a of [-.90, -.46, .46, .90]) {
    const x = Math.sin(a) * 11.2, z = center + Math.cos(a) * 11.2
    b.bar(steel, [x, 4.5, z], [x, 6.7, z], .045, .045, 5)
    halo(b, [x, 4.36, z], '#ffda9a', 2.0, .57)
    spill(b, [x, .897, z], '#ffce89', 4.6, 4.8, .70)
    b.lit('#ffe7ad', [x, 4.41, z], [.61, .28, .61])
  }
  for (const x of [-8.7, 8.7]) {
    b.box(steel, [x, 1.11, 7.81], [2.6, .5, .51])
    b.box('#b78c61', [x, 1.41, 7.81], [3.16, .16, .76])
  }
  fadeInDaylight(b)
})
