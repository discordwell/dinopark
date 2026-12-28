/**
 * The journey's own things as the game's assets (R340, R341): the jeep of the road by how it stands (`jeepVariant`), its wheel, the smoke over an
 * area, the bridge that is out. Who cut them is ./index.ts's to say. They come with the page's other assets, small as they are.
 */
import { Group } from 'three'
import type { AssetInstance } from '../../../../contract/assets.ts'
import { define } from '../definition.ts'
import { Cut, instance, PI } from '../ink.ts'
import type { LitDef } from '../lights.ts'
import { journeyHand, type JeepLook } from './index.ts'
import { breath, streak } from './pane.ts'
import { arrow, part } from './part.ts'
import { wiper } from './wiper.ts'

/** How it stands, as an entity carries it. */
export const jeepVariant = (l: JeepLook): number => l.door + 2 * (l.within ? 1 : 0) + 4 * l.lamps + 16 * l.struck + (l.apart === true ? 64 : 0)
const lookOf = (v: number): JeepLook => ({ door: (v & 1) as 0 | 1, within: (v & 2) !== 0, lamps: ((v >> 2) & 3) as 0 | 1 | 2, struck: ((v >> 4) & 3) as 0 | 1 | 2, ...((v & 64) !== 0 ? { apart: true } : {}) })

const cut = (press: ConstructorParameters<typeof Cut>[0], draw: (m: Cut) => void): AssetInstance => {
  const m = new Cut(press)
  draw(m)
  return instance(m.finish())
}

export const journeyAssets: readonly LitDef[] = [
  define('jeep.road', (press, variant) => cut(press, (m) => journeyHand.jeep(m, lookOf(variant)))),
  // Turned by its clip: a half turn of the clock is straight ahead.
  define('jeep.wheel', (press) => {
    const root = new Group(), m = new Cut(press)
    journeyHand.wheel(m)
    const rim = m.finish(false)
    root.add(rim)
    return instance(root, { turn: 2 * PI }, (_, t) => { rim.rotation.z = t - PI })
  }),
  define('jeep.door', (press, variant) => cut(press, (m) => journeyHand.doorLeaf(m, Math.min(2, variant) as 0 | 1 | 2))),
  define('smoke.far', (press, variant) => cut(press, (m) => journeyHand.smoke(m, Math.max(1, Math.min(3, variant)) as 1 | 2 | 3))),
  define('jeep.part', (press, variant) => cut(press, (m) => (variant >= 8 ? streak(m, variant - 8) : variant >= 5 ? breath(m, (variant - 5) as 0 | 1 | 2) : variant === 4 ? wiper(m) : variant >= 2 ? arrow(m, variant === 2 ? -1 : 1) : part(m, variant === 1)))),
  define('bridge.out', (press) => cut(press, (m) => journeyHand.bridge(m))),
]
