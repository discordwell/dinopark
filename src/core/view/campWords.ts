/**
 * What the people of the evenings say when they are pressed (R432; game/areas/camps.ts): one short line, about their own evening and nothing else, another on another evening. Who they are is not said: he knows them by
 * their colours. Not a word of anything to come.
 */
import type { CampKind } from '../../contract/journey.ts'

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
/** The line of the `who`th of them on their `nth` evening. */
export const campSays = (kind: CampKind, who: number, nth: number): string => { const all = CAMP_SAYS[kind][who % CAMP_SAYS[kind].length]!; return all[nth % all.length]! }
