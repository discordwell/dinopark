/**
 * What there is to read of the men who came home with him (R408): the morning after, who is here and who is not, once and in one line; who one of them is, where he is pointed at; and who
 * brought an animal home. Every word is true of who lives (areas/crew.ts): where all are dead nobody says good morning. None of them says how he feels (R442).
 */
import type { Crew, LostMan } from '../areas/crew.ts'
import type { Brought } from '../areas/hunt.ts'

const row = (names: readonly string[]): string => (names.length > 1 ? `${names.slice(0, -1).join(', ')} and ${names.at(-1)}` : names[0] ?? '')
const namesOf = (men: readonly { readonly name: string }[]): string => row(men.map((m) => m.name))

/** The first words of a morning after the night, and who says them; null where none of them lives. */
export function goodMorning({ men, lost }: { readonly men: Crew['men']; readonly lost: readonly LostMan[] }, by: number): { readonly by: string; readonly text: string } | null {
  const me = men[by % Math.max(1, men.length)]
  return me ? { by: me.name, text: lost.length ? `${namesOf(men)} came through the night, ${namesOf(lost)} did not.` : `${namesOf(men)} came through the night.` } : null
}

/** Who he is, where one is pointed at. `of`: whose stone or wreath he stands at. */
export const crewSays = (name: string, of: readonly string[] | null, stone: boolean): string => (of ? `${name}, by the ${stone ? 'stone' : 'wreath'} for ${row(of)}` : `${name}, who came through the night with you`)

/** On the card of the house they work in; `out`: those who are out with the truck. */
export const worksHere = (names: readonly string[], out: readonly string[] = []): string => (out.length === names.length ? 'Out with the truck.' : out.length ? `${row(out)} ${out.length > 1 ? 'are' : 'is'} out with the truck.` : names.length > 1 ? `${row(names)} work here.` : `${names[0]!} works here.`)

/** Who brought them home, for the report of an escape: a sentence for each lot of them by the same hands, the names of the animals in it. */
export const broughtHome = (by: readonly Brought[]): string[] => by.map(({ men, animals, how, then }, i) => {
  const they = i > 0 && by[i - 1]!.men.join() === men.join() ? 'They' : row(men), it = animals.length > 1 ? 'them' : 'it', others = then === 'team' ? 'the other truck' : 'the keepers'
  return how === 'brought' ? `${they} brought ${row(animals)} home.` : how === 'asleep' ? `${they} put ${row(animals)} to sleep, and ${others} brought ${it} home.` : `${they} slowed ${row(animals)} down, and ${others} walked ${it} home.`
})
