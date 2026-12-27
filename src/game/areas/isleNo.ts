/** Why a press on the island did nothing, and what would do instead (R380): the zoo's own words (core/view/noWords.ts) where the refusal is the zoo's, and the island's for its own. */
import type { AreaAct, AreaRefusal } from '../../core/areas/acts.ts'
import { OWN_DAY_NO } from '../../core/view/ownDayView.ts'
import { lent } from '../../core/areas/site.ts'
import { areaOf, type Area, type Isle } from '../../core/areas/state.ts'
import { HATCHERY, NET, RANGE, type HeartId } from '../../core/data/areas.ts'
import type { Refusal } from '../../core/frontback/actions.ts'
import { animalName } from '../../core/view/fbWords.ts'
import { noSays, type Purse } from '../../core/view/noWords.ts'
import { NOT_HERE_YET, REFUSED } from './areasWords.ts'
import { LAND_NO } from './landWords.ts'

export const islePurse = (isle: Isle): Purse => { const n = isle.nights.at(-1); return { cashM: isle.cashM, dayM: n ? n.inM - n.outM : null, per: 'day' } }

type Own = Exclude<AreaRefusal['code'], Refusal['code']>
type By<C extends Own> = (r: Extract<AreaRefusal, { readonly code: C }>, at: { readonly isle: Isle; readonly a: AreaAct; readonly area: Area | undefined }) => string
const days = (n: number): string => (n === 1 ? 'One day' : `${n} days`)
export const TOO_SMALL = (lived: number): string => `It is still too small. ${days(Math.max(1, HATCHERY.growDays - lived))} more.`

const OWN: { readonly [C in Own]: By<C> } = {
  ride: () => 'The riding loop goes through here.',
  gate: () => 'It would stand in front of a gate.',
  day: (r) => (r.why === 'cash' ? 'There is not money enough for it.' : OWN_DAY_NO[r.why]),
  'not-ours': () => 'This land is not ours yet.',
  land: (r) => LAND_NO(r.why, r.least),
  'not-for-sale': (_, { a }) => (a.do === 'buy' ? 'It is for sale once every area with a road is ours.' : 'He has none like that.'),
  small: (r) => `It wants ${r.least} squares at the least. This is ${r.have}.`,
  most: (_, { a }) => (a.do === 'planes' ? 'There are no larger planes.' : a.do === 'mast' ? `The net hangs from ${NET.mastsMost} masts at the most. One of them moved would do.` : a.do === 'range' ? `There are ${RANGE.most} ranges here, and no room for one more. One of them can be made larger.` : 'There is room for no more of them here. One of them moved would do.'),
  other: (r) => `${animalName(r.kind)} live here. They would have to be sold first, or a range fenced in beside it.`,
  'open-loop': () => 'It has to come home to the blue arch.',
  bank: (_, { a }) => (a.do === 'loan' && a.take ? 'The bank lends no more now. It lends more for each letter that is met.' : 'Nothing is owed to the bank.'),
  'no-jeeps': () => 'The jeeps do not come here. A range at the jeep yard’s gate would do.',
  'nothing-to-eat': () => 'It hunts, and there is nothing on this range it would eat. Whoever has a name is not to be hunted.',
  young: (_, { isle, a, area }) => {
    const y = a.do === 'young' ? area?.brood?.young.find((q) => q.key === a.key) : a.do === 'swap' && a.from.kind === 'young' ? areaOf(isle, a.from.area)?.brood?.young.find((q) => q.key === (a.from as { readonly key: number }).key) : undefined
    return y ? TOO_SMALL(y.days) : 'It is still too small.'
  },
  'lived-in': () => 'Eggs or young ones are in it. It can go when the last of them has left.',
  'has-nursery': () => 'There is a nursery here already. It can be moved.',
  'other-size': () => 'It wants a pen of another size.',
  'no-lab': () => 'The laboratory is in the hatchery, and that is not ours yet.',
  'no-jar': () => 'There is no sample of it in the drawer.',
  'not-it': () => 'That is not what they asked for.',
  'no-lamp': (_, { area }) => (area?.brood ? 'Every lamp has eggs under it. One is free when the next hatch.' : 'There is no lamp here. A nursery has some.'),
  unseen: () => 'They cannot see each other from there. Nearer, with nothing between, they would.',
  net: () => 'It would stand under the net.',
  rock: () => 'A mast stands on rock.',
  rope: (r) => (r.squares > NET.reach ? `The rope reaches ${NET.reach} squares, and this is ${r.squares}. A mast between would do.` : 'Another mast hangs from it. That one first.'),
  covers: (r) => `It would come down over the ${r.what === 'resort' ? 'resort' : 'range'}.`,
  room: (r, { a }) => (a.do === 'mast' ? `The net would have room for ${r.room} then, and ${r.have} fly under it.` : `The net has room for ${r.room}. One more mast makes it larger.`),
}

/** In the hand, in a few words; and where those few would say nothing, the whole sentence (day-4, D157: "Not here" on five rocks for the net, whose own coaster went round it). */
export function handNo(isle: Isle, a: AreaAct, r: AreaRefusal, turnsItself = false): string {
  const short = REFUSED(r, 'area' in a ? areaOf(isle, a.area as HeartId) : undefined, turnsItself)
  return short === NOT_HERE_YET ? isleNo(isle, a, r) : short
}

/** What is said of a refusal at the thing pressed: a whole sentence or two, for every one there is. */
export function isleNo(isle: Isle, a: AreaAct, r: AreaRefusal, purse: Purse = islePurse(isle)): string {
  const area = 'area' in a ? areaOf(isle, a.area as HeartId) : undefined
  if (r.code in OWN) return (OWN[r.code as Own] as By<Own>)(r as Extract<AreaRefusal, { readonly code: Own }>, { isle, a, area })
  // It is the net that comes down over the ride, not a train that comes through the mast.
  if (a.do === 'mast' && (r.code === 'under-track' || r.code === 'under-line')) {
    const rides = (r.code === 'under-track' ? area?.site.coasters : area?.site.lines) ?? []
    return `The net would hang into ${rides.length === 1 ? rides[0]!.name : 'one of the rides'}. The ride would have to go round it first.`
  }
  // What is in the way is called by the island's own names for it.
  if (area && (r.code === 'occupied' || r.code === 'touches-pen')) return `${REFUSED(r, area)}.`
  return noSays(area ? lent(area, isle.day) : lent(isle.areas[0]!, isle.day), a.do === 'site' ? a.action : null, r as Refusal, purse)
}
