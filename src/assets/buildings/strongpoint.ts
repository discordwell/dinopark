import { RingGeometry } from 'three'
import { part } from '../kit/forms.ts'
import { fadeInDaylight, halo, navigationHalo, signalLens, spill } from '../kit/practicals.ts'
import { litSign } from '../kit/facilities.ts'
import { cream, foot, iron, mint, ochre, pale, sea, steel, structure } from '../kit/buildings.ts'

/** Landing surface above the strongpoint root, in metres. */
export const STRONGPOINT_DECK_HEIGHT = 8.01

export const strongpoint = structure('building.strongpoint', (b) => {
  b.course(foot, [0, .21, 0], [20, .42, 20], 2.8)
  b.course(steel, [0, .56, -2], [19.3, .42, 15.4], 2.4)
  b.course('#bcc0ae', [0, 2.70, -4.25], [18.9, 4.7, 10.7], 2.4)
  for (const s of [-1, 1]) b.course('#bcc0ae', [s * 5.98, 2.70, 2.45], [6.94, 4.7, 6.40], .55)
  for (let i = 0; i < 12; i++) {
    const h = .20 * (i + 1)
    b.box(foot, [0, .42 + h / 2, 5.55 - i * .38], [3.40, h, .39])
    b.box(ochre, [0, .43 + h, 5.73 - i * .38], [3.4, .034, .06])
  }
  // A deep vestibule in front of the vault. Both leaves travel into solid side pockets.

  for (const s of [-1, 1]) {
    b.course(cream, [s * 5.85, 2.74, 6.40], [5.3, 4.84, 4.40], .71)
    b.box(steel, [s * 3.26, 2.42, 7.14], [.50, 4.04, 2.68])
    b.lit('#a1ffe0', [s * 3.10, 2.42, 8.54], [.19, 3.68, .13])
    const leaf = b.group(s < 0 ? 'left' : 'right', [s * 1.53, .42, 7.96])
    leaf.box(steel, [0, 1.90, 0], [3.06, 3.8, .41])
    leaf.box(sea, [0, 1.95, .23], [2.76, 3.18, .12])
    leaf.box(ochre, [0, 2.65, .32], [2.77, .32, .08])
    for (const y of [.67, 1.37, 3.33]) leaf.box(iron, [0, y, .31], [2.76, .11, .14])
    for (const z of [-5.2, -1.2, 2.8]) {
      b.relief(foot, [[s * 8.6, .42], [s * 9.75, .42], [s * 9.45, 4.30], [s * 8.6, 5.24]], z + .33, .66)
      b.lit('#98ffe6', [s * 9.47, 3.72, z], [.13, .77, .36])
    }
    b.box(steel, [s * 5.72, 2.64, 8.64], [2.85, 1.06, .20])
    for (let j = 0; j < 4; j++) b.box(foot, [s * 5.72, 2.3 + j * .21, 8.79], [2.65, .08, .12])
  }
  // A raised flight deck carried on open V-bents, above the concrete vault.
  for (const s of [-1, 1]) {
    for (const along of [-5, 0, 5]) {
      for (const spread of [-1.8, 1.8]) {
        b.bar(sea, [s * 8.4, 4.98, along], [s * 9.1, 7.18, along + spread], .29, .22, 4)
        b.bar(sea, [along, 4.98, s * 7.9], [along + spread, 7.18, s * 8.4], .29, .22, 4)
      }
    }
  }
  b.course('#778e88', [0, 5.07, -.30], [18.5, .32, 17.7], 2.2)
  const rise = 2.35, surface = STRONGPOINT_DECK_HEIGHT - rise
  const deck = b.group('flight deck', [0, rise, 0])
  deck.course(steel, [0, 5.0, -.28], [19.68, .61, 18.93], 2.8)
  deck.course(mint, [0, 5.36, -.28], [19.59, .14, 18.85], 2.78)
  deck.course('#546e71', [0, surface - .13, -.28], [19.32, .26, 18.58], 2.73)
  part(deck.g, deck.m, new RingGeometry(5.8, 6.24, 56).rotateX(-Math.PI / 2), ochre, [0, surface + .005, -.28])
  for (const x of [-1.39, 1.39]) deck.box(pale, [x, surface, -.28], [.85, .008, 5.33])
  deck.box(pale, [0, surface, -.28], [2.12, .008, 1.03])
  for (const x of [-7.42, 7.42]) {
    for (const z of [-7.61, 7.0]) {
      if (x > 0 && z > 0) continue // Control tower occupies this corner.
      deck.course(iron, [x, 5.85, z], [1.28, .46, 1.29], .20)
      deck.bar(steel, [x, 6.06, z], [x, 7.29, z], .35, .22)
      deck.lit('#a6ffea', [x, 7.34, z], [.79, .67, .79])
      halo(deck, [x, 7.52, z], '#a6ffe0', 4.2)
      spill(deck, [x * .89, 5.69, z * .88], '#a6ffe0', 5.4, 5.8)
      deck.box(cream, [x, 7.72, z], [1.04, .18, 1.04])
      deck.lit('#fff4bb', [x, 7.88, z], [.60, .24, .60])
    }
  }
  for (const s of [-1, 1]) {
    deck.lit('#a4ffdf', [s * 9.85, 5.05, -.28], [.08, .21, 12.8])
    deck.lit('#a4ffdf', [0, 5.05, -.28 + s * 9.48], [13.62, .21, .08])
    b.box(steel, [s * 4.8, 2.41, -9.58], [.47, 3.71, .26])
  }
  deck.bake()
  // The roof chamfer stays over 6 m from the rotor hub (0, .65) in plan.
  // The narrower shaft fits inside the clipped corner of the landing surface.
  const x = 6.8, z = 6.7
  b.course('#6a9d9f', [x, 8.98, z], [3.1, 2.15, 3.14], .85)
  b.box(steel, [x - 1.56, 8.96, z], [.08, 1.92, 1.32])
  b.box(sea, [x - 1.62, 8.93, z], [.08, 1.84, 1.15])
  b.lit('#b6f9df', [x - 1.67, 9.52, z], [.04, .13, .82])
  for (const y of [9.14, 9.36, 9.58]) b.box(steel, [x, y, z + 1.58], [1.11, .08, .08])
  for (const dz of [-.39, .39]) {
    b.box(ochre, [x + 1.64, 9.0, z + dz], [.13, 2.06, .10])
  }
  for (let i = 0; i < 6; i++) b.box(cream, [x + 1.66, 8.28 + i * .29, z], [.08, .074, .78])
  b.course(cream, [x, 10.27, z], [4.7, .61, 4.9], .76)
  b.course('#36777c', [x, 11.3, z], [4.42, 1.52, 4.62], .73)
  for (const offset of [-1.05, 0, 1.05]) {
    b.lit('#a1eadc', [x + offset, 11.3, z + 2.32], [.9, .98, .06])
    b.lit('#7fc2c1', [x + 2.22, 11.3, z + offset], [.06, .98, .92])
    b.lit('#7fc2c1', [x + offset, 11.3, z - 2.32], [.9, .98, .06])
    b.lit('#7fc2c1', [x - 2.22, 11.3, z + offset], [.06, .98, .92])
  }
  b.course(mint, [x, 12.15, z], [4.96, .35, 5.15], .76)
  for (const dx of [-.95, .95]) {
    for (const dz of [-.95, .95]) {
      b.bar(ochre, [x + dx, 12.28, z + dz], [x + dx * .26, 14.95, z + dz * .26], .12, .09)
    }
  }
  b.bar(steel, [x, 14.73, z], [x, 15.15, z], .71, .76, 12)
  signalLens(b, [x, 15.54, z], '#fff0ae', .73, .92)
  navigationHalo(b, [x, 15.58, z], '#ffe0a4', 8.8)
  spill(b, [x, 12.34, z], '#ffc77a', 5, 5)
  for (const side of [-1, 1]) {
    b.box(sea, [side * 4.35, 4.05, 8.77], [.93, .37, .34])
    b.lit('#ffe7ab', [side * 4.35, 3.91, 8.94], [.76, .18, .21])
    halo(b, [side * 4.35, 3.92, 9.05], '#ffdc96', 2.6)
    spill(b, [side * 4.35, 2.7, 8.62], '#ffcc84', 3.2, 5.0, .56, 'wall')
    spill(b, [side * 4.35, .44, 8.92], '#ffcc84', 3.9, 3.4, .69)
  }
  const safe = b.group('vault lights'), locked = b.group('locked lights')
  for (const [bay, tint] of [[locked, '#ff4531'], [safe, '#62ffa4']] as const) {
    for (const side of [-1, 1]) {
      bay.lit(tint, [side * 3.26, 3.6, 8.60], [.41, .63, .17])
      halo(bay, [side * 3.26, 3.6, 8.73], tint, 2.5)
      spill(bay, [side * 3.7, 2.85, 8.63], tint, 2.6, 3.1, .45, 'wall')
    }
  }
  // The access gallery and its lights are revealed as the blast doors retract.
  b.box('#a97c58', [0, 2.55, 1.34], [5.1, 3.68, .20])
  for (const side of [-1, 1]) {
    safe.lit('#ffe2a0', [side * 1.69, 3.4, 1.48], [1.15, 1.12, .10])
    for (const depth of [2.3, 4.2, 6.05]) {
      b.box('#8f9c8d', [side * 2.37, 2.3, depth], [.31, 3.72, .25])
      safe.lit('#ffd58a', [side * 2.24, 2.4, depth], [.14, 2.9, .25])
    }
  }
  safe.lit('#ffe09c', [0, 4.14, 6.7], [4.6, .18, .51])
  for (let i = 0; i < 12; i += 2) {
    safe.lit('#ffce75', [0, .54 + i * .20, 5.76 - i * .38], [3.25, .067, .041])
  }
  // Carry the warm opening down the plinth riser onto the lower approach.
  spill(safe, [0, .445, 8.12], '#ffae47', 8.2, 5.18, 1.36, 'floor', true)
  spill(safe, [0, .22, 10.016], '#ffae52', 7.9, .62, 1.12, 'wall', true)
  spill(safe, [0, .049, 11.86], '#ff9842', 8.88, 6.35, 1.24, 'floor', true)
  halo(safe, [0, 3.34, 4.85], '#ffc676', 5.6, .45)
  b.box(iron, [0, 4.55, 8.72], [6.33, .92, .41])
  litSign(b.g, 4.93, .76, [0, 4.57, 8.94], 'STRONGPOINT', 'E V A C U A T I O N     /     ROOF ACCESS')
  for (const s of [-1, 1]) {
    for (let i = 0; i < 4; i++) b.lit('#ffe4a2', [s * (4.8 + i * .91), 5.01, 9.13], [.60, .15, .10])
    b.box(ochre, [s * 2.95, .43, 8.9], [.24, .06, 1.58])
  }
  fadeInDaylight(b)
}, (root) => {
  const left = root.getObjectByName('left')!, right = root.getObjectByName('right')!
  const safe = root.getObjectByName('vault lights')!, locked = root.getObjectByName('locked lights')!
  return (clip) => {
    safe.visible = clip === 'open'
    locked.visible = !safe.visible
    const travel = clip === 'open' ? 3.03 : 0
    left.position.x = -1.53 - travel
    right.position.x = 1.53 + travel
  }
}, { closed: 1, open: 3.2 })
