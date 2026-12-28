import { KEY } from './keyNames.ts'

/** What is said of the front seat (R405): nothing of it is on any page before the morning after the night (core/areas/frontSeat.ts). */
export const SEAT_WORDS = {
  /** On a coaster's card, and on a gondola's. */
  train: 'Take the front seat',
  cabin: 'Ride in a cabin',
  /** While he sits down; the picture goes into the empty frame on the nurse's wall (R400), and is not spoken of where there is none yet. */
  takes: 'Space: take a picture.',
  up: 'Esc: get up.',
  /** On his feet (R444): the keys as the night's own sign has them, and how he goes back. The second is the coordinating session's, word for word, 2026-12-27. */
  get walks(): string { return `${KEY.ahead} ${KEY.left} ${KEY.back} ${KEY.right}: walk. ${KEY.run}: run.` },
  back: 'Esc: back to building.',
  /** By what carries people, and in it, while it stands. */
  get on(): string { return `${KEY.use}: get on.` },
  get off(): string { return `${KEY.use}: get off.` },
  /** The sign for it, and what is said while he looks for the place. */
  walk: 'Walk',
  where: 'Click where to stand.',
  /** When he goes, chosen while he looks for the place: the owner, 2026-12-27, "you can choose whether to visit during park hours or night hours"; and by night with his hunters in their pens or out of them. */
  hours: { park: 'In park hours', calm: 'At night', hunted: 'At night, predators loose' },
  /** One of them had him, and he is back over his plan. */
  caught: 'A predator caught you.',
  /** By night: what he does at a gondola's lever and a coaster's, on a tower's ladder, and out of a cabin along its cable; and by a cabin that waits for him with its door open. */
  get cable(): string { return `Hold ${KEY.use}: call the gondola.` },
  get brake(): string { return `Hold ${KEY.use}: start the train.` },
  get rungs(): string { return `${KEY.use} climbs.` },
  get rope(): string { return `${KEY.use}: climb along the cable.` },
  steps: 'Walk in to ride.',
  /** On a pen's card (R429), and how he goes from there. */
  lid: 'Look out of the hatch',
  shuts: 'Esc: close the hatch.',
  /** Said once by one of the men who came home with him, with a pen's card open (areas/hatchTold.ts). */
  told: 'You can look out from the hatch by its fence.',
} as const
