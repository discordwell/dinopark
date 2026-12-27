/**
 * What the men who came home with him say (R408): good morning, before anybody speaks of money; a sentence where one is pointed at; and of whoever did not come back they speak, and
 * nobody else does. Every word is true of who lives and of how it began for the others (areas/crew.ts): where all are dead nobody says good morning.
 */
import type { Crew, LostMan } from '../areas/crew.ts'

const row = (names: readonly string[]): string => (names.length > 1 ? `${names.slice(0, -1).join(', ')} and ${names.at(-1)}` : names[0] ?? '')
const named = (lost: readonly LostMan[], how: LostMan['how']): string[] => lost.filter((l) => l.how === how).map((l) => l.name)

/** The first words of the morning after, and who says them; null where none of them lives. */
export function goodMorning(crew: Pick<Crew, 'men' | 'lost' | 'passed'>, by: number): { readonly by: string; readonly text: string } | null {
  const { men, lost, passed } = crew, me = men[by % Math.max(1, men.length)]
  if (!me) return null
  const others = men.filter((m) => m !== me).map((m) => m.name), fell = named(lost, 'fell'), room = named(lost, 'room'), first = named(lost, 'first')
  const here = others.length ? `Morning. ${me.name} here, with ${row(others)}.` : `Morning. ${me.name} here. There is only me.`
  if (!lost.length) return { by: me.name, text: `${here} That is everybody. We have counted twice.` }
  return { by: me.name, text: [here,
    ...(fell.length ? [`${row(fell)} did not come back.`] : []),
    ...(room.length ? [`${row(room)} was in the room with you as it began.`] : []),
    // "You two never met" is no longer so: by day he has known all six since the morning at the yard (R410).
    ...(first.length ? [`${row(first)} went before any of us knew that it had begun.`] : []),
    ...(passed ? [`${passed.animal} was ${passed.was}’s. ${passed.now === me.name ? 'I have' : `${passed.now} has`} it now.`] : []),
  ].join(' ') }
}

/** The same on a later morning, of a night from before they were kept: only what is known of it. */
export function lateMorning(crew: Pick<Crew, 'men' | 'lost'>, by: number): { readonly by: string; readonly text: string } | null {
  const { men, lost } = crew, me = men[by % Math.max(1, men.length)]
  if (!me) return null
  const others = men.filter((m) => m !== me).map((m) => m.name)
  const here = others.length ? `Morning. ${me.name} here, with ${row(others)}. We ought to have come by sooner.` : `Morning. ${me.name} here. I ought to have come by sooner.`
  return { by: me.name, text: lost.length ? `${here} ${row(lost.map((l) => l.name))} did not come back.` : here }
}

/** Where one is pointed at. `days`: since that night; `nth`: which of them he is, for another sentence each; `with_`: those who work where he does; `of`: whose stone or wreath he stands at. */
export function crewSays(name: string, days: number, nth: number, with_: readonly string[], of: readonly string[] | null, stone: boolean): string {
  if (of) {
    const who = row(of), all = [
      stone ? `I read it every time. ${who}. It is spelled right.` : `This one is ${who}'s. I come by when it is quiet.`,
      `I tell ${of.length > 1 ? 'them' : of[0]!} how many came through the gate today.`,
      of.length > 1 ? `${who}. Say them out loud, and they are here for as long as it takes.` : `${who} would have been the first to laugh at all this.`,
    ]
    return all[(days + nth) % all.length]!
  }
  const mate = with_.find((w) => w !== name)
  const fresh = [
    'I keep looking over my shoulder. It is only guests.',
    mate ? `${mate} snores. I have never been so glad to hear it.` : 'I slept with the light on. Nobody has said a word about it.',
    'I went and tried every lock again this morning. All of them.',
    'You ran very well, for somebody who sits at a desk.',
  ]
  const later = [
    'Quiet. I have come to like quiet.',
    mate ? `${mate} wants to teach me cards. I think I am being robbed.` : 'I water the flowers by the door now. Nobody asked me to.',
    'Children ask me whether I am afraid of the animals. I say yes. They like that.',
    'If you ever go down there again, call me first.',
  ]
  const all = days <= 3 ? fresh : later
  return all[(nth + Math.floor(days / 2)) % all.length]!
}
/** On the card of the house they work in. */
export const worksHere = (names: readonly string[]): string => (names.length > 1 ? `${row(names)} work here.` : `${names[0]!} works here.`)
