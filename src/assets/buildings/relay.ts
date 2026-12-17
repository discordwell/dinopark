import { cream, foot, iron, ochre, pale, sea, steel, structure } from '../kit/buildings.ts'
import { fadeInDaylight, halo, signalLens, spill } from '../kit/practicals.ts'
import { sign } from '../kit/facilities.ts'

export const relay = structure('relay.box', (b) => {
  b.course(foot, [0, .085, 0], [.95, .17, .82], .12)
  b.box(steel, [0, .57, -.08], [.28, .91, .28])
  b.box(ochre, [0, .44, -.08], [.29, .18, .29])
  for (const x of [-.28, .28]) b.bar(iron, [x, .16, -.17], [x, .94, -.17], .042)
  // Flush insert between two projecting rails. Only the breaker projects past the reveal.
  b.course('#59878a', [0, 1.26, -.023], [1.23, .98, .594], .05)
  for (const s of [-1, 1]) b.box('#59878a', [s * .58, 1.255, .27], [.07, .97, .116])
  b.box(cream, [0, 1.31, .272], [1.09, .83, .032])
  b.box(sea, [-.23, 1.32, .29], [.59, .71, .013])
  b.box(iron, [-.23, 1.32, .337], [.25, .58, .08])
  const lever = b.group('breaker', [-.23, 1.30, .3365])
  for (const x of [-.13, .13]) lever.bar(steel, [x, 0, 0], [x, .34, .051], .044)
  lever.bar(ochre, [-.23, .34, .052], [.23, .34, .052], .075, .075, 8)
  b.bar(foot, [-.42, 1.30, .35], [-.04, 1.30, .35], .063)
  b.course(ochre, [0, 1.764, 0], [1.4, .078, .90], .12)
  b.course('#558f90', [0, 1.818, 0], [1.28, .044, .78], .088)
  // The raised, opal lozenge is both a roof mark and a large indicator visible around the cabinet.
  // The offset signal mast is bolted through the canopy and picked up under the cabinet.
  const x = .39, z = -.18
  b.bar('#739699', [x, 1.83, z], [x, 2.01, z], .09, .087)
  b.bar(ochre, [x, 1.97, z], [x, 2.01, z], .22, .23)
  const power = b.group('power'), fault = b.group('fault')
  const pulse = fault.group('fault pulse', [x, 2.09, z])
  signalLens(fault, [x, 2.10, z], '#ff3725', .25, .20)
  // A hot core compensates for red's lower luminance. Even at the pulse trough
  // the surrounding red scatter spans more than the powered mast.
  halo(pulse, [0, 0, 0], '#ff2419', 5.25, 1.27)
  halo(pulse, [0, 0, 0], '#ffa280', 3.5, .96)
  spill(fault, [0, .04, .34], '#ff4829', 5.2, 4.8, 1.05)
  signalLens(power, [x, 2.10, z], '#65ffae', .25, .20)
  halo(power, [x, 2.10, z], '#5fffa3', 3.8, .95)
  spill(power, [0, .045, .38], '#76ffb0', 4.7, 4.4, .84)
  for (const side of [-1, 1]) {
    power.lit('#90ffd0', [side * .51, 1.30, .312], [.066, .73, .014])
    b.box(ochre, [side * .617, 1.50, -.04], [.022, .086, .40])
  }
  power.lit('#baffdb', [.345, 1.14, .29], [.225, .087, .025])
  b.box('#84a3a0', [0, 1.24, -.329], [.94, .72, .04])
  b.box(ochre, [0, 1.50, -.356], [1.05, .086, .024])
  for (const y of [.99, 1.07, 1.15]) b.box('#41666b', [0, y, -.364], [.72, .031, .034])
  sign(b.g, .60, .19, [0, 1.34, -.357], 'RELAY', 'PEN  /  GRID', true)
  for (const s of [-1, 1]) {
    b.box(ochre, [s * .51, 1.32, .294], [.066, .73, .018])
    b.lit('#a9d6bd', [s * .61, 1.72, -.05], [.13, .082, .61])
    b.lit('#b9d4ba', [s * .51, 1.53, .304], [.060, .36, .01])
    b.box(pale, [s * .50, 1.85, -.05], [.10, .026, .55])
  }
  sign(b.g, .41, .25, [.267, 1.50, .295], 'RELAY', 'PEN  /  GRID')
  fadeInDaylight(b)
}, (root) => {
  const power = root.getObjectByName('power')!, lever = root.getObjectByName('breaker')!
  const fault = root.getObjectByName('fault')!, pulse = root.getObjectByName('fault pulse')!
  return (clip, t) => {
    pulse.scale.setScalar(1.075 + .145 * Math.cos(Math.PI * 2 * t / 2.4))
    const on = clip === 'on'
    lever.rotation.x = on ? .19 : 2.87
    power.visible = on
    fault.visible = !on
  }
}, { dead: 2.4, on: 1.8 })
