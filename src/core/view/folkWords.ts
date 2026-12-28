/**
 * What the window says beside one with something of his own to do (13 "People", R442, R443): who he is, one line about himself, and what may be built for him. Nobody speaks of the player, the park or the
 * game, nobody asks, and nobody gives thanks; for whom it is built already there is no window. The painter's line is the coordinating session's, and it called the star-gazer's the measure for the rest (2026-12-28).
 */
import { FOLK_WANTS, type Folk } from '../data/folk.ts'
import { SCENERY } from '../data/scenery.ts'
import { small } from './gardenView.ts'

export const FOLK_SAYS: Readonly<Record<Folk, { readonly who: string; readonly line: string; readonly builds: string }>> = {
  painter: { who: 'Painter', line: 'The wind takes my paper.', builds: 'A painter’s deck' },
  gazer: { who: 'Star-gazer', line: 'The moon is up, and I can hardly see it.', builds: 'A telescope' },
  flyer: { who: 'Boy with a kite', line: 'It goes up, and then it comes down on its nose.', builds: 'A kite meadow' },
  small: { who: 'Aunt and girl', line: 'She wants to go round again, and my arms ache.', builds: 'A swing' },
  camper: { who: 'Camper', line: 'The water is in the pan, and nothing will light.', builds: 'A fireplace' },
  bandmaster: { who: 'Bandmaster', line: 'I have the whole march here, and nowhere to play it.', builds: 'A bandstand' },
  reporter: { who: 'Reporter', line: 'I have two hundred words, and no telephone.', builds: 'A phone box' },
  gardener: { who: 'Gardener', line: 'They want water, and it is a long way off.', builds: 'A tap and beds' },
  walker: { who: 'Walker', line: 'I want to sit down, and there is wind on every side.', builds: 'A shelter' },
  postman: { who: 'Postman', line: 'I let go of it, and it falls over.', builds: 'A bicycle rack' },
}
/** The window's words and price. `cashM`: what there is. */
export function folkView(who: Folk, cashM: number): { readonly who: string; readonly line: string; readonly builds: string; readonly price: string; readonly dear: boolean } {
  const { priceM } = SCENERY[FOLK_WANTS[who]]
  return { ...FOLK_SAYS[who], price: small(priceM), dear: priceM > cashM }
}
