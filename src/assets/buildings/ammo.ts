import { Vector3 } from 'three'
import { fadeInDaylight, halo, spill } from '../kit/practicals.ts'
import { cream, foot, iron, ochre, sea, steel, structure } from '../kit/buildings.ts'
import { sign } from '../kit/facilities.ts'

export const ammo = structure(
  'station.ammo',
  (b) => {
    // Concrete mounting shoes and anchor heads stay within the 1.2 m station footprint.
    b.course(foot, [0, .063, 0], [1.2, .126, .8], .05)
    b.course('#426469', [0, .15, 0], [1.09, .12, .71], .064)
    for (const x of [-.49, .49]) {
      for (const s of [-1, 1]) {
        b.box('#6a8587', [x, .117, s * .372], [.146, .205, .046])
        b.bar(cream, [x, .098, s * .388], [x, .098, s * .40], .044, .044, 6)
        b.bar(iron, [x, .098, s * .396], [x, .098, s * .405], .028, .028, 6)
      }
    }
    // Open-topped locker tub. The tray and the reserve packs are exposed as the lid rises.
    for (const s of [-1, 1]) {
      b.box('#537c80', [s * .552, .49, 0], [.085, .59, .72])
      b.box(sea, [0, .49, s * .35], [1.085, .59, .083])
      b.box(cream, [s * .51, .47, .389], [.077, .51, .019])
      b.box(steel, [s * .594, .485, 0], [.008, .36, .5])
      for (const y of [.37, .445, .52, .595]) b.box('#84aaa6', [s * .598, y, 0], [.004, .026, .41])
    }
    b.box(iron, [0, .58, 0], [1.05, .09, .65])
    for (const x of [-.32, 0, .32]) {
      b.course('#456568', [x, .673, -.01], [.268, .126, .55], .028)
      b.box('#749693', [x, .747, -.136], [.25, .062, .26])
      b.box(ochre, [x, .78, -.15], [.23, .012, .047])
      b.box(iron, [x, .737, .114], [.245, .008, .22])
      // Cut back each cassette cover to expose a row of brass with copper points.
      for (const dx of [-.087, -.029, .029, .087]) {
        b.bar('#ffcb61', [x + dx, .762, -.013], [x + dx, .762, .124], .024, .024, 7)
        b.bar('#e69644', [x + dx, .762, .124], [x + dx, .762, .21], .021, .003, 7)
      }
    }
    const lid = b.group('lid', [0, .798, -.345])
    lid.course('#678a8a', [0, .008, .345], [1.20, .12, .80], .072)
    lid.course('#6b9292', [0, .102, .345], [1.14, .16, .73], .073)
    lid.box(cream, [0, .189, .345], [.66, .018, .35])
    for (const x of [-.40, .40]) {
      lid.box(ochre, [x, .186, .345], [.073, .012, .69])
      lid.box(iron, [x, -.036, .728], [.117, .15, .032])
      lid.box(foot, [x, -.044, .739], [.072, .078, .012])
      b.box(iron, [x, .695, .38], [.12, .10, .037])
      b.bar(foot, [x - .08, .802, -.35], [x + .08, .802, -.35], .049)
    }
    lid.course('#87a7a0', [0, -.058, .345], [1.04, .032, .64], .05)
    for (const x of [-.49, .49]) lid.box('#537779', [x, -.087, .345], [.041, .057, .58])
    for (const z of [.058, .631]) lid.box('#537779', [0, -.087, z], [1, .052, .042])
    for (const x of [-.28, 0, .28]) lid.box('#648c88', [x, -.082, .34], [.13, .02, .35])
    b.box('#55787c', [0, .151, .391], [.82, .105, .018])
    for (let i = -3; i <= 3; i++) b.box(ochre, [i * .105, .151, .405], [.055, .089, .011]).rotation.z = -.37
    const ready = b.group('pickup light'), standby = b.group('locker light')
    // A telescopic stay runs from the tub to a socket on the rotating inner tray.
    const stay = b.group('lid stay', [.49, .734, -.22])
    stay.bar('#91aaa4', [0, 0, 0], [0, 1, 0], .019, .021, 6)
    for (const [bay, tint] of [[standby, '#ffac56'], [ready, '#6fffc1']] as const) {
      bay.lit(tint, [0, .676, .395], [.47, .039, .034])
      halo(bay, [0, .676, .419], tint, .52, .47)
      spill(bay, [0, .029, .49], tint, 1.45, .98, .66)
    }
    ready.lit('#d1ffda', [0, .787, -.25], [.89, .031, .038])
    // A three-bar inventory mark is legible in plan and from the refill side.
    for (let i = -1; i <= 1; i++) lid.box(steel, [i * .131, .199, .345], [.060, .006, .226]).rotation.y = -.22
    sign(b.g, .68, .252, [0, .48, .395], 'SUPPLY', 'SECURITY   /   REFILL')
    fadeInDaylight(b)
  },
  (root) => {
    const lid = root.getObjectByName('lid')!
    const ready = root.getObjectByName('pickup light')!, standby = root.getObjectByName('locker light')!
    const stay = root.getObjectByName('lid stay')!
    const up = new Vector3(0, 1, 0), axis = new Vector3()
    return (clip) => {
      ready.visible = clip === 'open'
      standby.visible = !ready.visible
      lid.rotation.x = clip === 'open' ? -1.71 : 0
      axis.set(0, -.061, .46).applyQuaternion(lid.quaternion).add(lid.position)
      axis.x = .49
      axis.sub(stay.position)
      stay.scale.y = axis.length()
      stay.quaternion.setFromUnitVectors(up, axis.normalize())
    }
  },
  { closed: 1, open: 2 },
  320,
)
