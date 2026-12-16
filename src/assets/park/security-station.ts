import * as T from 'three'
import { block, fixture, joint, part, rod } from '../kit/forms.ts'
import { beacon, lamp, sign } from '../kit/facilities.ts'
import { cream, foot, iron, mint, steel } from '../kit/palette.ts'

export const station = fixture('station.security', [6.85, 5.01, 5.12], (g, m) => {
  block(g, m, foot, [0, .24, 0], [6.85, .48, 5.12], .11)
  block(g, m, cream, [0, 1.72, 0], [6.28, 3.18, 4.54], .22)
  block(g, m, steel, [0, 3.32, 0], [6.79, .40, 4.94], .12)
  block(g, m, mint, [0, 3.55, 0], [6.57, .12, 4.76], .045)
  for (const x of [-2.85, 2.85]) block(g, m, '#a9a68b', [x, 1.51, 2.2], [.51, 2.97, .44], .06)
  block(g, m, iron, [1.61, 1.45, 2.28], [1.28, 2.65, .13], .045)
  block(g, m, mint, [1.61, 1.89, 2.37], [.81, .69, .08], .035)
  block(g, m, steel, [-.96, 1.95, 2.29], [2.55, .87, .16], .05)
  for (const x of [-1.8, -1.02, -.24]) block(g, m, '#59968d', [x, 1.98, 2.39], [.68, .54, .065])
  sign(g, 3.17, .72, [-.81, 2.83, 2.35], 'RANGER', 'SECURITY STATION  /  07')
  sign(g, 3.6, .85, [.0, 2.14, -2.285], 'RANGER', 'SECURITY STATION  /  07', true)
  for (const x of [-2.55, 2.55]) lamp(g, m, [x, 2.91, 2.47], .38)
  // A pale, tilted microwave dish and its feed arm form the station's plan symbol.
  rod(g, m, steel, [1.66, 3.60, -.72], [1.66, 4.15, -.72], .17, .13)
  const dish = joint(g, 1.66, 4.04, -.72)
  dish.rotation.z = -.38
  const shell = new T.LatheGeometry([
    new T.Vector2(.018, 0),
    new T.Vector2(.53, .066),
    new T.Vector2(1.04, .30),
    new T.Vector2(1.06, .37),
    new T.Vector2(.53, .135),
    new T.Vector2(.018, .095),
  ], 18)
  part(dish, m, shell, cream)
  rod(dish, m, steel, [-.92, .30, 0], [-.11, .75, 0], .041, .033)
  block(dish, m, mint, [-.11, .75, 0], [.21, .14, .22], .035)
  const roofTag = joint(g, 1.88, 3.624, 1.20)
  roofTag.rotation.x = -Math.PI / 2
  sign(roofTag, 1.59, .95, [0, 0, 0], '07', 'RANGER')
  beacon(g, m, [-2.60, 3.65, 1.59])
  for (const x of [-1.81, .04]) {
    block(g, m, steel, [x, 3.73, -.4], [1.54, .34, 1.43], .085)
    for (let i = 0; i < 6; i++) block(g, m, foot, [x - .55 + i * .21, 3.918, -.4], [.09, .058, 1.11])
  }
})
