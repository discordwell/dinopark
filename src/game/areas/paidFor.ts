/** What he has paid for last on the island, and what comes back for it (core/areas/undo.ts): over the list, with one button, till he goes on to something else. */
import { costOf, lastStep, numberOf, paidWith, takenBack, type Stood } from '../../core/areas/undo.ts'
import { pressOf } from '../../core/frontback/since.ts'
import type { AreaAct } from '../../core/areas/acts.ts'
import { areaOf, type Isle } from '../../core/areas/state.ts'
import { lent } from '../../core/areas/site.ts'
import { boughtName, severalOf } from '../../core/view/boughtWords.ts'
import { animalName } from '../../core/view/fbWords.ts'
import { ANIMAL_PLURAL, SAY } from './areasWords.ts'
import { LAND } from './landWords.ts'
import { nameOfHeld } from './areasUi.ts'

/** `was`: the island before it. */
export function paidFor(was: Isle, a: AreaAct): string | null {
  switch (a.do) {
    case 'site': return boughtName(a.action, lent(areaOf(was, a.area)!))
    case 'resort': case 'nursery': case 'lookout': return nameOfHeld({ kind: a.do }, was)
    case 'mast': return nameOfHeld({ kind: 'mast' }, was)
    case 'range': return nameOfHeld({ kind: 'range', id: a.range, give: a.give === true }, was)
    case 'uncrate': return nameOfHeld({ kind: 'crate', key: a.crate }, was)
    case 'rehouse': case 'carry': return nameOfHeld({ kind: 'move', id: a.pen, from: a.from }, was)
    case 'ride': return SAY.trail
    case 'lot': return ANIMAL_PLURAL[a.kind] ?? animalName(a.kind)
    case 'refill': return animalName(a.species)
    case 'ask': return animalName(a.species)
    case 'twin': return areaOf(was, a.area)?.site.pens.find((p) => p.id === a.pen)?.name ?? null
    case 'flyer': return 'Pteranodon'
    case 'planes': return SAY.planes
    case 'zone': case 'moreLand': return LAND.squaresTile
    default: return null
  }
}

export interface Paid { readonly key: string; readonly name: string; /** $M that come back. */ readonly backM: number; /** What a goal paid that it met, $M: it goes back with it. */ readonly goalM: number }
/** Null where the last thing he did cost nothing, or there is no way back past it. */
export function paidLast(done: Stood): Paid | null {
  const i = lastStep(done.clicks), step = done.clicks[i]
  if (!step || costOf(done, i) < 0.0005) return null
  const { from, to } = pressOf(done.clicks, i), name = severalOf(paidFor(step.before, step.act), to - from + 1), back = name && takenBack(done.clicks, i, done.tick)
  return back && back.isle.cashM >= Math.min(0, done.isle.cashM) ? { key: String(numberOf(step)), name: `${name.charAt(0).toUpperCase()}${name.slice(1)}`, backM: back.isle.cashM - done.isle.cashM, goalM: paidWith(done, i) } : null
}
