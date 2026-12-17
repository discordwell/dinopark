import { DoubleSide, MeshStandardMaterial } from 'three'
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
  glazing.forceSinglePass = true
  tunnelSection(b, skin(.07, .095), -3.98, 3.98, '#ffffff', glazing)
  b.box(foot, [0, .14, 0], [8, .28, 5])
  b.box('#bca781', [0, .30, 0], [8, .09, 4.48])
  for (const s of [-1, 1]) {
    b.box(steel, [0, .50, s * 2.39], [8, .57, .22])
    b.box(mint, [0, .72, s * 2.38], [8, .12, .23])
    b.bar(cream, [-4, 1.25, s * 2.12], [4, 1.25, s * 2.12], .06)
    b.box(ochre, [0, .35, s * 1.83], [8, .014, .06])
    for (const x of [-3.85, -1.99, 0, 1.99, 3.85]) {
      b.box(steel, [x, .81, s * 2.14], [.083, .94, .08])
      b.lit('#fce3a6', [x, .63, s * 2.27], [.30, .10, .07])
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
})
