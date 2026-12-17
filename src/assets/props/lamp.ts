import { LatheGeometry, Vector2 } from 'three'
import { cream, foot, iron, mint, ochre, sea, steel, structure } from '../kit/buildings.ts'
import { diffuser, headGlow, lightPool, switchPower } from '../kit/props.ts'

// Guest walks get radial sodium light. The directed white twin banks
// on service ground and at the perimeter are separate fixtures.
export const lamp = structure('prop.lamp', b => {
  b.course(foot, [0, .13, 0], [.72, .26, .72], .12)
  b.bar(steel, [0, .26, 0], [0, .98, 0], .264, .199)
  b.bar(ochre, [0, .92, 0], [0, 1.08, 0], .203, .19)
  b.bar(sea, [0, 1.07, 0], [0, 5.69, 0], .19, .112)
  b.box(steel, [0, .59, .205], [.21, .40, .066])
  b.box(mint, [0, .68, .242], [.115, .048, .014])
  b.bar(cream, [0, 5.50, 0], [0, 5.70, 0], .15)
  // Split the load into three inclined cast arms. Daylight shows through below the bowl.
  for (let i = 0; i < 3; i++) {
    const angle = i * Math.PI * 2 / 3
    const x = .52 * Math.sin(angle), z = .52 * Math.cos(angle)
    b.bar(steel, [0, 5.62, 0], [x, 6.18, z], .101, .076)
    b.bar(sea, [x, 6.16, z], [x, 6.43, z], .079)
  }
  b.bar(iron, [0, 6.36, 0], [0, 6.46, 0], .56, .66, 12)
  // A frosted annulus projects beneath the dark service hub, visible from the path.
  const profile = [[.01,6.37],[.44,6.37],[.46,6.32],[.57,6.32],[.68,6.39],
    [.73,6.45],[.76,6.47],[.75,6.50],[.82,6.62],[.83,6.76],[.01,6.76]]
  const head = new LatheGeometry(profile.map(([r,y]) => new Vector2(r,y)), 24)
  const on = diffuser(b, head, '#dcd5bd', '#ffad4a')
  b.bar(iron, [0,6.31,0], [0,6.40,0], .40,.44,12)
  lightPool(on, 11.4, 11.4, '#ffab52')
  headGlow(on, [0,6.56,0], 7.4, 5.8, '#ffaa3e')
  b.bar(ochre, [0, 6.76, 0], [0, 6.81, 0], .84, .89, 12)
  b.bar(steel, [0, 6.81, 0], [0, 6.88, 0], .93, .92, 12)
  b.bar(mint, [0, 6.88, 0], [0, 6.98, 0], .92, .30, 12)
  b.bar(cream, [0, 6.979, 0], [0, 7, 0], .30, .29, 12)
}, switchPower, { dead: 1, on: 1 })
