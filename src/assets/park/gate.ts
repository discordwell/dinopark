import * as T from 'three'
import type { AssetDef } from '../../contract/assets.ts'
import { batch, block, clay, joint } from '../kit/forms.ts'
import { beacon, finish, lamp, sign } from '../kit/facilities.ts'
import { disposeTree } from '../kit/materials.ts'
import { cream, iron, mint, ochre, steel } from '../kit/palette.ts'

export const gate: AssetDef = {
  name: 'gate.pen',
  size: [8.12, 5.93, 1.65],
  make() {
    const g = new T.Group(), m = clay(), slider = joint(g)
    for (const x of [-3.58, 3.58]) {
      beacon(g, m, [x, 5.58, 0])
      block(g, m, cream, [x, 2.48, 0], [1.03, 4.96, 1.34], .12)
      block(g, m, steel, [x, 1.14, 0], [1.11, 2.13, 1.48], .08)
      // Sill markings remain visible from inside the throat of the open sluice.
      const inner = x - Math.sign(x) * .567
      for (let j = 0; j < 3; j++) {
        const stripe = block(g, m, j === 0 ? mint : ochre, [inner, 1.02 + j * .31, .03], [.035, .098, 1.27])
        stripe.rotation.x = -.20
      }
      block(g, m, iron, [inner, 2.53, .03], [.11, .50, .63], .035)
      const indicator = finish(
        m,
        'indicator',
        () => new T.MeshStandardMaterial({ color: '#ff7043', emissive: '#ff4620', emissiveIntensity: 1.25 }),
      )
      block(g, indicator, '#ffffff', [inner - Math.sign(x) * .060, 2.54, .03], [.015, .11, .43])
      for (const z of [-.69, .69]) {
        block(g, m, iron, [x, 3.72, z], [.61, 1.48, .10], .035)
        for (let j = 0; j < 4; j++) {
          const dash = block(g, m, ochre, [x, 3.23 + j * .31, z * 1.09], [.42, .12, .065])
          dash.rotation.z = -.38
        }
        lamp(g, m, [x, 4.67, z], .63)
      }
    }
    block(g, m, steel, [0, 5.03, 0], [8, .77, 1.31], .08)
    block(g, m, ochre, [0, 5.48, 0], [8.12, .14, 1.44], .035)
    // Twin chevrons on the lintel show the moving clearance in plan.
    for (const x of [-1.0, 1.0]) {
      for (const side of [-1, 1]) {
        const chevron = block(g, m, steel, [x + side * .21, 5.56, 0], [.24, .06, 1.09])
        chevron.rotation.y = side * .42
      }
    }
    sign(g, 4.2, .95, [0, 5.01, .667], 'C A L D E R A', 'RESTRICTED ACCESS  /  07')
    sign(g, 4.2, .95, [0, 5.01, -.667], 'C A L D E R A', 'RESTRICTED ACCESS  /  07', true)
    block(slider, m, steel, [0, 1.60, 0], [6.3, 3.2, .32], .07)
    for (let i = -3; i <= 3; i++) block(slider, m, mint, [i * .87, 1.6, .002], [.12, 3.1, .37])
    block(slider, m, ochre, [0, 2.32, 0], [6.26, .15, .38])
    batch(g)
    return {
      root: g,
      clips: ['open', 'closed'],
      clipLength: (clip) => clip === 'open' || clip === 'closed' ? 1 : 0,
      setPose(clip, t) {
        slider.position.x = clip === 'open' ? 6.3 * Math.min(1, Math.max(0, t)) : 0
      },
      dispose: () => disposeTree(g),
    }
  },
}
