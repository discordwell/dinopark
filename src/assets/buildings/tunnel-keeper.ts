import { MeshStandardMaterial } from 'three'
import { clay } from '../kit/forms.ts'
import { fadeInDaylight, fixturePools, halo, spill } from '../kit/practicals.ts'
import { cream, iron, Masonry, mint, ochre, steel, structure, tunnelSection } from '../kit/buildings.ts'

export const keeperTunnel = structure('tunnel.keeper', (b) => {
  const lamps = [-2.72, 1.28]
  // The weather skin receives full sun. Only the lining has a low ambient fill.
  const roof = new Masonry(b.g, clay(), b.luminous)
  const lining = b.m as MeshStandardMaterial
  lining.emissive.set('#42656e') // Cool bounce in the recesses between panels.
  fixturePools(
    lining,
    lamps.map((x) => ({
      pos: [x, 2.74, 0],
      tint: '#ffca81',
      reach: [1.16, 3.95, 2.31],
      gain: 2.28,
    })),
    .17,
  )
  const arch = (inset: number): [number, number][] => [
    [-1.75 + inset, .08],
    [-1.75 + inset, 2.09 - inset * .28],
    [-1.12 + inset * .48, 3 - inset],
    [1.12 - inset * .48, 3 - inset],
    [1.75 - inset, 2.09 - inset * .28],
    [1.75 - inset, .08],
  ]
  const shell = (inset: number, thickness: number) => [...arch(inset), ...arch(inset + thickness).reverse()]
  b.box('#778583', [0, .07, 0], [8, .14, 3.50])
  tunnelSection(roof, shell(.033, .041), -3.91, 3.91, '#538e90')
  for (const s of [-1, 1]) roof.box(ochre, [0, 2.98, s * .72], [8, .034, .18])
  for (let i = 0; i < 4; i++) {
    tunnelSection(b, shell(.07, .095), -4 + i * 2, -2 + i * 2, i % 2 ? '#708c88' : '#78928d')
  }
  for (const x of [-3.92, -2, 0, 2, 3.92]) {
    tunnelSection(b, shell(0, .245), x - .08, x + .08, '#416d71')
  }
  for (const s of [-1, 1]) {
    b.box(ochre, [0, .15, s * 1.03], [8, .02, .063])
    b.bar(mint, [-4, .85, s * 1.45], [4, .85, s * 1.45], .052)
    for (const x of [-3, -1, 1, 3]) b.box(steel, [x, .80, s * 1.50], [.09, .23, .18])
  }
  for (const y of [1.65, 1.87]) b.bar(iron, [-4, y, -1.45], [4, y, -1.45], .067)
  for (const x of lamps) {
    b.box('#618582', [x, 2.81, 0], [.91, .10, .48])
    b.lit('#ffe4ab', [x, 2.747, 0], [.76, .04, .35])
    for (const offset of [-.29, .29]) b.box(steel, [x + offset, 2.738, 0], [.035, .048, .37])
    halo(b, [x, 2.71, 0], '#ffd79c', .77, .32)
    spill(b, [x, .146, 0], '#ffb459', 2.42, 2.53, .62)
    for (const s of [-1, 1]) spill(b, [x, .72, s * 1.575], '#ffb967', 2.27, 1.45, .28, 'wall')
    roof.box('#35666d', [x, 2.956, 0], [1.63, .06, 1.05])
    for (let i = 0; i < 4; i++) roof.box(cream, [x + (i - 1.5) * .31, 2.986, 0], [.12, .028, .85])
  }
  for (const x of [-3.15, .84]) {
    b.box(steel, [x, 1.47, 1.55], [1.09, .47, .08])
    b.box(ochre, [x, 1.47, 1.49], [.68, .08, .04])
    for (const s of [-1, 1]) b.box(ochre, [x + .25, 1.47 + s * .065, 1.49], [.24, .08, .04]).rotation.z = -s * .60
  }
  fadeInDaylight(b)
}, undefined, {}, 224)
