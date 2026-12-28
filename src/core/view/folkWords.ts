/**
 * What the window says beside one with something of his own to do (13 "People", R442, R443): who he is, one line about himself, and what may be built for him. Nobody speaks of the player, the park or the
 * game, nobody asks, and nobody gives thanks; for whom it is built already there is no window. The lines are the coordinating session's, 2026-12-28.
 */
import { FOLK_WANTS, type Folk } from '../data/folk.ts'
import { SCENERY } from '../data/scenery.ts'
import { small } from './gardenView.ts'

export const FOLK_SAYS: Readonly<Record<Folk, { readonly who: string; readonly line: string; readonly builds: string }>> = {
  painter: { who: 'Painter', line: 'The wind takes my paper.', builds: 'A painter’s deck' },
  gazer: { who: 'Star-gazer', line: 'The moon is up, and I can hardly see it.', builds: 'A telescope' },
  flyer: { who: 'Boy with a kite', line: 'It comes down in the trees every time.', builds: 'A kite meadow' },
  small: { who: 'Small girl', line: 'She wants to go round again, and my arms ache.', builds: 'A swing' },
  camper: { who: 'Camper', line: 'The stove will not light on wet grass.', builds: 'A fireplace' },
  bandmaster: { who: 'Bandmaster', line: 'I know the whole march and have nowhere to play it.', builds: 'A bandstand' },
  reporter: { who: 'Reporter', line: 'I have two hundred words and no telephone.', builds: 'A phone box' },
  gardener: { who: 'Gardener', line: 'It is a long way to the nearest water.', builds: 'A tap and beds' },
  walker: { who: 'Walker', line: 'I only want to sit down out of the wind.', builds: 'A shelter' },
  postman: { who: 'Postman', line: 'It falls over every time I let go of it.', builds: 'A bicycle rack' },
}
/** The window's words and price. `cashM`: what there is. */
export function folkView(who: Folk, cashM: number): { readonly who: string; readonly line: string; readonly builds: string; readonly price: string; readonly dear: boolean } {
  const { priceM } = SCENERY[FOLK_WANTS[who]]
  return { ...FOLK_SAYS[who], price: small(priceM), dear: priceM > cashM }
}
