/**
 * What stands beside a hall's terminal, by the KIND of its zone (R448). The owner, 2026-12-27: "At least one zone hub should have there be an incubator right next to the terminal. Each zone hub can be a bit unique, or at
 * least change slightly based on what kind of zone it."
 *
 * A table by kind and not by place: the island will be squares he joins into zones of a kind he chooses, several of a kind (R449), and a night may lead through twenty of these. So each kind has one thing one remembers it
 * by, in three plans (what of it stands there, and how), and three things of which one is wrong tonight: nine halls of a kind before one comes again. Which it is goes by the night's seed and by how many of its kind he
 * has come to before (view/hubView.ts). Nothing here is known to the rules. The drawing: src/assets/looks/brochure/hubs.
 */
import type { HeartId } from './areas.ts'

export type HubKind =
  /** Where the park's animals come ashore and are looked over: the plate of a skull before a light. */
  | 'arrivals'
  /** Where they are bred: an incubator, its eggs at the height of his eyes, one of which moves. */
  | 'breeding'
  /** Where they are ridden: a saddle as wide as he is long. */
  | 'riding'
  /** Where one goes over them by cable: the whole line in small, its cabins alight. */
  | 'lift'
  /** Where they run free and are fed from a truck: a joint in muslin on a butcher's scale. */
  | 'range'
  /** Where they fly: a falconer's perch, for something with a head as long as his arm. */
  | 'flight'
  /** Where there is nothing but trees: a root that has come through the wall and holds the cabinet. */
  | 'forest'
  /** Where the visitors come and go: what they have lost. */
  | 'road'

/** In the order of the art's variants. */
export const HUB_KINDS: readonly HubKind[] = ['breeding', 'arrivals', 'riding', 'lift', 'range', 'flight', 'forest', 'road']

/** What kind of zone each of today's areas is. */
export const KIND_OF: Readonly<Record<HeartId, HubKind>> = { landing: 'arrivals', hatchery: 'breeding', stables: 'riding', high: 'lift', safari: 'range', aviary: 'flight', woods: 'forest', townroad: 'road' }

export interface HubPlan {
  /** What of the kind stands there, three ways. */
  readonly plans: readonly [string, string, string]
  /** What is wrong with it tonight, one of three. */
  readonly wrong: readonly [string, string, string]
}

export const HUBS: Readonly<Record<HubKind, HubPlan>> = {
  breeding: {
    plans: ['a cabinet of glass and duck-green enamel, four shelves of eggs under warm tubes', 'a drum on a frame, turning, a round glass in its door', 'an open crate of straw under a quilted hood with two lamps'],
    wrong: ['its door stands ajar and one hollow in the straw is empty, the label still on it', 'one shelf is cold, its eggs grey, a coat hung over them', 'three scratches in the glass, from the inside'],
  },
  arrivals: {
    plans: ['a light box on the wall with the plate of a long skull', 'a wall of footprints in ink, each with its owner\'s height marked, the last higher than he is', 'a plaster cast of a leg as tall as he is on a trestle, signed all over by children'],
    wrong: ['the plate shows a wristwatch, far down the throat', 'the light behind it stutters', 'one is torn across, and hangs by a corner'],
  },
  riding: {
    plans: ['a saddle on its tree, its girth on the floor', 'bridles on pegs from the ceiling to his knee, brass bells on every one', 'steps to mount by, a blanket over the rail, two pairs of small boots'],
    wrong: ['the girth is bitten through', 'something swings that nobody has touched', 'a child\'s riding hat lies on the floor, dented'],
  },
  lift: {
    plans: ['the line in small under glass, its cabins alight on their wire', 'a barometer as tall as he is, and the wind\'s own dial', 'the bench of a cabin, coats and goggles over it, one pair too few'],
    wrong: ['one cabin hangs under the wire', 'the needle stands hard against its stop', 'the glass is cracked and the rain has got in'],
  },
  range: {
    plans: ['a butcher\'s scale with the evening\'s joint on it in muslin', 'a cold drawer drawn out, joints in it with labels on string', 'the hide of a tyre and a rack for five dart guns, two in it'],
    wrong: ['it drips into a bucket that is full', 'the hook is bent straight and there is nothing on it', 'the muslin lies on the floor, licked clean'],
  },
  flight: {
    plans: ['a perch with a leather hood on it and a glove to the shoulder', 'kites of silk and cane with teeth marks in them, for teaching the young to hunt', 'a net on its pole, across the corner'],
    wrong: ['the hood is torn open from within', 'the perch is bitten half through', 'whitewash runs down the wall from the pipe over it, and is wet'],
  },
  forest: {
    plans: ['a root as thick as he is has come through the wall and lies round the cabinet, a lantern on it', 'a slice of a trunk with a pin in every hundredth ring', 'jars on a shelf: beetles, seeds, a moth as wide as two hands'],
    wrong: ['moths go round the lantern', 'the floor has been lifted, and the wet stands in the gap', 'fresh claws have been drawn down the bark'],
  },
  road: {
    plans: ['a shelf of what visitors lost: hats, umbrellas, one shoe', 'prams in a row with labels on them, one with its hood up', 'a rack of postcards that turns, and a drawing by a child of all of them holding hands'],
    wrong: ['a balloon bumps along the ceiling', 'one of the umbrellas is open and drips', 'the telephone hangs by its cord'],
  },
}

/** Which plan, and what is wrong with it: a digit each past the kind's place in HUB_KINDS (keeper.beside's variant). */
export const hubVariant = (kind: HubKind, plan: number, wrong: number): number => 100 * HUB_KINDS.indexOf(kind) + 10 * plan + wrong
