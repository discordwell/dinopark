import { DoubleSide, MeshStandardMaterial } from 'three'
import { fadeInDaylight, halo, spill } from '../kit/practicals.ts'
import { cream, foot, mint, ochre, pale, steel, structure, tunnelSection } from '../kit/buildings.ts'

export const glassTunnel = structure('tunnel.glass', (b) => {
  const arc = (inset: number): [number, number][] =>
    Array.from({ length: 17 }, (_, i) => {
      const a = Math.PI * i / 16
      return [(2.5 - inset) * Math.cos(a), .68 + (3.32 - inset) * Math.sin(a)]
    })
  const skin = (outer: number, inner: number) => [...arc(outer), ...arc(inner).reverse()]
  const glazing = new MeshStandardMaterial({
    color: '#86d6d4',
    transparent: true,
    opacity: .22,
    side: DoubleSide,
    roughness: .14,
    metalness: .24,
    depthWrite: false,
  })
  // A narrow grazing reflection follows the barrel and shifts with the observer.
  glazing.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <opaque_fragment>',
      `
      float glint = pow(max(0.,dot(reflect(-normalize(vViewPosition),normal),
        normalize(mat3(viewMatrix)*vec3(.16,.68,.72)))),18.);
      outgoingLight += vec3(.34,.61,.58)*glint;
      #include <opaque_fragment>`,
    )
  }
  glazing.forceSinglePass = true
  tunnelSection(b, skin(.07, .095), -3.98, 3.98, '#ffffff', glazing)
  b.box(foot, [0, .14, 0], [8, .28, 5])
  b.box('#bca781', [0, .30, 0], [8, .09, 4.48])
  for (const s of [-1, 1]) {
    b.box('#679a99', [0, .50, s * 2.39], [8, .57, .22])
    b.box(mint, [0, .72, s * 2.38], [8, .12, .23])
    b.bar(cream, [-4, 1.25, s * 2.12], [4, 1.25, s * 2.12], .06)
    b.box(ochre, [0, .35, s * 1.83], [8, .014, .06])
    for (const x of [-3.85, -1.99, 0, 1.99, 3.85]) {
      b.box(steel, [x, .81, s * 2.14], [.083, .94, .08])
      b.box(steel, [x, .83, s * 2.27], [.37, .19, .22])
      b.lit('#ffe2a2', [x, .84, s * 2.27], [.28, .11, .25])
      halo(b, [x, .85, s * 2.27], '#ffda92', .94, .57)
      spill(b, [x, .68, s * 2.51], '#ffd893', 1.16, .90, .36, 'wall')
      spill(b, [x, .355, s * 1.78], '#ffd489', 1.68, 1.74, .48)
    }
  }
  for (const [x, w] of [[-3.91, .18], [-2, .082], [0, .18], [2, .082], [3.91, .18]] as const) {
    tunnelSection(b, skin(0, .17), x - w / 2, x + w / 2, x % 2 === 0 && x !== 0 ? mint : steel)
  }
  for (const k of [4, 8, 12]) {
    const [z, y] = arc(.11)[k]!
    b.bar(pale, [-4, y, z], [4, y, z], k === 8 ? .062 : .035)
  }
  for (let i = 0; i < 12; i++) b.box('#a08969', [-(11 * .667) / 2 + i * .667, .352, 0], [.025, .01, 4.23])
  fadeInDaylight(b)
})
