/**
 * The second thing the six keepers say, and the third (R417). Every sentence here is the coordinating session's, 2026-12-27; words by home/second, approved one by one: not to be changed without a
 * reason (docs/design/round-15/second.md has them as a table, with whose things are whose).
 *
 * Each has a thread of nine (Dana eight) that tells something over a week, one sentence for each thing the player did for his animal, and, after the island's night, a few of what he is now and of whoever
 * did not come back. By day none of them points anywhere, and no sentence explains another. After the night NO SECOND HALF WITHOUT THE FIRST: what answers a sentence is said only to a player who heard that one
 * (`answers`). In the order of ROSTER (data/risk.ts).
 */
import type { Heard } from '../running/keeperTalk.ts'
import { hasHeard } from '../running/keeperTalk.ts'

/**
 * D316 (day-7, of an animal bought a minute before: "'Nettle knows my step by now.' A lovely sentence, but she had been here ONE MINUTE"): until an animal has been so many nights with its keeper he says of it what
 * he said as it was given to him, and nothing else. Where a sentence supposes more, it says so itself (`nights`), and where it is of something the player did, how long ago that has to be (`SINCE`).
 */
export const NIGHTS = 2

/** One of a thread. `a`: it names his animal, and is not said while he has none that has been with him for `nights`. `after`: never without that one before it. */
interface Said { readonly id: string; readonly says: (a: string) => string; readonly a?: true; readonly nights?: number; readonly after?: string }
const plain = (id: string, text: string, after?: string): Said => ({ id, says: () => text, ...(after ? { after } : {}) })
const named = (id: string, says: (a: string) => string, nights: number = NIGHTS): Said => ({ id, says, a: true, nights })

export const THREADS: readonly (readonly Said[])[] = [
  // Okafor: what he cooks, and for whom.
  [
    plain('1', 'Pea soup today. In thirty years nobody has asked me for the recipe.'),
    plain('2', 'Marsh eats at twelve. I have seen him stand by the pot with his watch.'),
    plain('3', 'Abara forgets to eat. So there is a tin. I leave it there, and I say nothing.'),
    named('4', (a) => `I tried ${a}’s feed this morning. It wants salt.`),
    plain('5', 'I cut Dana two slices. One of them is not for Dana. I put no butter on that one.'),
    plain('6', 'Lindqvist eats nothing before the round. After it he eats for two. I cook for after it.'),
    plain('7', 'My wife burned the toast every morning. I make it that way on Sundays.'),
    plain('8', 'The tin came back washed today. From Abara, that is a speech.', '3'),
    plain('9', 'You cannot cook for six. You cook for one, six times.'),
  ],
  // Reyes: what he thinks was an answer.
  [
    named('1', (a) => `I asked ${a} about the weather this morning. It looked up. That could be a yes.`),
    named('2', (a) => `${a} sneezed while I was talking. Marsh says that is not an answer. Marsh was not there.`),
    plain('3', 'I have brought my mouth organ. Perhaps it was the wrong language all along.'),
    { ...named('4', (a) => `I know three tunes. ${a} leaves at the second. So we skip the second now.`, 4), after: '3' },
    plain('5', 'Dana has asked me to learn a fourth tune. Dana was at the other end of the lane.'),
    plain('6', 'At home nobody said a word at supper. I told it all to the dog.'),
    named('7', (a) => `I played the low note, only that. ${a} put its head up and went hm. I swear to you. Hm.`),
    plain('8', 'I have told the others about the hm. They were very kind about it.', '7'),
    plain('9', 'It has not done it again. I do not mind. Once is an answer.', '7'),
  ],
  // Dana: the toy that nobody comes for.
  [
    plain('1', 'Somebody left a toy at the rail. It had three horns once. It has two.'),
    plain('2', 'I have sewn its leg back on. It held very still.', '1'),
    plain('3', 'A horse forgives you nearly anything, if you do it slowly.'),
    plain('4', 'Marsh asked whether the toy is on the list of things found. It is now. Page four.', '1'),
    plain('5', 'Reyes thinks that nobody listens when he plays. I have seen who stands at the fence before he comes.'),
    plain('6', 'I had a mare for nineteen years. I still walk on the left.'),
    plain('7', 'A boy looked at the toy for a long time. It was not his, he said. He only wanted to see that it was all right.', '1'),
    named('8', (a) => `I say nothing to ${a}, and ${a} says nothing to me. It is the best part of the day.`),
  ],
  // Marsh: what he writes down.
  [
    plain('1', 'I write it all down. When they eat, when they sleep, when Reyes is late.'),
    named('2', (a) => `8:00, fed. 8:05, ${a} asleep. 8:10, I went to see whether it was really asleep. 8:11, it was not.`),
    plain('3', 'Has anybody seen my glasses? I had them when I wrote down where I put them.'),
    plain('4', 'The glasses were on the book.', '3'),
    plain('5', 'Abara cheats. At patience. I have it in writing.'),
    plain('6', 'Lindqvist was two minutes early today. I did not know what to write.'),
    plain('7', 'I was late once. Ten minutes. She waited nine.'),
    plain('8', 'There is a page for each of us. There is one for you. It is mostly times.'),
    plain('9', 'I read the book from the beginning last night. Not much happens, and everybody is there.'),
  ],
  // Abara: how one waits.
  [
    named('1', (a) => `I lay out a patience while I wait. ${a} looks at the cards and not at me. That is how it begins.`),
    plain('2', 'There was a tin on my stool again. I have never seen who brings it. I wash it well.'),
    plain('3', 'Marsh says that I cheat at patience. Somebody has to win.'),
    named('4', (a) => `${a} is four steps nearer than on the first day. I have not moved.`, 5),
    plain('5', 'Lindqvist is learning cards from me. He holds them so that I can see them.'),
    plain('6', 'I waited two years for a letter once. An afternoon is nothing.'),
    named('7', (a) => `${a} put its nose on the knave of hearts today. I have not wiped it off.`, 5),
    plain('8', 'The patience came out today, all by itself. I looked round, and nobody had seen it.'),
    plain('9', 'You can sit here too, if you like. There is nothing to do.'),
  ],
  // Lindqvist: his bucket, and somebody who believes in him.
  [
    plain('1', 'I hold the bucket well out in front. That way there is a lot of bucket between us.'),
    plain('2', 'I went three steps closer today. Then I went five steps back. I count it as three.'),
    plain('3', 'My daughter has drawn me at work. One sees only the animal. I am behind it, she says.'),
    plain('4', 'I asked Okafor whether they can smell that I am nervous. He says that all they smell is the bucket.'),
    plain('5', 'Dana took the other side of the bucket today. Neither of us said why.'),
    plain('6', 'My daughter tells them at school that I am not afraid of anything. I have let it stand.'),
    named('7', (a) => `Reyes says that I should talk to ${a}. I said that I was only the man with the bucket. It seemed to know.`),
    plain('8', 'My daughter is coming on Sunday, to see how I do it. I have been practising my face.'),
    plain('9', 'She came. She held the bucket, and I held on to her hood.', '8'),
  ],
]
/** Lindqvist, and the two of his thread between which his daughter is there (`visitOn`). */
export const VISIT = { who: 5, says: '8', came: '9' } as const

/** What the player did for an animal or with it, and what became of it: what is answered once. The first of them that is so and has not been said goes first. */
export type Deed = 'plate' | 'home' | 'page' | 'egg' | 'dress' | 'painted' | 'walk' | 'moved' | 'film' | 'class' | 'calls'
/** `b`: the one that calls; `w`: his own words on its plate. */
export interface Of { readonly a: string; readonly b: string; readonly w: string }
type Answers = Readonly<Record<Deed, (x: Of) => string>>
export const ANSWERS: readonly Answers[] = [
  {
    dress: ({ a }) => `I was in a harbour once that looked like ${a}’s place does now. The soup was bad.`,
    walk: ({ a }) => `I wiped my boots before I went up ${a}’s walk today. I do not know why.`,
    painted: ({ a }) => `I have known cooks who do that with a cake. It suits ${a} better.`,
    calls: ({ a, b }) => `${b} calls, and ${a} stops eating. It must be good news.`,
    egg: () => 'An egg. I have had thousands of them in my hands. I did not dare to pick that one up.',
    plate: ({ w }) => `“${w}” I read that out in the kitchen. Nobody said anything, and then Marsh asked for the salt.`,
    page: ({ a }) => `I wrap the bread in the paper. Not in that one. ${a} is on it.`,
    film: () => 'The film people ate everything I had. They may come again.',
    class: ({ a }) => `A whole class, and every one of them wanted to know what ${a} eats. That is a good school.`,
    moved: ({ a }) => `I took ${a}’s bucket to the old place this morning. We stood there a bit, the bucket and I.`,
    home: ({ a }) => `${a} came home, and was hungry. That is all I ask of anybody.`,
  },
  {
    dress: ({ a }) => `I told ${a} that it has new wallpaper. I think it had noticed.`,
    walk: ({ a }) => `People come up ${a}’s walk and stop talking. I have never managed that.`,
    painted: ({ a }) => `I told ${a} that it looks wonderful. I would have said so before, too.`,
    calls: ({ a, b }) => `${b} calls over to ${a} all day long. I am not jealous. I only mention it.`,
    egg: ({ a }) => `I had a word with ${a}’s egg. It is a very good listener.`,
    plate: ({ a }) => `I have read ${a} its plate, twice. The second time with expression.`,
    page: ({ a }) => `I showed ${a} the paper. It ate the weather.`,
    film: ({ a }) => `They asked ${a} to look into the camera, and me to stop talking.`,
    class: ({ a }) => `A whole class at ${a}’s rail. For once I did not get a word in.`,
    moved: ({ a }) => `${a} and I had nearly finished a conversation, and then it moved.`,
    home: ({ a }) => `I asked ${a} where it had been. It will not say.`,
  },
  {
    dress: ({ a }) => `A horse takes three days to believe in a new stable. ${a} took one.`,
    walk: ({ a }) => `People walk slower on their way to ${a} now. It has noticed.`,
    painted: ({ a }) => `${a} does not know that it is another colour. It only knows that people smile.`,
    calls: ({ a, b }) => `${b} calls, and ${a} puts its head up. They have never met.`,
    egg: ({ a }) => `I have told ${a} that the egg lies warm. I would want to be told.`,
    plate: ({ w }) => `“${w}” I would have got that wrong, and longer.`,
    page: ({ a }) => `They took ${a} from its good side. It does not have another.`,
    film: ({ a }) => `They wanted ${a} to look fierce. I said that they would have to wait. They waited.`,
    class: ({ a }) => `The smallest of the class stood at the very end of the rail. That is where ${a} went.`,
    moved: ({ a }) => `${a} looks at everything twice since it moved. So do horses.`,
    home: ({ a }) => `${a} went in at its own gate as if it had only been out for milk.`,
  },
  {
    dress: ({ a }) => `${a}’s place has been changed. Nobody told me. I have drawn it in.`,
    walk: ({ a }) => `The way to ${a} takes a minute longer now. Everybody stops. I have allowed for it.`,
    painted: ({ a }) => `I had ${a}’s colour in the book. In ink.`,
    calls: ({ b }) => `${b} called at 6:10, at 6:40 and at 7:00. I was up anyway.`,
    egg: ({ a }) => `An egg, and ${a} gave no notice. I have started a new page.`,
    plate: ({ w }) => `“${w}” I have copied it out. It is the only thing in the book that is not a time.`,
    page: () => 'I was in the paper once myself. Page seven. They spelled it Mash.',
    film: () => 'Five minutes, the film people said. It is in the book how long it was.',
    class: () => 'They all went in, and they all came out. I counted them myself.',
    moved: ({ a }) => `${a} has a new address. I have told everybody who needs to know. It was only me.`,
    home: ({ a }) => `${a} is back. I have written ‘back’. It is the best word in the book.`,
  },
  {
    dress: () => 'I sit where I always sit, and it is somewhere else.',
    walk: ({ a }) => `I go round by ${a}’s walk now. It is not on my way.`,
    painted: ({ a }) => `When it gets dark ${a} is the same as before. I looked.`,
    calls: ({ b }) => `When ${b} calls, I stop too. It seems rude not to.`,
    egg: () => 'An egg. Now there are two of us who wait.',
    plate: ({ a }) => `I know ${a}’s plate by heart. I did not try to.`,
    page: ({ a }) => `I have ${a}’s page in my pocket. I do not need it. ${a} is over there.`,
    film: ({ a }) => `The film people had to wait for ${a}. They were not good at it. Toward evening they were better.`,
    class: ({ a }) => `The children were loud. Then ${a} looked at them, and then they were not.`,
    moved: () => 'I had just got the grass flat where I sit.',
    home: ({ a }) => `${a} went back to its old place by the fence. So did I.`,
  },
  {
    dress: ({ a }) => `Everybody looks at ${a}’s new ground. Nobody looks at the man with the rake.`,
    walk: ({ a }) => `I like the new walk. From there ${a} looks smaller.`,
    painted: ({ a }) => `One sees ${a} from much farther off now. I am very much in favour.`,
    calls: ({ a, b }) => `${b} calls, and ${a} and I both jump. We have that in common.`,
    egg: ({ a }) => `They let me hold ${a}’s egg for a moment. I have never stood so still.`,
    plate: ({ a }) => `When ${a} looks at me, I read its plate. I have read it very often.`,
    page: ({ a }) => `My daughter has hung up ${a}’s page. She has written my name beside it, with an arrow.`,
    film: () => 'My hand is in the film, with the bucket. They asked whether it always shakes.',
    class: () => 'A boy from the class asked whether I was scared. I said, a little. He said, me too.',
    moved: () => 'I have had to find a new tree to stand behind.',
    home: ({ a }) => `When ${a} came home I was very glad. I was glad from behind the gate.`,
  },
]

/** Nights since the player did it before it is answered: one, for each of these speaks of how it has been since; more where he has had it before his eyes again and again. */
export const SINCE = { least: 1, longer: { 2: { painted: 2 }, 4: { plate: 4, walk: 3 }, 5: { plate: 4 } } as Readonly<Partial<Record<number, Readonly<Partial<Record<Deed, number>>>>>> } as const
export const nightsSince = (who: number, deed: Deed): number => SINCE.longer[who]?.[deed] ?? SINCE.least

/** One of a sentence's first halves: whose, and which of his thread or his answers. */
type Half = readonly [who: number, line: string]
const [OKAFOR, REYES, DANA, MARSH, ABARA, LINDQVIST] = [0, 1, 2, 3, 4, 5] as const
/**
 * After the island's night, by one who lives. `answers`: he has heard one of these, or it is not said. `of`: it speaks of that one, who did not come back, and `a` was that one's animal; without it he speaks of
 * himself. `by`: only from him. `lost`: only where somebody is, or where nobody is. `lives`: only while that one does.
 */
interface After { readonly id: string; readonly says: (a: string) => string; readonly a?: true; readonly answers: readonly Half[]; readonly by?: number; readonly of?: number; readonly lost?: boolean; readonly lives?: number }
export const AFTER: readonly After[] = [
  { id: 'six', by: OKAFOR, lost: true, answers: [[OKAFOR, '9'], [OKAFOR, '2']], says: () => 'I still cook for six. The pot does not know.' },
  { id: 'plates', by: OKAFOR, lost: false, answers: [[OKAFOR, '9'], [OKAFOR, '2']], says: () => 'I cook for six, and I count the plates twice.' },
  { id: 'toast', by: OKAFOR, answers: [[OKAFOR, '7']], says: () => 'My toast was burned this morning. I ate all of it.' },
  { id: 'less', by: REYES, a: true, answers: [[REYES, '1'], [REYES, '2']], says: (a) => `I do not talk so much now. ${a} came over to see what was wrong.` },
  { id: 'again', by: REYES, answers: [[REYES, '7']], says: () => 'It did it again. Hm. I had not said a word.' },
  { id: 'girl', by: DANA, answers: [[DANA, '1']], says: () => 'A girl came for the toy. She wants me to keep it until the horn is found.' },
  { id: 'blank', by: MARSH, answers: [[MARSH, '1']], says: () => 'There is one night with nothing written in it. I know what time it was.' },
  { id: 'late', by: MARSH, answers: [[MARSH, '1']], says: () => 'Everybody was late this morning. I was glad of every one of them.' },
  { id: 'before', by: ABARA, a: true, answers: [[ABARA, '1'], [ABARA, '4']], says: (a) => `I do not wait for ${a} now. It is there before me.` },
  { id: 'cheat', by: ABARA, lives: MARSH, answers: [[ABARA, '3'], [MARSH, '5']], says: () => 'We all play in the evenings. Marsh lets me cheat.' },
  { id: 'afraid', by: LINDQVIST, answers: [[LINDQVIST, '6']], says: () => 'My daughter asked whether I had been afraid. I said yes. It was quite easy to say.' },
  { id: 'bucket', by: LINDQVIST, answers: [[LINDQVIST, '1']], says: () => 'It is only a bucket now.' },
  { id: 'soup', of: OKAFOR, answers: [[OKAFOR, '1']], says: () => 'I made the pea soup. We all ate it. Nobody said that it was wrong.' },
  { id: 'tin', of: OKAFOR, answers: [[OKAFOR, '3'], [ABARA, '2']], says: () => 'Okafor’s tin stands on the shelf. We keep the bread in it.' },
  { id: 'quiet', of: REYES, a: true, answers: [[REYES, '1'], [REYES, '2']], says: (a) => `It is quiet at ${a}’s. I have begun to tell it things.` },
  { id: 'note', of: REYES, a: true, answers: [[REYES, '7']], says: (a) => `I cannot play. I blew the low note for ${a} all the same.` },
  { id: 'toy', of: DANA, answers: [[DANA, '1']], says: () => 'Nobody has come for the toy. It sits where Dana had it.' },
  { id: 'slices', of: DANA, by: OKAFOR, answers: [[OKAFOR, '5']], says: () => 'I cut two slices this morning, and put no butter on the one. Then I stood there.' },
  { id: 'glasses', of: MARSH, answers: [[MARSH, '3'], [MARSH, '4']], says: () => 'We found the glasses. They were on the book.' },
  { id: 'write', of: MARSH, answers: [[MARSH, '1'], [MARSH, '2']], says: () => 'Somebody has to write it down. 8:00, fed. That is as far as I have got.' },
  { id: 'patience', of: ABARA, answers: [[ABARA, '1'], [MARSH, '5']], says: () => 'I have laid out Abara’s patience. It does not come out. I have not helped.' },
  { id: 'flat', of: ABARA, a: true, answers: [[ABARA, '4'], [ABARA, '9'], [ABARA, 'moved']], says: (a) => `There is a flat place in the grass by ${a}’s fence. ${a} still looks there first.` },
  { id: 'drawing', of: LINDQVIST, answers: [[LINDQVIST, '3']], says: () => 'The drawing hangs in the yard now. He is behind it, she says.' },
]
/** An after-line as it is kept: apart from the threads' numbers and the answers' names. */
export const afterId = (l: Pick<After, 'id'>): string => `after.${l.id}`

/** The next of his thread; `nights`: how many the animal he would speak of has been with him, -1 where he has none. What comes after another comes on a later `day`: the glasses are not found in the minute they are missed. */
export const nextOf = (heard: readonly Heard[], who: number, nights: number, day: number): Said | undefined =>
  THREADS[who]!.find((l) => !hasHeard(heard, who, l.id) && (!l.a || nights >= (l.nights ?? NIGHTS)) && (l.after === undefined || hasHeard(heard, who, l.after, day)))

/**
 * The next that he has to say after the night: of himself and of the others turn about. `lost`: who did not come back; `theirs`: an animal that was that one's and is here still, by its name.
 * What is said of one who is dead is said once, by whoever says it first.
 */
export function nextAfter(heard: readonly Heard[], who: number, a: boolean, lost: readonly number[], theirs: (who: number) => string | null): After | undefined {
  const can = AFTER.filter((l) => {
    if (l.of === undefined ? hasHeard(heard, who, afterId(l)) : heard.some((h) => h.line === afterId(l))) return false
    if (l.by !== undefined && l.by !== who) return false
    if (l.of !== undefined && (!lost.includes(l.of) || (l.a && theirs(l.of) === null))) return false
    if (l.of === undefined && l.a && !a) return false
    if (l.lost !== undefined && l.lost !== lost.length > 0) return false
    if (l.lives !== undefined && lost.includes(l.lives)) return false
    return l.answers.some(([by, line]) => hasHeard(heard, by, line))
  })
  const last = heard.findLast((h) => h.who === who && h.line.startsWith('after.')), own = last !== undefined && AFTER.find((l) => afterId(l) === last.line)?.of === undefined
  return (own ? can.find((l) => l.of !== undefined) : can.find((l) => l.of === undefined)) ?? can[0]
}
