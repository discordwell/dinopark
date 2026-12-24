/** What guests say of a corner that is all of a piece (R350): what they see, by what lies on it, and never a number. */
import { wearOf, type Corners } from '../frontback/corners.ts'
import type { FbPen } from '../frontback/park.ts'

/** By the ground its paving is of, 0 the animal's own. */
const GROUND_SAYS: readonly (readonly ((name: string) => string)[])[] = [
  [(name) => `It’s all in ${name}’s colours, right down to the lamps.`, (name) => `You can tell from here that this is ${name}’s.`],
  [() => 'There’s grass on the roof!', () => 'Even the lamp has leaves on it.'],
  [() => 'Little red tiles, all the way along!', () => 'It’s as if we’d gone somewhere hot.'],
  [() => 'A straw roof! Like at the beach.', () => 'I’ve got sand in my shoes already.'],
  [() => 'Flowers hanging off the lamps!', () => 'It’s all purple here. Can we stay?'],
  [() => 'Snow on the lamps!', () => 'There are icicles on the roof!', () => 'Is it real snow?'],
]
const LAMP_SAYS: Readonly<Partial<Record<number, string>>> = { 3: 'Red lamps! I want to come back when it’s dark.', 5: 'Purple lamps! I want to come back when it’s dark.', 6: 'Blue lamps! I want to come back when it’s dark.' }

/** What one who walks here says of the corner he is in, `n` his own number; null where the walk is as walks come. */
export function cornerSays(corners: Corners, cell: number, n: number, name: (pen: FbPen) => string): string | null {
  const pen = corners.get(cell)?.pen
  if (!pen?.look?.walk) return null
  const lamp = LAMP_SAYS[pen.look.walk.lamps ?? 0], stones = wearOf(pen, 'paving'), roof = wearOf(pen, 'roof')
  if (lamp && n % 3 === 1) return lamp
  if (!stones && !roof) return lamp ?? null
  const lines = GROUND_SAYS[(roof ?? stones)!.ground]!
  return lines[n % lines.length]!(name(pen))
}
