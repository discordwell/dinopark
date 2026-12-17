import { cream, easing, foot, iron, mint, ochre, pale, sea, steel, structure } from '../kit/buildings.ts'
import { sign } from '../kit/facilities.ts'

export const relay = structure('relay.box', (b) => {
  b.course(foot, [0, .085, 0], [.95, .17, .82], .12)
  b.box(steel, [0, .57, -.08], [.28, .91, .28])
  b.box(ochre, [0, .44, -.08], [.29, .18, .29])
  for (const x of [-.28, .28]) b.bar(iron, [x, .16, -.17], [x, .94, -.17], .042)
  b.course(steel, [0, 1.26, -.04], [1.23, .98, .56], .095)
  b.course(cream, [0, 1.31, .09], [1.15, .87, .36], .06)
  b.box(sea, [-.23, 1.32, .291], [.59, .71, .06])
  b.box(iron, [-.23, 1.32, .337], [.25, .58, .08])
  const lever = b.group('breaker', [-.23, 1.30, .3365])
  for (const x of [-.13, .13]) lever.bar(steel, [x, 0, 0], [x, .34, .051], .044)
  lever.bar(ochre, [-.23, .34, .052], [.23, .34, .052], .075, .075, 8)
  b.bar(foot, [-.42, 1.30, .35], [-.04, 1.30, .35], .063)
  b.course(iron, [0, 1.78, 0], [1.4, .12, .90], .12)
  // The raised, opal lozenge is both a roof mark and a large indicator visible around the cabinet.
  b.bar(steel, [0, 1.83, -.04], [0, 1.92, -.04], .29, .27, 8)
  b.bar('#8b9f96', [0, 1.92, -.04], [0, 2.15, -.04], .245, .21, 8)
  const power = b.group('power')
  power.lit('#8bffbd', [0, 2.035, -.04], [.50, .231, .50]).rotation.y = Math.PI / 4
  power.lit('#94ffcb', [.345, 1.14, .29], [.225, .087, .08])
  b.bar(cream, [0, 2.15, -.04], [0, 2.20, -.04], .25, .20, 8)
  for (const s of [-1, 1]) {
    b.box(ochre, [s * .51, 1.32, .29], [.066, .73, .074])
    b.lit('#a9d6bd', [s * .61, 1.72, -.05], [.13, .082, .61])
    b.lit('#b9d4ba', [s * .513, 1.53, .326], [.060, .36, .038])
    b.box(pale, [s * .50, 1.85, -.05], [.10, .026, .55])
  }
  sign(b.g, .41, .25, [.267, 1.50, .29], 'RELAY', 'PEN  /  GRID')
}, (root) => {
  const power = root.getObjectByName('power')!, lever = root.getObjectByName('breaker')!
  return (clip, t) => {
    const on = clip === 'on'
    lever.rotation.x = on ? .19 + (1 - easing(t, .42)) * 2.68 : 2.87
    power.visible = on && t >= .16
  }
}, { dead: 1, on: 1.8 })
