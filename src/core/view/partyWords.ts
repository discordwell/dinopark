/**
 * What those say who write and want something else than more guests (core/areas/parties.ts, R378). Each is somebody with a voice of his own; what it would cost is said after
 * it, in plain figures, by nobody in particular. `a` and `b` are his own animals by name.
 */
import { lastDayOf, type Missing } from '../areas/parties.ts'
import type { Sets } from '../areas/setBy.ts'
import type { Friend, Party, PartyOutcome, Said } from '../areas/state.ts'
import type { AgainKey, GreatKey, HeartId, SeenHow } from '../data/areas.ts'

interface About { readonly a: string; readonly b: string; readonly day: number; readonly to: number; readonly most: number; /** A ride of his. */ readonly ride: string }
interface Voice {
  readonly from: string
  readonly says: (x: About) => string
  /** Once he has had it. */
  readonly thanks: (x: About) => string
  /** At the rail, on a day that is his. */
  readonly there?: readonly ((a: string) => string)[]
  /** How many of them stand there: as many as his letter says (day-4, D143: "all twenty-six of them", and three or four people at the rail). `small`: of those, the children. */
  readonly stand?: Heads
}
export interface Heads { readonly all: number; readonly small?: number }

const SEES: Readonly<Record<SeenHow, readonly Voice[]>> = {
  water: [
    { from: 'A painter', says: ({ a }) => `I get up for nobody. Give me one window with ${a} in it, and water, and I paint from my bed.`, thanks: ({ a }) => `${a} has kept still for me all morning, and I am still in my nightshirt.` },
    { from: 'A man who writes books', says: ({ a }) => `My last chapter is late. I can only write with water before me and ${a} beside it. One window would do.`, thanks: ({ a }) => `It is finished. ${a} is in it.` },
    { from: 'An old sea captain', says: ({ a }) => `I sleep by the water or not at all, and my wife sleeps by ${a} or not at all. One window, please.`, thanks: () => 'We both slept. It is the first time in forty years.' },
  ],
  window: [
    { from: 'A keeper who has retired', says: ({ a, b }) => `Forty years I fed them, and never once sat down to look at one. A window with ${a} and ${b} before it, and I shall sit.`, thanks: ({ a, b }) => `So that is what ${a} and ${b} do all day.` },
    { from: 'Two sisters', says: ({ a, b }) => `She wants to wake up to ${a}, I want ${b}, and we have booked one room.`, thanks: () => 'We have not quarrelled once. It is very dull.' },
    { from: 'A judge', says: ({ a, b }) => `I am to say which is the finer of the two, ${a} or ${b}. I should like to do it from one chair, by one window.`, thanks: () => 'I find for both of them.' },
  ],
  rail: [
    { from: 'A photographer', says: ({ a, b }) => `The calendar wants ${a} and ${b}, and I own one lens. Could they stand so near that I see both from one rail?`, thanks: () => 'Both of them in one frame, and neither of them blinked.' },
    { from: 'Class 5a', says: ({ a, b }) => `Half of us have drawn ${a}, and half of us ${b}. We have one hour, and one teacher. Both from one rail, please.`, thanks: () => 'Forty drawings, and nobody cried.' },
    { from: 'A man from the radio', says: ({ a, b }) => `I tell people who cannot see what is before me. I want ${a} and ${b} in one breath, from one rail.`, thanks: () => 'I ran out of words. They kept it in.' },
  ],
  loop: [
    { from: 'A riding school', says: ({ a }) => `Our girls can ride past anything, they say. They have not ridden past ${a}. Does your loop go by there?`, thanks: ({ a }) => `They rode past ${a} eleven times. We have told their mothers it was twice.` },
    { from: 'A man of eighty', says: ({ a }) => `I have seen ${a} from a rail. Before I am too stiff for a saddle I should like to ride by.`, thanks: ({ a }) => `${a} looked up at me. I am eighty-one tomorrow, and I shall come again.` },
    { from: 'A tailor of riding coats', says: ({ a }) => `I have cut a coat in the colours of ${a}. It has to be seen going past ${a} on the riding loop, or nobody will understand it.`, thanks: ({ a }) => `Nobody could tell where the coat ended and ${a} began.` },
  ],
}
const RAIL: readonly Voice[] = [
  { from: 'A sculptor', says: ({ a, day }) => `${a} will not hold still with people about. I need the rail to myself, all of day ${day}.`, thanks: ({ a }) => `${a} stood for six hours. I shall need more clay.`, there: [(a) => `Chin up, ${a}. No, your other left.`, () => 'Nobody breathe.'], stand: { all: 1 } },
  { from: 'A string quartet', says: ({ a, day }) => `We have written something for ${a}, and ${a} should hear it before anybody else does. Day ${day}, and nobody besides us at the rail.`, thanks: ({ a }) => `${a} stayed to the end. That is more than most do.`, stand: { all: 4 }, there: [(a) => `Softer. ${a} is listening.`, () => 'From the top, please.'] },
  { from: 'A father', says: ({ a, day }) => `My son has asked for one thing three birthdays running: ${a}, and nobody in front of him. He is ten on day ${day}.`, thanks: () => 'He did not say a word all day. Thank you.', stand: { all: 2, small: 1 }, there: [(a) => `${a} looked at me!`, () => 'Can we stay till it is dark?'] },
  { from: 'A house that makes coats', says: ({ a, day }) => `Twelve coats, one afternoon, and ${a} behind them. We need the whole rail on day ${day}.`, thanks: ({ a }) => `${a} has eaten one of the coats. We are naming the others after you.`, stand: { all: 13 }, there: [(a) => `Stand nearer to ${a}. Nearer. It is only a coat.`, () => 'Lovely. Next coat!'] },
]
const QUIET: readonly Voice[] = [
  { from: 'The bird counters', says: ({ most, day, to }) => `There is a bird here that nobody has heard for thirty years. We need quiet to hear it: no more than ${most} guests on the island on days ${day} and ${to}.`, thanks: () => 'We heard it. Twice. One of us wept.' },
  { from: 'Somebody whose face you know', says: ({ most, day, to }) => `I have not been alone on a beach in eleven years. No more than ${most} people on days ${day} and ${to}, and none of them with a camera.`, thanks: () => 'Nobody asked me for anything. I shall tell no one where I was.' },
  { from: 'Thirty bad sleepers', says: ({ most, day, to }) => `We have not slept since spring, and we hear that your island has no traffic. No more than ${most} others with us on days ${day} and ${to}.`, thanks: () => 'We are told that we slept through lunch. Both of them.' },
]
/**
 * Letters that remember him (R395), by data/areas.ts AGAIN and GREAT: those whose wish he has met write once more about the same animal, and know what came of the first; and the
 * three great houses. Each asks for something he sets with his own hands. Some of them come and stand there when it is done.
 */
const AGAIN_SAYS: Readonly<Record<AgainKey, Omit<Voice, 'from'>>> = {
  'water:0': { says: ({ a }) => `The picture of ${a} is sold, and so is my bed. For the next one I want flowers round ${a}, eight beds of them, and I shall get up for it.`, thanks: () => 'I got up. Tell nobody.', stand: { all: 1 }, there: [() => 'So this is the morning.'] },
  'water:1': { says: ({ a }) => `The book is out, and they write that I made ${a} up. A statue of ${a} by its own rail, and I send every one of them to you.`, thanks: () => 'They have seen both. Now they say that I was too modest.' },
  'water:2': { says: ({ a }) => `My wife sleeps so well by ${a} that she will not get up. I should like a bench out there while I wait, and one for my feet.`, thanks: ({ a }) => `I sat down by ${a} on Tuesday. What day is it?`, stand: { all: 1 }, there: [(a) => `Steady as she goes, ${a}.`] },
  'window:0': { says: ({ a }) => `I sat and looked at ${a} for a week, as I said I would. It has an itch. Forty years, and nobody ever asked me. Give it a post.`, thanks: ({ a }) => `${a} leaned on it and shut both eyes. So did I.`, stand: { all: 1 }, there: [() => 'Left a bit. There.'] },
  'window:1': { says: ({ a }) => `She says that nobody could cut ${a} out of a bush. I say that three would do it, if one stood them by the pen. We have a week’s wages on it.`, thanks: () => 'I have won. She says that it was the light.', stand: { all: 2 }, there: [() => 'That one has your nose.', () => 'It has not.'] },
  'window:2': { says: ({ a }) => `I found for both of them, and ${a} has appealed. Put up a statue of ${a} by its rail, and I think that the matter can be closed.`, thanks: () => 'The appeal is withdrawn.' },
  'rail:0': { says: ({ a }) => `The calendar is sold out. It is always ${a} that hangs open, even in May. For next year I want trees about ${a}: six of them.`, thanks: ({ a }) => `${a} is March now. And April.`, stand: { all: 1 }, there: [(a) => `Chin down, ${a}. Lovely.`] },
  'rail:1': { says: ({ a }) => `Miss says that each of us may name a flower after ${a}. That is forty flowers, and we have nowhere to put them. Six beds, please, near ${a}.`, thanks: ({ a }) => `They are all called ${a}. It makes the watering quite simple.`, stand: { all: 41, small: 40 }, there: [(a) => `Mine is called ${a}!`, (a) => `Mine is called ${a} as well!`] },
  'rail:2': { says: ({ a }) => `They write that they could hear ${a} breathe, and what was missing was water. Is there a fountain you could put by ${a}?`, thanks: () => 'Nobody has turned it off since. They tell me that they only listen.', stand: { all: 1 }, there: [() => 'Hush. We are on the air.'] },
  'loop:0': { says: ({ a }) => `Our girls have won a cup. They say it was ${a} who taught them to sit still, and they want to walk in to ${a} under an arch.`, thanks: () => 'They went under it four times, and once backwards.', stand: { all: 12, small: 11 }, there: [(a) => `Three cheers for ${a}!`] },
  'loop:1': { says: ({ a }) => `I said that I would come again, and I have brought my brother. He is eighty-three. Two benches by ${a}, please: one of them is for his hat.`, thanks: () => 'He has not said a word since. At home he never stops.', stand: { all: 2 }, there: [() => 'Well?', () => 'Hm.'] },
  'loop:2': { says: ({ a }) => `Forty coats in the colours of ${a}, gone in a week. If there were a stall beside ${a}, I could stop running after people.`, thanks: () => 'Sold out by noon. One of them went to a gentleman who had come about the drains.' },
  'day:0': { says: ({ a }) => `The clay is dry, and it is ${a} to the life, but for one foot. A statue of ${a} should stand where ${a} can see it. I want to know what it thinks.`, thanks: ({ a }) => `${a} looked at it for an hour, and then at me. I have been forgiven the foot.`, stand: { all: 1 }, there: [() => 'It is only the one foot.'] },
  'day:1': { says: ({ a }) => `We have a second piece for ${a}. It is a nocturne. Four lamps round ${a}, please, or we cannot read it.`, thanks: ({ a }) => `${a} fell asleep in the right place.`, stand: { all: 4 }, there: [() => 'And softer still.'] },
  'day:2': { says: ({ a }) => `My son asks every night whether ${a} has anywhere to stand when it rains. If there were a tree in there for shade, we could all go to bed.`, thanks: () => 'I have told him. Now he wants to know what the tree is called.', stand: { all: 2, small: 1 }, there: [(a) => `It is under it! ${a} is under it!`] },
  'day:3': { says: ({ a }) => `Everybody wants the coat that ${a} took a bite out of. We need ${a} before a painted wall this time, four pieces of it, and nothing within its reach.`, thanks: ({ a }) => `${a} has eaten the label. We are leaving it so.`, stand: { all: 9 }, there: [() => 'Who left the hat there?'] },
  'quiet:0': { says: ({ a }) => `It has come back, and this time there are two of them. They sit on ${a}. Six trees by ${a}, and they may stay for good.`, thanks: () => 'Three eggs. We are none of us fit to speak.', stand: { all: 5 }, there: [() => 'Ssh. Up there.'] },
}
const GREAT_SAYS: Readonly<Record<GreatKey, Voice>> = {
  television: { from: 'The television people', says: ({ a }) => `We go out live at dusk, and all they see at home is a dark field that breathes. Five lamps round ${a}, please, so that they can see who it is.`, thanks: ({ a }) => `Nine million people watched ${a} go to sleep. Nobody changed the channel.`, stand: { all: 7 }, there: [(a) => `And behind me, ladies and gentlemen: ${a}.`, () => 'Are we on? We are on.'] },
  airline: { from: 'The airline', says: ({ a }) => `They all ask our pilots which one is ${a}, and our pilots guess. Stand a statue of ${a} by the hall where they get off, and nobody need ask.`, thanks: ({ a }) => `They know ${a} now before they know where their bags are. We have painted the tail of the plane to match.` },
  cruise: { from: 'The cruise line', says: ({ a, ride }) => `Eleven of our passengers rode ${ride}, and have talked of nothing else. But it goes past everybody except ${a}. Would you have a ride that does?`, thanks: ({ a }) => `They waved to ${a} all the way round, and have missed the boat. We are sending it back for them.`, stand: { all: 11 }, there: [(a) => `Again! We did not see ${a} from the left.`, () => 'Was that our ship?'] },
}
/** Who wrote first, by the same key. */
function firstOf(key: AgainKey): Voice {
  const [how, i] = key.split(':') as [SeenHow | 'day' | 'quiet', string]
  return (how === 'day' ? RAIL : how === 'quiet' ? QUIET : SEES[how])[Number(i)]!
}
const saidBy = (said: Said): Voice => { const [what, ...key] = said.split(':'); return what === 'great' ? GREAT_SAYS[key[0] as GreatKey] : { from: firstOf(key.join(':') as AgainKey).from, ...AGAIN_SAYS[key.join(':') as AgainKey] } }

/**
 * Those he met in the zoo's last year (runWords.ts OFFER_SAYS) and who have turned up here since (givenWords.ts), about the animal they came for: its rail for a day, and what
 * they want to see (data/areas.ts FRIEND_SEES). By who asked first of his kind, and who after.
 */
interface Friends { readonly from: string; readonly rail: Omit<Voice, 'from'>; readonly sees: Partial<Readonly<Record<SeenHow, Omit<Voice, 'from'>>>> }
const FRIENDS: Partial<Readonly<Record<Friend['kind'], readonly Friends[]>>> = {
  sign: [{
    from: 'The two from the engagement',
    rail: { says: ({ a, day }) => `We said yes at ${a}’s rail, and on day ${day} it is a year. We would like to stand there again, and nobody looking on but ${a}.`, thanks: ({ a }) => `We said it all over again. ${a} was sick on the flowers. It was perfect.`, stand: { all: 2 }, there: [(a) => `Do you still, with ${a} looking?`, () => 'I do. Still.'] },
    sees: {
      water: { says: ({ a }) => `Our room looks out on a wall. One with ${a} in its window, and water, and we stay a second week.`, thanks: ({ a }) => `We have not been to breakfast yet. ${a} has.` },
      window: { says: ({ a, b }) => `I would like to wake up to ${a}. He would like to wake up to ${b}. We are newly married, and ask for one window.`, thanks: () => 'We take turns with the side of the bed.' },
    },
  }],
  film: [
    { from: 'The film crew', rail: { says: ({ a, day }) => `The second part is written, and ${a} has the lead again. We need the rail to ourselves, all of day ${day}.`, thanks: ({ a }) => `${a} did it in one take. The actors needed nine.`, stand: { all: 9 }, there: [(a) => `Quiet, please! ${a} is working.`, () => 'And again, with teeth.'] }, sees: { rail: { says: ({ a, b }) => `There is a love scene: ${a} and ${b}. We have to have both from one rail.`, thanks: ({ a }) => `${a} walked off halfway. We kept it. It is truer.` } } },
    { from: 'The band with the record', rail: { says: ({ a, day }) => `We want ${a} on the next cover too. The whole rail, all of day ${day}.`, thanks: ({ a }) => `${a} is in front this time. We stand behind.`, stand: { all: 4 }, there: [(a) => `Nobody move. ${a} is looking at the singer.`, () => 'One more for the cover!'] }, sees: { loop: { says: ({ a }) => `For the film of the song we ride past ${a}, all four of us, playing. Does the loop go by there?`, thanks: () => 'The drummer fell off twice. It is in the film.' } } },
  ],
  museum: [{ from: 'The town museum', rail: { says: ({ a, day }) => `Our sculptor cast ${a} in gold and has never seen it move. May he have the rail to himself, all of day ${day}?`, thanks: ({ a }) => `He says that he got the tail of ${a} wrong, and he is very happy.`, stand: { all: 1 }, there: [(a) => `The tail, ${a}. Would you lift the tail?`, () => 'So that is how it goes.'] }, sees: {} }],
  class: [
    { from: 'Class 3b', rail: { says: ({ a, day }) => `We have told everybody at home about ${a}, and our parents have collected. All twenty-six of us at the rail on day ${day}, and nobody tall in front.`, thanks: ({ a }) => `Twenty-six new drawings of ${a}. One of them is for you.`, stand: { all: 27, small: 26 }, there: [(a) => `Miss! ${a} knows me!`, () => 'I need more green.'] }, sees: {
      rail: { says: ({ a, b }) => `Half of us draw ${a} and half of us draw ${b} now, and Miss cannot be in two places. Both from one rail, please.`, thanks: ({ a, b }) => `Now we have all drawn both. ${b} is harder than ${a}.` },
      loop: { says: ({ a }) => `We have drawn ${a} from the front every Friday for a year. Miss says that we may do it from a saddle. Does the loop go past?`, thanks: ({ a }) => `${a} looks quite different from up there. The drawings are a bit shaky.` },
    } },
    { from: 'The old couple with their chairs', rail: { says: ({ a, day }) => `We are sixty years married on day ${day}. We would like to spend it with ${a}, the two of us, and nobody else at the rail.`, thanks: ({ a }) => `We said nothing all day, and neither did ${a}. That is how one gets to sixty.`, stand: { all: 2 }, there: [(a) => `Good morning, ${a}. It is only us.`, () => 'Have you got the sandwiches?'] }, sees: {
      water: { says: ({ a }) => `The walk to ${a} is longer than it was. If we had ${a} in the window, and a bit of water, we would not have to go out at all.`, thanks: ({ a }) => `We put our chairs by the window. ${a} came over to look.` },
      window: { says: ({ a, b }) => `She wants to sit with ${a} and I have grown fond of ${b}. After sixty years we would rather not sit in two places.`, thanks: () => 'One window, two chairs. You are very kind.' },
    } },
  ],
  camp: [
    { from: 'The forty with their tents', rail: { says: ({ a, day }) => `We have a new song for ${a}. It wants forty voices, and nobody talking. The rail, all of day ${day}?`, thanks: ({ a }) => `${a} came in on the last verse. Nobody had taught it that.`, stand: { all: 40 }, there: [(a) => `It knows our song! ${a} knows it!`, () => 'All together now.'] }, sees: {
      loop: { says: ({ a }) => `We have sung to ${a} standing, and sitting. We should like to do it riding by. Would your loop pass there?`, thanks: () => 'Forty riders, one song, and nobody in time. We loved it.' },
      rail: { says: ({ a, b }) => `${a} likes to be sung to. We think that ${b} would as well. Could one rail do for both of them?`, thanks: ({ b }) => `${b} prefers the slow ones.` },
    } },
    { from: 'The choir', rail: { says: ({ a, day }) => `Nobody listens as ${a} does. We make our record on day ${day}, at that rail, and nobody may cough.`, thanks: ({ a }) => `You can hear ${a} breathe between the verses. We left it in.`, stand: { all: 16 }, there: [(a) => `Shall we, for ${a}?`, () => 'Sopranos, not so near the fence.'] }, sees: { water: { says: ({ a }) => `We practise in bed. A window with ${a} in it, and water, does more for the voice than honey.`, thanks: ({ a }) => `${a} came to the window at every high note.` } } },
  ],
}
function voiceOf(p: Pick<Party, 'kind' | 'nth' | 'how' | 'friend' | 'said'>): Voice {
  if (p.said) return saidBy(p.said)
  const met = p.friend && FRIENDS[p.friend.kind], one = met && met[Math.min(p.friend!.nth, met.length - 1)]!, said = one && (p.kind === 'rail' ? one.rail : p.how && one.sees[p.how])
  if (one && said) return { from: one.from, ...said }
  const all = p.kind === 'sees' ? SEES[p.how!] : p.kind === 'rail' ? RAIL : QUIET
  return all[p.nth % all.length]!
}
const about = (p: Party, names: readonly string[]): About => ({ a: names[0] ?? '', b: names[1] ?? '', day: p.by, to: lastDayOf(p), most: p.most ?? 0, ride: p.ride ?? '' })
export const PARTY_FROM = (p: Pick<Party, 'kind' | 'nth' | 'how' | 'friend' | 'said'>): string => voiceOf(p).from
export const PARTY_SAYS = (p: Party, names: readonly string[]): string => voiceOf(p).says(about(p, names))
export const PARTY_THANKS = (p: Party, names: readonly string[]): string => voiceOf(p).thanks(about(p, names))
/**
 * What of it is no money and can be seen (R419), said before the money: the plane's tail, a film of it at dusk, those who come and stand there, or a picture that he keeps. Null where a day of
 * his is paid for: he had that himself.
 */
export type Gives = 'tail' | 'film' | 'come' | 'print'
export function givesOf(p: Pick<Party, 'kind' | 'nth' | 'how' | 'friend' | 'said'>): Gives | null {
  if (p.said === 'great:airline') return 'tail'
  if (p.said === 'great:television') return 'film'
  return p.kind === 'sees' ? 'print' : p.kind === 'sets' ? (voiceOf(p).stand ? 'come' : 'print') : null
}
const THE = (from: string): string => from.replace(/^An? /, 'The ')
const NUMBER = ['', '', 'Both', 'All three', 'All four', 'All five', 'All six', 'All seven', 'All eight', 'All nine']
export function PARTY_GIVES(p: Pick<Party, 'kind' | 'nth' | 'how' | 'friend' | 'said'>, names: readonly string[]): string | null {
  const a = names[0] ?? '', { from, stand } = voiceOf(p)
  switch (givesOf(p)) {
    case 'tail': return `The tail of their plane in ${a}’s colours`
    case 'film': return `A film of ${a}, that night`
    case 'come': return stand!.all === 1 ? `${THE(from)} comes to look` : `${NUMBER[stand!.all] ?? `All ${stand!.all}`} of them come to look`
    case 'print': return `A picture of ${names[1] ? `${a} and ${names[1]}` : a}, to keep`
    default: return null
  }
}
export const PRINT_HANGS = 'It hangs on your wall.'
/** Under the picture he is given, and on his wall. */
export const PRINT_SAYS = (from: string, names: readonly string[], day: number): string => `${names.filter(Boolean).join(' and ')}, day ${day}. From ${low(from).replace(/^an? /, 'the ')}`
/**
 * What is only so once it is dark is said at nightfall, and in its place comes what is so now: nine million people had watched Wren go to sleep at a quarter past three, with the clock
 * standing still (day-3b, D328). Its money comes at once.
 */
export const TILL_DUSK = (said: PartyOutcome['said']): string | null => (said === 'great:television' ? 'That will do. We go out live at dusk.' : null)
/** At the nightfall of a day: who says it then, of those who were served on it. `day`: as the island counts them, from one. */
export const DUSK_THANKS = (parties: readonly PartyOutcome[], day: number, name: (who: number) => string): readonly { readonly from: string; readonly text: string; /** The animal it is about, by its number among the kin. */ readonly who: number }[] =>
  parties.filter((p) => p.how === 'met' && p.day === day && TILL_DUSK(p.said) !== null && p.who.length > 0).map((p) => { const v = saidBy(p.said as Said); return { from: v.from, who: p.who[0]!, text: v.thanks({ a: name(p.who[0]!), b: '', day, to: day, most: 0, ride: '' }) } })
/** Of those who have a rail for a day, how many stand at it. */
export const PARTY_STANDS = (p: Party): Heads => voiceOf(p).stand ?? { all: 6 }
/** And of those who have turned up for an animal he gave them once, on the day their letter says that they are here. */
export const FRIENDS_STAND = (g: Friend): Heads | null => { const met = FRIENDS[g.kind], one = met?.[Math.min(g.nth, met.length - 1)]; return g.kind === 'sign' || g.kind === 'class' || g.kind === 'camp' ? one?.rail.stand ?? null : null }
export const PARTY_THERE = (p: Party): readonly ((a: string) => string)[] => voiceOf(p).there ?? []
/** Those who come to look at what he set for them, for a day or two after: how many stand there, and what is heard of them. */
export function CAME_TO_SEE(said: PartyOutcome['said']): { readonly heads: Heads; readonly there: readonly ((a: string) => string)[] } | null {
  const v = said && (said.startsWith('again:') || said.startsWith('great:')) ? saidBy(said as Said) : null
  return v?.stand ? { heads: v.stand, there: v.there ?? [] } : null
}
/** The cruise line's, who have missed the boat, as it has come back for them (D399). */
export const THE_SHIP = 'There it is! Wait for us!'

/** So many of a thing, as a sentence has them, in the words of the garden's list. */
const THINGS: Readonly<Record<Sets['piece'], readonly [string, string]>> = {
  flowers: ['bed of flowers', 'beds of flowers'], hedge: ['hedge', 'hedges'], trees: ['tree', 'trees'], bench: ['bench', 'benches'], lamp: ['lamp', 'lamps'], swing: ['swing', 'swings'], seesaw: ['see-saw', 'see-saws'], sandpit: ['sandpit', 'sandpits'], wall: ['piece of wall', 'pieces of wall'], stall: ['stall', 'stalls'], fountain: ['fountain', 'fountains'],
  arch: ['arch over a walk', 'arches over a walk'], topiary: ['bush of the topiary', 'bushes of the topiary'], statue: ['statue', 'statues'], roof: ['roof', 'roofs'], rack: ['rack', 'racks'], pool: ['pool', 'pools'], shade: ['shade tree', 'shade trees'], post: ['post to scratch on', 'posts to scratch on'], stone: ['stone', 'stones'], ride: ['ride', 'rides'],
}
const COUNT = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten']
const thingsOf = (s: Sets): string => (s.n === 1 ? `${/^[aeiou]/.test(THINGS[s.piece][0]) ? 'an' : 'a'} ${THINGS[s.piece][0]}` : `${COUNT[s.n] ?? s.n} ${THINGS[s.piece][1]}`)
/** Where it has to stand to count. */
const whereOf = (s: Sets, a: string): string => { const of = s.piece === 'statue' ? `of ${a} ` : ''; return s.at === 'landing' ? `${of}near the arrivals hall` : inPen(s) ? `for ${a}` : of ? `${of}by its pen` : `by ${a}’s pen` }
const inPen = (s: Sets): boolean => s.piece === 'shade' || s.piece === 'post'

const sum = (m: number): string => `$${m < 10 ? m.toFixed(1) : Math.round(m)}M`
/** Within a sentence. */
const low = (from: string): string => `${from.charAt(0).toLowerCase()}${from.slice(1)}`

/** The letter that counts guests, where a day asked for falls on its own: whose it is, how many, by which night. */
export interface Counts { readonly from: string; readonly ask: number; readonly by: number }
/** What it costs him, in plain figures. */
export function PARTY_COSTS(p: Party, letter: Counts | null): string {
  const guests = `${p.fewer} ${p.fewer === 1 ? 'guest' : 'guests'}`
  // Where two are to be seen together, a statue of the one will stand in for it (parties.ts statueFor).
  const statue = p.who.length > 1 ? ` If you would rather move neither, a statue of the one ${p.how === 'rail' ? 'near the rail of the other' : 'before a window that has the other in it'} will do, for half of it.` : ''
  switch (p.kind) {
    case 'sets': return p.sets!.piece === 'ride' ? `Any ride that goes past it will do. Its pen moved beside one is about ${sum(p.costM)}, or a ride is drawn past it.`
      : `${inPen(p.sets!) ? 'Inside its fence, from the garden’s list.' : p.sets!.at === 'landing' ? 'Anywhere near the arrivals hall.' : 'Anywhere within a square and a half of its fence.'} ${p.costM < 0.05 ? 'It costs nothing.' : `About ${sum(p.costM)}.`}`
    case 'sees': return p.how === 'rail' ? `They stand too far apart now. One of them moved beside the other is about ${sum(p.costM)}.${statue}`
      : p.how === 'loop' ? `The loop does not go by there now. The pen moved beside it is about ${sum(p.costM)}, or the loop is drawn anew.`
      : `No window has that now. ${p.way === 'animal' ? 'An animal moved before one' : p.way === 'resort' ? 'A resort moved to where it would' : 'A resort built where it would'} is about ${sum(p.costM)}.${statue}`
    case 'rail': return `${p.fewer} fewer ${p.fewer === 1 ? 'guest' : 'guests'} would come that day, about ${sum(p.costM)} less.${letter?.by === p.by ? ` And it is the last day of ${low(letter.from)}: ${letter.ask} guests by that night.` : ''}`
    case 'quiet': return `The night plane takes ${guests} home: about ${sum(p.costM)} less in the two days.${letter && letter.by <= lastDayOf(p) ? ` ${letter.from}: ${letter.ask} guests by day ${letter.by}. Have them here before day ${p.by}, or it is one or the other.` : ''}`
  }
}
/** Yes and no to one who asks for a day. */
export const PARTY_YES = (p: Party): string => `${p.kind === 'quiet' ? 'Keep it quiet' : `Day ${p.by} is theirs`} +${sum(p.paysM)}`
export const PARTY_NO = (p: Party): string => (p.kind === 'quiet' ? 'We stay open' : 'Not on that day')
/** Its row among what is asked for. */
export function PARTY_SHORT(p: Party, names: readonly string[], today: number): string {
  const [a, b] = names
  switch (p.kind) {
    case 'sets': return p.sets!.piece === 'ride' ? `A ride that goes past ${a}, by day ${p.by}` : `${thingsOf(p.sets!).replace(/^./, (c) => c.toUpperCase())} ${whereOf(p.sets!, a!)}, by day ${p.by}`
    case 'sees': return `${p.how === 'water' ? `${a} and water, out of one window` : p.how === 'window' ? `${a} and ${b}, out of one window` : p.how === 'loop' ? `The riding loop past ${a}` : `${a} and ${b}, seen from one rail`}, by day ${p.by}`
    case 'rail': return today === p.by ? `${a}’s rail is theirs today` : `${a}’s rail is theirs on day ${p.by}`
    case 'quiet': return today < p.by ? `No more than ${p.most} guests on days ${p.by} and ${lastDayOf(p)}` : `No more than ${p.most} guests till ${today === lastDayOf(p) ? 'tonight' : 'tomorrow night'}`
  }
}
/** Where they had no thanks to say. */
export const PARTY_ENDS = {
  /** `why`: what was still missing, in the words its row had (day-7, D370: "Never told why not"). */
  missed: (from: string, why: string): string => `${from} waited till tonight, and has gone home without it.${why && ` ${why}.`}`,
  gone: (from: string, a: string): string => `${from} had the rail, and ${a} was not there. Nothing is paid for that.`,
} as const
/** The assistant, once for each who writes, as one of the things it is about comes to hand where it would do. */
export const PARTY_GROUND = (from: string): string => `On the violet ground ${low(from)} would have it. What else it does there the hand says, as always.`
/** In the hand, of the one they have written about, by the place it is held over; and where no ground here would do (day-4, D138: "the hover never said if it would do"). */
export const PARTY_HAND = {
  does: (from: string): string => `${from} would have it so`,
  not: (from: string): string => `Not as ${low(from)} wants it: on the violet it is`,
  none: (from: string): string => `No ground here is as ${low(from)} wants it`,
} as const
/** With one of the things somebody asks for in the hand: how many there would be with it; and where it does not count, where it would. */
export const PARTY_COUNTS = (p: Party, has: number): string => (p.sets!.n === 1 ? `${PARTY_FROM(p)} would have it so: +${sum(p.paysM)}` : `For ${low(PARTY_FROM(p))}: ${Math.min(has, p.sets!.n)} of ${p.sets!.n}`)
export const PARTY_VIOLET = (p: Party): string => `Not for ${low(PARTY_FROM(p))} there: on the violet it counts`
/** With one in the hand that would not count anywhere he looks now: it is asked for in another part of the island (`where`: "the landing"), or it is of somebody else (D317). */
export const PARTY_ELSEWHERE = (p: Party, a: string, where: string): string => `For ${low(PARTY_FROM(p))} it has to stand ${p.sets!.at === 'landing' ? 'near the arrivals hall' : `by ${a}’s pen`}, at ${where}`
export const PARTY_OF_OTHER = (p: Party, a: string): string => `${PARTY_FROM(p)} asked for one of ${a}`
/** While a loop or a ride is drawn that does not go by yet. */
export const PARTY_PAST = (from: string, a: string): string => `${from} would have it go past ${a}`
/** In its row: what is still missing (day-4, D151: "the two stand side by side and nothing happens, do not know what is missing"). `name`: by its number among the kin; `area`: the heart's name. */
export function PARTY_MISSING(m: Missing, name: (who: number) => string, area: (id: HeartId) => string): string {
  switch (m.what) {
    case 'crate': return `${name(m.who)} is in no pen yet`
    case 'loose': return `${name(m.who)} runs free: this wants it in a pen`
    case 'apart': return `${name(m.who)} is in ${area(m.area)}`
    case 'far': return `Their rails are ${m.squares} squares apart: ${m.most} at most`
    case 'window': return m.wants === 'water' ? `A window has ${name(m.has!)} in it, and no water` : m.has === null ? `No window has ${name(m.wants)} in it` : `A window has ${name(m.has)} in it, not ${name(m.wants)}`
    case 'loop': return `The loop does not go by ${name(m.who)}`
    case 'sets': return m.n === 1 ? '' : `${m.has} of ${m.n} so far`
  }
}
/** And of a statue that stands there for one of the two and does not do yet (day-7, D359: "his card says nothing about whether it does"). */
export const PARTY_STATUE = (s: { readonly of: number; readonly by: number; readonly squares: number | null; readonly most: number }, name: (who: number) => string): string =>
  (s.squares === null ? `No window has ${name(s.by)} and ${name(s.of)}’s statue in it` : `${name(s.of)}’s statue is ${s.squares} squares from ${name(s.by)}’s rail: ${s.most} at most`)
/** On its card while its rail is somebody's. */
export const PARTY_HAS = (from: string): string => `${from} has the rail today, and nobody else.`
/** On the strip while the island is quiet. */
export const PARTY_QUIET = (from: string, most: number, wants: number): string => `${most} guests at the most, for ${low(from)}: ${wants} want to come`
