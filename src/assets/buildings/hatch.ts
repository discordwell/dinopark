import { cream, foot, mint, ochre, sea, steel, structure } from '../kit/buildings.ts'
import { fadeInDaylight, halo, spill } from '../kit/practicals.ts'
import { litSign } from '../kit/facilities.ts'

export const hatch = structure('tunnel.keeper.hatch', (b) => {
  // Raised flood curb: the approach climbs three treads, then the caged flight descends into the portal.
  for (const s of [-1, 1]) {
    b.box(foot, [s * 1.3, .36, -.30], [.38, .72, 2.4])
    for (const z of [-1.31, -.49, .36, .91]) {
      b.box(steel, [s * 1.30, 1.505, z], [.11, 1.99, .13])
      b.box(ochre, [s * 1.30, .79, z], [.16, .21, .17])
    }
    b.box(sea, [s * 1.30, 2.36, -.24], [.13, .16, 2.53])
    for (const y of [1.03, 1.70, 2.13]) b.bar(steel, [s * 1.30, y, -1.38], [s * 1.30, y, .92], .034)
    b.bar(mint, [s * 1.3, .83, -1.31], [s * 1.3, 2.25, .91], .037, .037, 5)
  }
  for (let i = 0; i < 3; i++) {
    const y = (3 - i) * .21
    b.box(foot, [0, y / 2, .91 + i * .23], [3, y, .25])
    b.box(ochre, [0, y + .01, 1.013 + i * .23], [2.45, .023, .037])
  }
  for (let i = 0; i < 6; i++) {
    const top = .64 - i * .106, z = .66 - i * .29
    b.box(steel, [0, top / 2, z], [2.36, top, .30])
    b.box(cream, [0, top + .01, z + .13], [2.18, .025, .04])
  }
  b.box('#789996', [0, .49, -1.45], [2.59, .98, .1])
  b.box(sea, [0, 1.28, -1.19], [2.73, .65, .59])
  for (const x of [-1.32, -.88, -.44, 0, .44, .88, 1.32]) b.box(steel, [x, 1.84, -1.35], [.065, 1.14, .08])
  for (const z of [-1.38, .92]) b.box(steel, [0, 2.40, z], [2.78, .12, .15])
  for (const x of [-.8, -.40, 0, .4, .8]) b.box(mint, [x, 2.44, -.22], [.09, .12, 2.31])
  const gate = b.group('gate', [-1.19, .66, .92])
  for (const x of [.06, 2.31]) gate.box(steel, [x, .80, 0], [.105, 1.60, .105])
  for (const y of [.10, .73, 1.52]) gate.box(y === .73 ? ochre : steel, [1.18, y, 0], [2.34, .11, .13])
  for (let i = 1; i < 8; i++) gate.box(mint, [i * .295, .80, 0], [.058, 1.41, .07])
  for (const x of [-.78, .78]) {
    b.box('#65908d', [x, .47, -1.51], [.94, .69, .035])
    for (const y of [.31, .45, .59]) b.box('#41666b', [x, y, -1.54], [.7, .043, .039])
  }
  const access = b.group('access lamps'), sealed = b.group('sealed lamps')
  // A hot opal centre reads against either colour filter, even under the builder sun.
  b.box(steel, [1.04, 2.33, 1.04], [.46, .32, .13])
  for (const [bay, tint, core] of [[access, '#56ff99', '#d5ffdf'], [sealed, '#ff3826', '#ffceac']] as const) {
    bay.lit(tint, [1.04, 2.33, 1.11], [.38, .24, .11])
    bay.lit(core, [1.04, 2.33, 1.17], [.26, .075, .024])
    halo(bay, [1.04, 2.33, 1.20], tint, 1.85, .94)
    halo(bay, [1.04, 2.33, 1.20], core, .83, .57)
    spill(bay, [1.05, .045, 1.65], tint, 2.0, 2.6, .56)
  }
  access.lit('#ffe2a1', [0, 1.02, -.87], [1.64, .13, .14])
  halo(access, [0, 1.02, -.76], '#ffce78', 1.5, .44)
  for (const s of [-1, 1]) {
    access.lit('#ffdd93', [s * 1.10, .50, -.66], [.065, .115, .53])
    halo(access, [s * 1.04, .50, -.66], '#ffa854', .87, .55)
  }
  for (let i = 0; i < 6; i++) {
    const z = .66 - i * .29
    access.lit('#ffcd83', [0, .677 - i * .106, z + .125], [1.86, .029, i % 2 ? .061 : .091])
    spill(access, [0, .67 - i * .106, z], '#ffbf6a', 2.21, .28, .67)
  }
  litSign(b.g, 1.61, .27, [0, 2.33, 1.014], 'KEEPERS', 'ACCESS  /  BELOW')
  fadeInDaylight(b)
}, (root) => {
  const gate = root.getObjectByName('gate')!
  const access = root.getObjectByName('access lamps')!, sealed = root.getObjectByName('sealed lamps')!
  return (clip) => {
    access.visible = clip === 'open'
    sealed.visible = !access.visible
    gate.rotation.y = clip === 'open' ? 1.48 : 0
  }
}, { closed: 1, open: 2 })
