import { Group } from 'three'
import { FOLK_THINGS, type FolkThing } from '../../../../core/data/folk.ts'
import { define } from '../definition.ts'
import { GARDEN_INKS } from '../garden/seam.ts'
import { Cut, instance, tile } from '../ink.ts'
import { folkHand } from './index.ts'
import { movedBy } from './moving.ts'
import type { FolkMotion } from './seam.ts'

const EACH = FOLK_THINGS.length * 6
/** The parts of a thing in one of the garden's colours, by its place there: each part's variant and what it hangs by. */
export function folkParts(thing: FolkThing, ink: number): readonly { readonly variant: number; readonly pivot: FolkMotion['pivot'] }[] {
  const v = FOLK_THINGS.indexOf(thing) * 6 + ink, also = folkHand.also?.[thing]
  return [{ variant: v, pivot: folkHand.motion[thing].pivot }, ...(also ? [{ variant: EACH + v, pivot: also.motion.pivot }] : [])]
}

/** What moves of a thing that was built for one of the ten, about its pivot at [0, 0, 0]; a piece of the garden as a swing's seat is (game/builder/playParts.ts hangs it there). */
export default define('folk.part', (press, variant) => {
  const v = Math.max(0, variant), thing = FOLK_THINGS[Math.floor(v / 6) % FOLK_THINGS.length]!, part = new Cut(press), root = new Group(), col = GARDEN_INKS[v % 6]!
  const also = v >= EACH ? folkHand.also?.[thing] : undefined, motion = also?.motion ?? folkHand.motion[thing]
  part.surface = tile.enamel
  if (also) also.draw(part, col)
  else folkHand.moves(part, thing, col)
  const moves = part.finish(), over = also ? undefined : folkHand.over?.[thing]
  root.add(moves)
  const rests = new Group()
  root.add(rests)
  if (over) { const rest = new Cut(press); rest.surface = tile.enamel; over(rest); rests.add(rest.finish()) }
  // `dead`: it is over.
  return instance(root, { on: 60, dead: 1 }, (clip, seconds) => {
    moves.visible = clip !== 'dead' || over === undefined
    rests.visible = clip === 'dead'
    movedBy(moves, motion, clip === 'dead' ? 0 : seconds)
  })
})
