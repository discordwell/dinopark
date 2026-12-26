/** Which of his own animals have stood before him in the area he is in tonight (R390): of one that did and lives, a moment of that night can be cut in stone afterwards. */
import type { BreachState } from '../../contract/breach.ts'
import type { Journey } from '../../contract/journey.ts'
import { STRIKE_WARNING } from '../data/animals.ts'

/** The journey after a tick: the same one, unless one has been in his sight so long for the first time. */
export function stoodBefore(j: Journey, b: Pick<BreachState, 'actors' | 'tick'>): Journey {
  if (j.leg.kind !== 'area') return j
  const fresh = b.actors.flatMap((a) => (a.pen !== null && a.framed?.at === b.tick && a.framed.seconds >= STRIKE_WARNING.framedSeconds && !j.stood?.includes(a.pen) ? [a.pen as number] : []))
  return fresh.length ? { ...j, stood: [...(j.stood ?? []), ...fresh] } : j
}
