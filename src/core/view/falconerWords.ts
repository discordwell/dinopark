/**
 * What the falconer says of one that flies in his net, on its card (day-7, D384: "No keeper's sentence for these two, only colours, 'Watch it fly' and 'Sell'"). One voice: he has worked with hawks all his life and looks
 * up all day. Another every day, never the same of two of them on one day, and what is not so there is not said. By day they are animals and nothing else. Words by home/door, 2026-12-27.
 */
import { FB_SPECIES } from '../data/frontBack.ts'
import type { SkyReading } from '../areas/net.ts'
import type { Area, Sky } from '../areas/state.ts'

interface Up { readonly a: string; /** Another that flies there; one that lives under the net. */ readonly b: string | null; readonly c: string | null; readonly painted: boolean }
interface Line { readonly says: (x: Up) => string; readonly so?: (s: Pick<SkyReading, 'water'>, sky: Pick<Sky, 'flyers'>, c: string | null) => boolean }
const LINES: readonly Line[] = [
  { says: ({ a }) => `${a} comes down to me when it likes, and not when I like. We are both used to it.` },
  { so: (s) => s.water, says: ({ a }) => `${a} went in head first this morning, and came up with a fish. I have stopped holding my breath.` },
  { says: ({ a }) => `I have had a stiff neck since ${a} came. I would not be without it.` },
  { so: (_, sky) => sky.flyers.length > 1, says: ({ a, b }) => `${a} and ${b} turn the same way at the same moment. Nobody has told them to.` },
  { says: ({ a }) => `Up there ${a} weighs nothing. Down here it walks like my uncle.` },
  { so: (_, __, c) => c !== null, says: ({ a, c }) => `${a} sits on the mast and looks down at ${c}. ${c} looks up. I do not ask.` },
  { says: ({ a }) => `A hawk looks at you. ${a} looks past you, at the weather.` },
  { says: ({ a, painted }) => (painted ? `I can tell ${a} from a mile off now. Before, I only said that I could.` : `I can tell ${a} from a mile off. It is the one that is not listening.`) },
  { says: ({ a }) => `I whistle, and ${a} looks the other way. With hawks that is a no. Here it is a maybe.` },
  { so: (s) => s.water, says: ({ a }) => `I keep a count of the fish. ${a} does not, and is well ahead.` },
  { says: ({ a }) => `${a} folds up like an umbrella, and does not care to be carried like one.` },
  { so: (_, sky) => sky.flyers.length === 1, says: ({ a }) => `${a} has the whole sky to itself, and keeps looking round for somebody to show it to.` },
  { says: ({ a }) => `People ask me whether ${a} is asleep up there. I say yes. It is easier than explaining.` },
  { says: ({ a }) => `When the wind comes in off the sea ${a} hangs in it and does nothing at all. I could watch that until supper.` },
  { so: (_, sky) => sky.flyers.length > 2, says: ({ a, b }) => `${b} went up, so ${a} went up. Then they had both forgotten why.` },
  { says: ({ a }) => `My first hawk took a year to trust me. ${a} took my hat.` },
]

/** Of this one, today; null where nobody of that number flies there. */
export function falconerSays(area: Pick<Area, 'sky' | 'site'>, reading: Pick<SkyReading, 'water' | 'pens'>, id: number, day: number): string | null {
  const flyers = area.sky?.flyers ?? [], i = flyers.findIndex((f) => f.id === id), it = flyers[i]
  if (!it) return null
  // Whoever hunts under the net first: that is what one of them would sit and look at.
  const under = reading.pens.map((p) => area.site.pens.find((q) => q.id === p.id)).filter((p) => p !== undefined), c = (under.find((p) => FB_SPECIES[p.species].tags.includes('hunter')) ?? under[0])?.name ?? null
  const true_ = LINES.filter((l) => l.so?.(reading, area.sky!, c) ?? true), n = flyers.length, k = day * n + i
  // Each day the next for each of them; a round further on they begin one later, or of an even number each would only ever have half of them.
  return true_[(k + Math.floor(k / true_.length)) % true_.length]!.says({ a: it.name, b: n > 1 ? flyers[(i + 1) % n]!.name : null, c, painted: it.coat !== undefined })
}
