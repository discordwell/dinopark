/**
 * What the men who came home with him say (R408): good morning, before anybody speaks of money; a sentence where one is pointed at; and of whoever did not come back they speak, and
 * nobody else does. Every word is true of who lives and of how it began for the others (areas/crew.ts): where all are dead nobody says good morning.
 */
import type { Crew, Hunt, LostMan } from '../areas/crew.ts'
import type { Brought } from '../areas/hunt.ts'
import { WILD } from '../data/control.ts'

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
const COUNT = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'] as const
const word = (n: number): string => COUNT[n] ?? String(n)

/**
 * What one of them says of the hunt he comes home from (R412), once: what he did, what it did, who had the wheel. Every word is true of what the result has (areas/hunt.ts); where people were
 * hurt or it died none of them makes light of it. Nothing in it is a reproach, and nothing is advice. `all`: the men who came home from the night, in their order.
 */
export function huntSays(hunt: Hunt, name: string, all: readonly string[]): string {
  const t = hunt.trucks.find((x) => x.men.includes(name)), nth = all.indexOf(name), grave = hunt.hurt > 0 || hunt.trucks.some((x) => x.hurt.length > 0) || hunt.animals.some((a) => a.fate === 'dead')
  if (!t) {
    const wheel = hunt.trucks[0]?.men[0]
    const by = wheel ? [`${wheel} drove. I had the radio, and nothing to do but listen.`, 'I heard all of it on the radio. That is worse than being there.', `I stood here until I saw ${wheel} turn in at the end of the lane.`]
      : ['I heard all of it on the radio, with my boots on.', 'I was in the truck before I knew it. Then the radio said it was over.', 'I do not like that siren. I like it when it stops.', 'I counted us when it was over. I always do that now.']
    return by[nth % by.length]!
  }
  if (t.hurt.includes(name)) return 'It went right over me. Nothing is broken. I would sooner stand out here than lie in there.'
  const seat = Math.min(3, t.men.indexOf(name)), [wheel, darts] = t.men, i = t.took[0] ?? t.brought[0] ?? 0, { name: it, fate, species, by } = hunt.animals[i]!, took = t.took.includes(i), brought = t.brought.includes(i), large = WILD[species].large
  const rides = `${wheel} drove, and ${darts} had the darts. ${hunt.hurt > 1 ? 'I went to those who were hurt. They are being looked after.' : hunt.hurt ? 'I sat with the one who was hurt until the doctor came.' : 'I held on.'}`
  if (t.kind === 'keepers') {
    if (!brought) return ['I had the wheel. It was over before we were there.', 'I had the bucket on my knees. We did not need it.'][seat]!
    if (fate === 'home') return [`I had the wheel on the way out. On the way home I walked, and ${it} walked behind me.`, 'I had the bucket. You go slowly, and you do not look round.'][seat]!
    return [`I had the wheel. I have never driven so slowly, with ${it} asleep behind me.`, `I sat by ${it} all the way home, with a hand on its neck.`][seat]!
  }
  if (took && fate === 'dead') return ['I had the wheel. Nobody said a word on the way back.', 'It was my shot. It was quick.', `We put a blanket over ${it}, and stood there for a while.`, `${wheel} drove, and ${darts} fired. I took my cap off.`][seat]!
  if (took && fate === 'shot') return [`I had the wheel. ${it} walked home in front of us, and we stayed well behind.`, `It was my shot. The vet has been, and ${it} will get over it.`, 'It looked round at us once, at its own gate. Then it went in.', `${wheel} drove, and ${darts} fired. I kept the people back.`][seat]!
  if (took) {
    const missed = t.fired - t.hits
    return [
      grave ? 'I had the wheel. I keep driving it again in my head.' : 'I had the wheel. My hands have only just stopped shaking.',
      large ? `It took ${word(t.hits)} darts to slow it down. That is a great deal of animal.`
        : missed === 0 ? `One dart, and ${it} lay down. ${grave ? 'I wish it had been sooner.' : 'I held my breath the whole time.'}`
          : missed === 1 ? `My first dart went past it. The second did not. ${grave ? 'I wish it had been the other way round.' : 'We need not talk about the first.'}`
            : `It took me ${word(t.fired)} darts. ${grave ? 'I would give a lot to have the first one back.' : 'I shall be hearing about that all week.'}`,
      large ? 'It stood there with its head down, and let us come close. You could hear it breathe.'
        : brought ? (grave ? 'We lifted it on the truck, and nobody said a word.' : 'We lifted it on the truck. It weighs more than it looks.')
          : grave ? 'I knelt by it until the keepers came. I could feel its heart.' : 'I knelt by it until the keepers came. It snores.',
      rides,
    ][seat]!
  }
  if (fate === 'dead') return ['I had the wheel. It was over when we got there.', t.fired ? 'I had the darts. None of them was in time.' : 'I had the darts. I have all of them still.', `We put a blanket over ${it}, and stood there for a while.`, `${wheel} drove. None of us said much.`][seat]!
  if (fate === 'gone') return ['I had the wheel. We went after it to the last fence, and there the road ends.', `I had ${it} in front of me once. Then I did not.`, 'Somebody will see it. It is not a large island.', `${wheel} drove, and ${darts} had the darts. I looked for tracks.`][seat]!
  // Neither their dart nor their rope: somebody else's, or it went home by itself.
  const slept = t.hits >= WILD[species].darts, others = by === 'team' ? 'The other truck was' : 'The keepers were'
  return [
    brought ? `I had the wheel. I have never driven so slowly, with ${it} asleep behind me.` : by ? `I had the wheel. ${others} quicker this time.` : `I had the wheel. ${it} went home by itself in the end, and we drove behind it.`,
    t.fired === 0 ? 'I had the darts. I have all of them still.' : slept ? `I hit it, and ${it} stood still for a while. Then it shook its head and went on.` : t.hits ? `I hit it, and ${it} took no notice.` : grave ? 'I fired, and I did not hit it. I have thought of nothing else since.' : `I fired, and I did not hit it. ${it} was very polite about it.`,
    by ? `We got down, and we ran, and then ${it} was on its way home.` : `${it} knew the way home. We only had to stay out of it.`,
    rides,
  ][seat]!
}
/** And for the rest of that day, where he is pointed at again. */
export const afterHunt = (nth: number): string => ['It is good that you came by.', 'Quiet. I have come to like quiet.', 'There is coffee, if you want some.', 'I shall stand out here a while longer.'][nth % 4]!

/** On the card of the house they work in; `out`: those who are out with the truck. */
export const worksHere = (names: readonly string[], out: readonly string[] = []): string => (out.length === names.length ? 'Out with the truck.' : out.length ? `${row(out)} ${out.length > 1 ? 'are' : 'is'} out with the truck.` : names.length > 1 ? `${row(names)} work here.` : `${names[0]!} works here.`)

/** Who brought them home, for the report of an escape: a sentence for each lot of them by the same hands, the names of the animals in it. */
export const broughtHome = (by: readonly Brought[]): string[] => by.map(({ men, animals, how, then }, i) => {
  const they = i > 0 && by[i - 1]!.men.join() === men.join() ? 'They' : row(men), it = animals.length > 1 ? 'them' : 'it', others = then === 'team' ? 'the other truck' : 'the keepers'
  return how === 'brought' ? `${they} brought ${row(animals)} home.` : how === 'asleep' ? `${they} put ${row(animals)} to sleep, and ${others} brought ${it} home.` : `${they} slowed ${row(animals)} down, and ${others} walked ${it} home.`
})
