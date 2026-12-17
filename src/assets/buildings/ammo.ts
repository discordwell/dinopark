import { cream, easing, foot, iron, ochre, pale, sea, steel, structure } from '../kit/buildings.ts'
import { sign } from '../kit/facilities.ts'

export const ammo = structure('station.ammo', (b) => {
  for (const x of [-.43, .43]) b.box(iron, [x, .055, 0], [.25, .11, .71])
  b.course(steel, [0, .13, 0], [1.20, .10, .80], .072)
  // Open-topped locker tub. The tray and the reserve packs are exposed as the lid rises.
  for (const s of [-1, 1]) {
    b.box('#537c80', [s * .552, .46, 0], [.085, .65, .72])
    b.box(sea, [0, .46, s * .35], [1.085, .65, .083])
    b.box(cream, [s * .51, .45, .389], [.077, .58, .019])
    b.box(iron, [s * .59, .48, 0], [.020, .18, .32])
    b.box(foot, [s * .595, .50, 0], [.010, .04, .24])
  }
  b.box(iron, [0, .58, 0], [1.05, .09, .65])
  for (const x of [-.32, 0, .32]) {
    b.course('#809491', [x, .69, -.01], [.268, .15, .55], .045)
    for (const z of [-.16, .12]) b.box(ochre, [x, .773, z], [.21, .018, .046])
  }
  const lid = b.group('lid', [0, .798, -.345])
  lid.course(iron, [0, .008, .345], [1.20, .12, .80], .072)
  lid.course('#6b9292', [0, .102, .345], [1.14, .16, .73], .073)
  lid.box(cream, [0, .189, .345], [.66, .018, .35])
  for (const x of [-.40, .40]) {
    lid.box(ochre, [x, .105, .345], [.075, .174, .73])
    lid.box(iron, [x, -.036, .728], [.117, .15, .032])
    lid.box(foot, [x, -.044, .739], [.072, .078, .012])
    b.box(iron, [x, .695, .38], [.12, .10, .037])
    b.bar(foot, [x - .08, .802, -.35], [x + .08, .802, -.35], .049)
  }
  // A three-bar inventory mark is legible in plan and from the refill side.
  for (let i = -1; i <= 1; i++) lid.box(steel, [i * .131, .199, .345], [.060, .006, .226]).rotation.y = -.22
  sign(b.g, .68, .252, [0, .48, .395], 'SUPPLY', 'SECURITY   /   REFILL')
}, (root) => {
  const lid = root.getObjectByName('lid')!
  return (clip, t) => {
    lid.rotation.x = clip === 'open' ? -1.71 * easing(t, .72) : 0
  }
}, { closed: 1, open: 2 })
