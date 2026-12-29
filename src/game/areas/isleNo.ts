/**
 * Why something on the island cannot be done (R380). What the zoo knows too is said in its words (core/view/refusals.ts, noWords.ts); here stands what only an island
 * knows, in one sentence each, the same beside what is in hand and at the thing pressed. What stands in the way is red on the ground, and named only for a button.
 */
import type { AreaAct, AreaRefusal } from '../../core/areas/acts.ts'
import { OWN_DAY_NO } from '../../core/view/ownDayView.ts'
import { lent } from '../../core/areas/site.ts'
import { areaName, areaOf, zoneOn, type Area, type Isle } from '../../core/areas/state.ts'
import { HATCHERY, NET, RANGE, type HeartId } from '../../core/data/areas.ts'
import type { Refusal } from '../../core/frontback/actions.ts'
import { KIND, isPath, xOf, yOf } from '../../core/frontback/park.ts'
import { blockOf, blockSquares, holders, squareOfCell } from '../../core/squares/zones.ts'
import { animalName } from '../../core/view/fbWords.ts'
import { noSays, type Purse } from '../../core/view/noWords.ts'
import { NO_WHY, handNo as zooNo } from '../../core/view/refusals.ts'
import { money } from '../builder/panels.ts'
import { THING } from './areasWords.ts'
import { LAND_NO } from './landWords.ts'

export const islePurse = (isle: Isle): Purse => { const n = isle.nights.at(-1); return { cashM: isle.cashM, monthM: n ? n.inM - n.outM : null } }

type Own = Exclude<AreaRefusal['code'], Refusal['code']>
type By<C extends Own> = (r: Extract<AreaRefusal, { readonly code: C }>, at: { readonly isle: Isle; readonly a: AreaAct; readonly area: Area | undefined }) => string
const months = (n: number): string => (n === 1 ? '1 month' : `${n} months`)
export const TOO_SMALL = (lived: number): string => `Still a baby: grown up in ${months(Math.max(1, HATCHERY.growDays - lived))}.`

const OWN: { readonly [C in Own]: By<C> } = {
  ride: () => NO_WHY.inTheWay('the riding trail'),
  gate: () => 'This would block a gate.',
  day: (r) => (r.why === 'cash' ? 'Not enough money.' : OWN_DAY_NO[r.why]),
  'not-ours': () => NO_WHY.land,
  land: (r) => LAND_NO(r.why, r.least),
  'not-for-sale': () => 'The dealer has none like that.',
  small: (r) => `Needs at least ${r.least} squares.`,
  most: (_, { a }) => (a.do === 'planes' ? 'There are no larger planes.' : a.do === 'mast' ? `Only ${NET.mastsMost} masts per zone: remove one first.` : a.do === 'range' ? `Only ${RANGE.most} fields per zone: enlarge one.` : `Only ${NET.lookoutsMost} lookouts per zone: move one.`),
  other: (r) => `${animalName(r.kind)} live here: sell them, or fence another field.`,
  'open-loop': () => 'Finish the trail at the blue arch.',
  bank: (_, { a }) => (a.do === 'loan' && a.take ? 'The bank lends no more.' : 'You have no loan.'),
  'no-jeeps': () => 'Only in a safari field, at the jeep gate.',
  'nothing-to-eat': () => 'Nothing here for it to eat.',
  young: (_, { isle, a, area }) => {
    const y = a.do === 'young' ? area?.brood?.young.find((q) => q.key === a.key) : a.do === 'swap' && a.from.kind === 'young' ? areaOf(isle, a.from.area)?.brood?.young.find((q) => q.key === (a.from as { readonly key: number }).key) : undefined
    return y ? TOO_SMALL(y.days) : 'Still a baby.'
  },
  'lived-in': () => 'Not while eggs or babies are inside.',
  'has-nursery': () => 'Only one nursery per zone.',
  'other-size': () => 'Wrong pen size.',
  'no-lab': () => 'Needs a lab: buy a breeding zone.',
  'no-jar': () => 'No DNA sample of that yet.',
  'not-it': () => 'Not what the order asks for.',
  'no-lamp': (_, { area }) => (area?.brood ? 'All incubators are full: wait for eggs to hatch.' : 'No incubator here: build a nursery.'),
  unseen: () => 'They cannot see each other: move one.',
  net: () => 'Not under the net.',
  rock: () => 'A mast needs rock.',
  rope: (r) => (r.squares > NET.reach ? `Too far from the other masts: ${r.squares} squares, limit ${NET.reach}.` : 'Remove the mast farther out first.'),
  covers: (r) => `The net would cover the ${r.what === 'resort' ? 'resort' : 'field'}.`,
  // With as many as a zone may have no mast makes room for one more, and two players would have bought one for $2M (SUMMARY.md, 6).
  room: (r, { a }) => (a.do === 'mast' ? `The net would hold only ${r.room} of ${r.have} pteranodons.` : r.room >= NET.flyersMost ? `Only ${NET.flyersMost} pteranodons per zone.` : 'The net is full: add a mast.'),
}

/** A plot in this zone's frame that is another zone's of his: "Not your land yet." was said of it, under his own net (the strangers' pictures 62 and 66, 2026-12-29). Null of any other ground. */
function elsewhere(isle: Isle, a: AreaAct, r: AreaRefusal): string | null {
  if (r.code !== 'parcel-closed' || !('area' in a)) return null
  const plot = blockSquares(blockOf(a.area as HeartId))[squareOfCell(xOf(r.cell), yOf(r.cell))], whose = plot === undefined ? undefined : holders(isle.areas.map(zoneOn)).get(plot)
  return whose === undefined || whose === a.area ? null : `Part of ${areaName(isle, whose).replace(/^The /, 'the ')}. Move the map there to build.`
}

/** Beside what is in hand; `turnsItself`: every way round was tried there. */
export const handNo = (isle: Isle, a: AreaAct, r: AreaRefusal, turnsItself = false): string =>
  r.code === 'cash' ? NO_WHY.cash(money(r.priceM), money(isle.cashM)) : r.code in OWN ? isleNo(isle, a, r) : elsewhere(isle, a, r) ?? zooNo(r.code as Refusal['code'], turnsItself) ?? isleNo(isle, a, r)

/** At the thing pressed: a sentence for every refusal there is. */
export function isleNo(isle: Isle, a: AreaAct, r: AreaRefusal, purse: Purse = islePurse(isle)): string {
  const area = 'area' in a ? areaOf(isle, a.area as HeartId) : undefined
  if (r.code in OWN) return (OWN[r.code as Own] as By<Own>)(r as Extract<AreaRefusal, { readonly code: Own }>, { isle, a, area })
  // It is the net that comes down over the ride, not a train that comes through the mast.
  if (a.do === 'mast' && (r.code === 'under-track' || r.code === 'under-line')) {
    const rides = (r.code === 'under-track' ? area?.site.coasters : area?.site.lines) ?? []
    return `The net would touch ${rides.length === 1 ? rides[0]!.name : 'a ride'}.`
  }
  // What is in the way is called by the island's own names for it.
  if (area && r.code === 'occupied') { const k = area.site.kind[r.cell]!; return NO_WHY.inTheWay(isPath(k) ? 'a path' : k === KIND.lane ? 'a staff path' : THING(area, area.site.owner[r.cell]!)) }
  return elsewhere(isle, a, r) ?? noSays(area ? lent(area, isle.day) : lent(isle.areas[0]!, isle.day), a.do === 'site' ? a.action : null, r as Refusal, purse)
}
