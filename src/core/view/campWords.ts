/**
 * What the people of the evenings say when they are pressed (R432; game/areas/camps.ts): one short line, about their own evening and nothing else, another on another evening. Who they are is not said: he knows them by
 * their colours. Not a word of anything to come.
 */
import type { CampKind, RoadKind } from '../../contract/journey.ts'

/** By kind, and of two people each their own, in the order of game/areas/camps.ts. The first is the coordinating session's, 2026-12-27. */
export const CAMP_SAYS: Readonly<Record<CampKind, readonly (readonly string[])[]>> = {
  kettle: [
    ['It wants another minute.', 'He lifts the lid to see. That is why it takes so long.', 'The red one is mine. It has always been mine.', 'We used to bring sandwiches. Now we bring the kettle.'],
    ['I only lifted the lid once.', 'She says another minute. She said that a minute ago.', 'You can hear them settling down, over there. I like that.', 'Forty years, and she still counts the sugar.'],
  ],
  gramophone: [
    ['We have the one record. It is a good one.', 'I count. She pretends that I don’t have to.', 'Mind the wire. No, there is no wire. Mind the grass.', 'One more side, and then the ferry.'],
    ['He counts out loud. Don’t tell him.', 'That was my foot. It is all right, I have another.', 'It has a scratch in it. We turn on the scratch.', 'We met at a dance. He was the one who fell over.'],
  ],
  easel: [['The moon is easy. The moon keeps still.', 'I have begun with the moon. One has to begin somewhere.', 'It is all neck, that animal. I shall need a longer sheet.', 'Not yet, please. It looks worse before it looks better.', 'I never know what to do about the legs.']],
  kite: [
    ['It’s up! Look, it’s up!', 'It pulls like a dog.', 'I’m not cold. I’m not.', 'You have to run, and then you have to not run.'],
    ['The coat is for later. It is always for later.', 'Ten more minutes. I said that at six.', 'It was in a tree on Tuesday. So was I.', 'I hold the coat. It is an important job.'],
  ],
}
/** And after the night: the first evenings each is there again, in their order, and then those of before it by turns. Nothing is said of where they were. */
export const CAMP_AGAIN: Readonly<Record<CampKind, readonly (readonly string[])[]>> = {
  kettle: [['It wants another minute. I missed saying that.', 'We brought one mug more tonight.'], ['The same kettle. It has a dent now. It sings better.', 'She counted three mugs twice.']],
  gramophone: [['It is a new record. We do not know the steps yet.', 'This one is faster. I count faster.'], ['We have another record. I miss the scratch.', 'He is learning the new one. So are my feet.']],
  easel: [['The rain did the legs. I had never known what to do about them.', 'I am leaving what the rain did. It paints better than I do.', 'There. If I touch it once more I shall spoil it.', 'A new sheet. The moon first, as always.']],
  kite: [['It’s the same kite! It came down all by itself!', 'I mended the tail. That bit is mine.'], ['It hung on the fence, and not a hole in it.', 'The coat is getting small. Don’t tell anybody.']],
}
/** The line of the `who`th of them on their `nth` evening, since the night where it has been (`after`); `told`: what is new to them, which the first of them says. */
export function campSays(kind: CampKind, who: number, nth: number, after: boolean, told?: RoadKind): string {
  if (told !== undefined && who === 0) return CAMP_TOLD[kind][told]
  const again = after ? CAMP_AGAIN[kind][who % CAMP_AGAIN[kind].length]! : [], all = CAMP_SAYS[kind][who % CAMP_SAYS[kind].length]!
  return again[nth] ?? all[(nth - again.length) % all.length]!
}
/** What he has set for them, on the first evening they have it: one of them says so, once, and nobody says whose it is. */
export const CAMP_TOLD: Readonly<Record<CampKind, Readonly<Record<RoadKind, string>>>> = {
  kettle: {
    bench: 'Somebody has put a bench there. He sat on it before I could.', lamp: 'We have a lamp! I can see what I am pouring.',
    roof: 'Now it may rain. I almost want it to.', flowers: 'There were no flowers here yesterday. He says he had nothing to do with it.',
  },
  gramophone: {
    bench: 'Two minutes. There is a bench now, and my feet have seen it.', lamp: 'She can see my feet now. I was safer in the dark.',
    roof: 'A roof. Now it is a ballroom.', flowers: 'She says they are from me. I have not said they aren’t.',
  },
  easel: {
    bench: 'It looks quite different from a bench. Better, I think.', lamp: 'With a lamp I can stay as long as the moon does.',
    roof: 'Whoever put up the roof has seen what rain does to blue.', flowers: 'No, I don’t paint flowers. I only sit closer to them.',
  },
  kite: {
    bench: 'There’s a bench! You can jump off it!', lamp: 'It’s a really tall lamp. The kite is taller.',
    roof: 'You can’t fly it under the roof. I tried.', flowers: 'I’m not in the flowers. That was the kite.',
  },
}
/** What the hand says of a thing for them. */
export const ROAD_SAYS = {
  sets: { bench: 'A bench for them', lamp: 'A lamp for them', roof: 'A small roof over them', flowers: 'Flowers beside them' } as Readonly<Record<RoadKind, string>>,
  other: 'In another colour', has: 'They have that already.', only: 'By a road there is room for a bench, a lamp, a small roof or flowers.',
  up: { bench: 'Take up the bench', lamp: 'Take up the lamp', roof: 'Take down the roof', flowers: 'Take up the flowers' } as Readonly<Record<RoadKind, string>>, nothing: 'Nothing here is yours to take up.',
} as const
/** The man who sits with them on the one evening of three mugs; `of`: whose it was, of those who did not come home. */
export const thirdSays = (of: string | null): string => (of === null ? 'They always had a mug for me.' : `This was ${of}’s mug. They say I am to have it tonight.`)

/** With the picture, once it is done: from whom, and what is written under it; `where`: the area before whose gate the easel stands. */
export const PICTURE = {
  from: 'With the post, from whoever has the easel by the road',
  says: (where: string): string => `It is done, and I have no wall. I am by the road to ${where}, most evenings.`,
} as const
