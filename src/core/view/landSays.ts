/** What the strip for sale would take, said before it is paid: a player bought $6M of it for a second triceratops, and it was three squares wide (day-2, 2026-12-24: "still no room, felt cheated"). */
import { FB_SPECIES } from '../data/frontBack.ts'
import { palette } from '../frontback/view.ts'
import { act } from '../frontback/actions.ts'
import { H, TURNS, W, cellOf, plotOnOffer, sideOf, type FbPark } from '../frontback/park.ts'
import type { SpeciesId } from '../../contract/park.ts'
import { animalName, LAND_HUNGRY, LAND_TAKES } from './fbWords.ts'
import { richOf } from './bestTurn.ts'
import { hungryThere } from './yardSpot.ts'

let last: { readonly of: FbPark; readonly says: string } | null = null
/** Which of the animals he can have would find a place that lies on it, at least in part, with what is his beside it; empty where nothing is for sale. */
export function landSays(park: FbPark): string {
  const rich = richOf(park)
  if (last?.of === rich) return last.says
  const plot = plotOnOffer(park), out = plot && act(rich, { type: 'land' })
  let says = ''
  if (plot && out?.ok) {
    const all = [...new Set(palette(rich).flatMap((p): SpeciesId[] => (p.ready && p.part.type === 'pen' ? [p.part.species] : [])))]
    // The corners from which it would reach on to the strip, and no others: asked of the whole zoo it held the page for a second.
    const takes = (species: SpeciesId): boolean => {
      const side = sideOf(species)
      for (let x = Math.max(0, plot.x - side + 1); x < plot.x + plot.columns && x + side <= W; x++) for (let y = 0; y + side <= H; y++) for (const turn of TURNS) if (act(out.park, { type: 'pen', species, corner: cellOf(x, y), turn, fence: 'wire' }).ok) return true
      return false
    }
    const names = (of: readonly SpeciesId[]): string[] => of.map((s) => animalName(s).toLowerCase())
    const fits = all.filter(takes), largest = (of: readonly SpeciesId[]): number => Math.max(0, ...of.map((s) => sideOf(s)))
    says = `${LAND_TAKES(names(fits), names(all.filter((s) => !fits.includes(s))), largest(fits) >= largest(Object.keys(FB_SPECIES) as SpeciesId[]))}${LAND_HUNGRY(names(hungryThere(park, fits)), fits.length)}`.trim()
  }
  last = { of: rich, says }
  return says
}
