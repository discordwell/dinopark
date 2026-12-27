import { Group } from 'three'
import type { WayBelow } from '../../../../core/data/waysIn.ts'
import { K } from '../keeper.ts'
import type { WayHand } from './seam.ts'
import { lamp, part, shine, sides, type Passage } from './a-common.ts'
import { badge, lantern, lanternLamp, sign, signLamps } from './a-signs.ts'
import { feed } from './a-feed.ts'
import { nets, beyond } from './a-nets.ts'
import { nest } from './a-nest.ts'
import { heap, left, sleeper } from './a-sleepers.ts'

const passages: Record<WayBelow, Passage> = { feed, nest, nets }

export const handA: WayHand = {
  heap, left, sleeper, beyond,
  bay: (m, way, kind) => passages[way].bay(m, kind),
  corner: (m, way, plus) => passages[way].corner(m, plus),
  foot: (m, way) => passages[way].foot(m),
  lamps: (way, at, kind, seconds, flash) => passages[way].lamps(at, kind, seconds, flash),
  mouth(press, way) {
    const mouth = passages[way].mouth(press)
    part(mouth.root, press, [0, 0, 0], m => lantern(m, way))
    return mouth
  },
  mouthLamps: way => [passages[way].mouthLamp, lanternLamp(way)],
  sign, signLamps,
  door(press, way) {
    const root = new Group(), drape = passages[way].curtain(press)
    const [beam, trim]: [string, string] = way === 'feed' ? ['#704528', '#b67638'] : way === 'nest' ? ['#477d77', K.bone] : [K.iron, K.steel]
    part(root, press, [0, 0, 0], m => {
      m.box(beam, 0, 3.65, -.228, 3.24, 1.7, .45)
      for (const s of sides) {
        m.box(beam, 1.39 * s, 1.4, -.23, .46, 2.8, .46)
        m.box(trim, 1.223 * s, 1.41, .018, .115, 2.812, .08)
        for (const y of [.22, 2.48]) {
          m.box(K.iron, 1.39 * s, y, .024, .452, .18, .102)
          for (const x of [1.23, 1.54]) m.panel(K.bright, x * s, y, .078, .057, .057)
        }
      }
      m.box(K.soot, 0, 2.83, .06, 3.226, .162, .23)
      m.at([0, 3.75, .086], 0, () => badge(m, way), .698)
      m.box(K.iron, 0, 2.906, .267, .93, .089, .327)
      shine(m, () => m.box(way === 'nets' ? '#acf7ff' : K.amber, 0, 2.966, .314, .8, .043, .135))
    })
    root.add(drape.root)
    return { root, pose: drape.pose }
  },
  doorLamps: way => [lamp(0, 3.09, .68, way === 'nets' ? 'cold' : 'ember', 1.5)],
}
