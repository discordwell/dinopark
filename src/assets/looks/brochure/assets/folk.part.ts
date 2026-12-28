import { Group } from 'three'
import { FOLK_THINGS } from '../../../../core/data/folk.ts'
import { folkHand } from '../folk/index.ts'
import { movedBy } from '../folk/moving.ts'
import { GARDEN_INKS } from '../garden/seam.ts'
import { Cut, define, instance, tile } from '../kit.ts'

/** What moves of a thing that was built for one of them, about its pivot at [0, 0, 0]. */
export default define('folk.part', (press, variant) => {
  const v = Math.max(0, variant), thing = FOLK_THINGS[Math.floor(v / 6) % FOLK_THINGS.length]!, part = new Cut(press), root = new Group()
  part.surface = tile.enamel
  folkHand.moves(part, thing, GARDEN_INKS[v % 6]!)
  const moves = part.finish()
  root.add(moves)
  return instance(root, { on: 60 }, (_clip, seconds) => movedBy(moves, folkHand.motion[thing], seconds))
})
