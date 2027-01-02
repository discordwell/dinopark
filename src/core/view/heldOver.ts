/**
 * Where what is in the hand is held, and what is only crossed on the way to its own card: the button with its best place, the plates with the ways to serve it, the signs on its ground. On the way there nothing on them changes,
 * neither words nor price nor what a press does, whatever ground the pointer goes over: "Build here $22.2M" for a hotel had become the next zone's "Move the security station $2.8M" under the press (a newcomer, 2027-01-02).
 * What he holds may be for that zone meanwhile, as soon as the pointer rests there, and on the card it is for the one the card was written for again. The zoo
 * and the island ask the same: the plates (wayPlates.ts), the zone it is for and the card's button (game/areas), and what stands on its marked place (game/areas/onPlace.ts).
 */
export interface Spot { readonly x: number; readonly y: number }
export interface Box { readonly left: number; readonly top: number; readonly right: number; readonly bottom: number }

/** Of each step he has made so much at the least brought him nearer, on a way that is straight or a little bent. */
const AHEAD = 0.85
/** To a place he was led to he may stray farther, for nothing else of his is meant there: so much longer than the straight way, and pixels more. */
const LED = { times: 1.15, more: 30 } as const
/** Seconds the pointer may stand on its way, and how long it stands where it has come to rest; pixels it may tremble meanwhile. */
export const STANDS = 0.8, RESTS = 0.12, STILL = 3

const far = (a: Spot, b: Spot): number => Math.sqrt((a.x - b.x) * (a.x - b.x) + (a.y - b.y) * (a.y - b.y))
/** Whether he may still be on his way from the button that led him to a place of the page. */
export const ledTo = (from: Spot, at: Spot, to: Spot): boolean => far(from, at) + far(at, to) <= far(from, to) * LED.times + LED.more
/** Whether he has gone from one place towards a box: any part of it, its corners, the middles of its sides or its own. */
export const towards = (from: Spot, at: Spot, { left, top, right, bottom }: Box): boolean => { const made = far(from, at); return made > STILL && [left, (left + right) / 2, right].some((x) => [top, (top + bottom) / 2, bottom].some((y) => far(from, { x, y }) - far(at, { x, y }) >= made * AHEAD)) }

export interface HeldOver {
  /** What is in the hand: with another thing all of it begins anew. */
  readonly of: unknown
  /** Where he held it in the open last, or took it up. */
  readonly from: Spot
  /** Where the pointer is, and since when, by the page's clock. */
  readonly at: Spot
  readonly since: number
  /** He is on his way to its card, or on it: what is said there stands. */
  readonly going: boolean
  /** The pointer has come to rest on the ground, on his way or not. */
  readonly rests: boolean
}
/** `ground`: the pointer is over the land and not over a panel; `boxes`: its card, its plates, the signs on its ground; `was`: what this gave for the last picture. Null with nothing in the hand, or while nobody knows where the pointer is. */
export function heldOver(was: HeldOver | null, of: unknown, mouse: Spot | null, ground: boolean, boxes: readonly Box[], now: number): HeldOver | null {
  const mine = was?.of === of ? was : null
  if (of === null || !mouse) return mine
  // Its own copy: who keeps one place that goes along with the mouse would have him never leave it.
  const pointer: Spot = { x: mouse.x, y: mouse.y }
  const same = mine !== null && far(mine.at, pointer) <= STILL, at = same ? mine.at : pointer, since = same ? mine.since : now, from = mine?.from ?? pointer
  // From another panel, the tray it lies in, he sets out anew.
  if (!ground) { const on = boxes.some((b) => pointer.x >= b.left && pointer.x <= b.right && pointer.y >= b.top && pointer.y <= b.bottom); return { of, from: on ? from : pointer, at, since, going: on, rests: false } }
  const going = now - since < STANDS && boxes.some((b) => towards(from, pointer, b))
  // Within a tremble he has not left the place, however slowly he sets out.
  return { of, from: going || far(from, pointer) <= STILL ? from : pointer, at, since, going, rests: now - since >= RESTS }
}
