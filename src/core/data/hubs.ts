/**
 * What stands beside a hall's terminal, by the KIND of its zone (R448). The owner, 2026-12-27: "At least one zone hub should have there be an incubator right next to the terminal. Each zone hub can be a bit unique, or at
 * least change slightly based on what kind of zone it."
 *
 * A table by kind and not by place: the island will be squares he joins into zones of a kind he chooses, several of a kind (R449), and a night may lead through twenty of these. So each kind has one thing one remembers it
 * by, in three plans (what of it stands there, and how), and three things of which one is wrong tonight: nine halls of a kind before one comes again. Which it is goes by the night's seed and by how many of its kind he
 * has come to before (view/hubView.ts). Nothing here is known to the rules. The drawing: src/assets/looks/brochure/hubs.
 */
import { kindOf, type HeartId, type Kind } from './areas.ts'
import { gateName } from './journey.ts'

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

/** What the hub of each kind of area is. */
export const HUB_OF: Readonly<Record<Kind, HubKind>> = { landing: 'arrivals', hatchery: 'breeding', stables: 'riding', high: 'lift', safari: 'range', aviary: 'flight', woods: 'forest', townroad: 'road', resort: 'arrivals' }
/** The same of one area, whichever of its kind it is. */
export const hubOf = (id: HeartId): HubKind => HUB_OF[kindOf(id)]

export interface HubPlan {
  /** What of the kind stands there, three ways. */
  readonly plans: readonly [string, string, string]
  /** What is wrong with it tonight, one of three. */
  readonly wrong: readonly [string, string, string]
}

export const HUBS: Readonly<Record<HubKind, HubPlan>> = {
  breeding: {
    plans: ['a cabinet of glass and duck-green enamel, four shelves of eggs under warm tubes', 'a drum on a frame, turning, a round glass in its door', 'an open crate of straw under a quilted hood with two lamps'],
    wrong: ['one hollow in the straw is empty, the label still on it, the cabinet door ajar', 'a coat over the cold eggs, their shells gone grey', 'three scratches in the glass, from the inside'],
  },
  arrivals: {
    plans: ['a light box on the wall with the plate of a long skull', 'a growing trail of three-toed prints on film, the last above his head', 'a plaster cast of a leg on a trestle before its plate, signed all over by children'],
    wrong: ['a wristwatch on the film, in the throat, under a toe or beside the bone', 'the light behind it stutters', 'a tear in the film, one edge curling away from the glass'],
  },
  riding: {
    plans: ['a high-backed saddle on its tree, a single stirrup and a wide girth', 'bridles on pegs from overhead to his knee, brass bells on every one', 'steps to mount by, a blanket over the rail, two pairs of small boots'],
    wrong: ['the girth is bitten through', 'something swings that nobody has touched', 'a child\'s riding hat lies on the floor, dented'],
  },
  lift: {
    plans: ['the line in small under glass, its cabins alight on their wire', 'a barometer as tall as he is, and the wind\'s own dial', 'the bench of a cabin, coats and goggles over it, one pair too few'],
    wrong: ['one little cabin hangs by a single corner, on the line or on a chain', 'the needle stands hard against its stop', 'the glass is cracked and the rain has got in'],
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
    plans: ['a root has come through the wall, one fork over the cabinet, one holding a lantern', 'a slice of a trunk with a row of survey pins in its rings', 'shelves of jars of beetles and seeds, a moth as wide as two hands'],
    wrong: ['moths go round the lantern', 'the floor has been lifted, and the wet stands in the gap', 'fresh claws have been drawn down the bark'],
  },
  road: {
    plans: ['a shelf of what visitors lost: hats, umbrellas, one shoe', 'prams in a row with labels on them, one with its hood up', 'a rack of postcards that turns, and a drawing by a child of all of them holding hands'],
    wrong: ['a balloon bumps along the ceiling', 'one of the umbrellas is open and drips', 'the telephone hangs by its cord'],
  },
}

/** What a zone of each kind is called where there is little room for it: as its area is on the gates and the map. */
export const kindName = (kind: HubKind): string => gateName((Object.keys(HUB_OF) as Kind[]).find((a) => HUB_OF[a] === kind)!)

/**
 * What the little gate beside a terminal shows (keeper.terminal): how many zones of each kind still hold the town's shut, in HUB_KINDS' order and last those of a night of one park, which have no kind of their own; the one he is in
 * is among them until he has left it, for its slat falls before his eyes; which kind that is; and whether the rain runs down behind it. Until 2026-12-27 it named its areas one by one, nine at the most; there may be twenty zones in a
 * night, several of a kind (R449): a slat for each kind, and on it how many.
 */
export interface GateHeld {
  readonly held: readonly number[]
  readonly own: number
  readonly wet: boolean
}
/** The place of a night of one park among the kinds. */
export const ONE_PARK = HUB_KINDS.length
/** All of it in one number, as a drawing is told it: a digit to this base for each kind, and past those the kind he is in. */
const MOST = 32, PAST = 35_184_372_088_832
export const gateVariant = ({ held, own, wet }: GateHeld): number => Array.from({ length: ONE_PARK + 1 }, (_, k) => Math.min(MOST - 1, held[k] ?? 0)).reduceRight((n, k) => n * MOST + k, 0) + PAST * (own + (wet ? 16 : 0))
export function gateHeld(variant: number): GateHeld {
  const given = Math.max(0, variant), held: number[] = []
  let rest = given % PAST
  for (let k = 0; k <= ONE_PARK; k++, rest = Math.floor(rest / MOST)) held.push(rest % MOST)
  const past = Math.floor(given / PAST), own = Math.min(ONE_PARK, past % 16)
  return { held: held.map((n, k) => (k === own ? Math.max(1, n) : n)), own, wet: past >= 16 }
}

/** Which plan, and what is wrong with it: a digit each past the kind's place in HUB_KINDS (keeper.beside's variant). */
export const hubVariant = (kind: HubKind, plan: number, wrong: number): number => 100 * HUB_KINDS.indexOf(kind) + 10 * plan + wrong
