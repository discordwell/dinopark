/**
 * What one thing he could do is worth to him, and when it is worth doing (wants.ts). A thing is asked of the rules, as the hand asks them before the click, and never of this file: here is only how they are weighed.
 */

/** What kind of thing it is: two of one kind are the same wish with another name on it. */
export type Kind =
  | 'a new kind of animal' | 'one more of a kind' | 'an animal in a colour' | 'an animal let out of its crate' | 'an animal at half price' | 'a walk round a pen' | 'feeding' | 'a place for a pen' | 'a fence' | 'guards'
  | 'hiding works' | 'a tower' | 'the garden' | 'a look of its own' | 'a gondola' | 'a coaster' | 'a change to a ride' | 'land' | 'a hotel' | 'larger planes' | 'a riding trail' | 'a herd' | 'the net'
  | 'breeding' | 'the laboratory' | 'an order' | 'a wish' | 'a letter' | 'an offer' | 'an evening' | 'a great day' | 'leaving' | 'a sale' | 'the town'

/** How he comes to know of it. `named`: the page says it unasked, with what it brings or that it is wanted; `tile`: it stands in a tray he opens to build; `card`: on the card of a thing he has to press first; `unsaid`: nowhere. */
export type Found = 'named' | 'tile' | 'card' | 'unsaid'

export interface Thing {
  readonly kind: Kind
  /** Which one, for the list. */
  readonly says: string
  readonly priceM: number
  /** Guests a month more, once word has got round: on the island those who find a room and a seat. */
  readonly guests: number
  /** On the island: who would come if there were room. */
  readonly wish?: number
  /** $M a month more that stay with him. */
  readonly monthM: number
  /** $M once, besides its price: what a wish, a letter, an offer pays, what a sale brings. */
  readonly onceM: number
  /** Months till that money is there, or till it has happened. */
  readonly inMonths?: number
  /** It meets an open goal, or a letter that lies there, by itself. */
  readonly meets?: string
  /** Months the next escape comes sooner for it (less than nothing: later). */
  readonly sooner?: number
  /** Nothing in the numbers: it is there to be looked at. */
  readonly looks?: true
  readonly found: Found
  /** On the island: nobody would find a bed or a seat for it now. What it brings is told as if they followed, and its price has their part of a hotel or of larger planes in it. */
  readonly needs?: 'rooms' | 'seats'
  /** He has had nothing of the sort yet: a kind of animal, the first ride of its kind, the first tower, the first evening, a kind of zone. */
  readonly first?: true
  /** What it takes up that another thing would want too: squares of a zone (`zone:cell`), and words for what there is one of (`evening`, `offer`). */
  readonly takes?: readonly string[]
}

/** How things stand, to weigh one by. `left`: months he has of it, 24 where no end is known to him. */
export interface Stand {
  readonly cashM: number
  /** $M a month that stay with him now. */
  readonly monthM: number
  readonly guests: number
  readonly left: number
}

/**
 * When a person does a thing. `share`: of his guests more, under which he sees no difference: of two newcomers on the island (2027-01-02) one tried four animals, a hotel, a ride and a trail at +1 to +4 of 195, let all of
 * them lie for a month, and took a walk at +3 when nothing else was left; the same share of what a month leaves him; `months`: its price is back by then, the game's own measure for a walk round a pen; `purse`: money at once that he notices, its price taken off, as a share of a month.
 */
export interface Bar { readonly share: number; readonly months: number; readonly purse: number }
export const BAR: Bar = { share: 0.02, months: 24, purse: 0.1 }

/** Why a thing is not worth doing; `yes` where it is. */
export type Verdict = 'yes' | 'looks' | 'little' | 'loses'
/** What it leaves him by the time he has, $M, its price taken off. */
export const leavesM = (t: Thing, s: Stand, bar: Bar = BAR): number => t.onceM + t.monthM * Math.min(bar.months, s.left) - t.priceM
export function verdict(t: Thing, s: Stand, bar: Bar = BAR): Verdict {
  if (t.looks) return 'looks'
  const more = t.guests >= Math.max(0.5, bar.share * s.guests), safer = (t.sooner ?? 0) <= -2, over = leavesM(t, s, bar), month = Math.max(2, s.monthM)
  const seen = more || safer || t.meets !== undefined || t.monthM >= bar.share * month || t.onceM - t.priceM >= bar.purse * month
  if (!seen) return 'little'
  // What meets a goal is done for the goal, and a fence for its animal: neither has to bring its price back.
  return over >= 0 || safer || t.meets !== undefined ? 'yes' : 'loses'
}

/** So near each other that it does not matter which he takes: the same kind of good, for about the same price, and about as much of it. */
const NEAR = { price: 0.15, brings: 0.15 }
const about = (a: number, b: number, share: number, least: number): boolean => Math.abs(a - b) <= Math.max(least, share * Math.max(Math.abs(a), Math.abs(b)))
export const alike = (a: Thing, b: Thing, s: Stand): boolean =>
  about(a.priceM, b.priceM, NEAR.price, 0.5) && about(a.guests, b.guests, NEAR.brings, Math.max(0.5, 0.005 * s.guests)) && about(a.monthM * 12 + a.onceM, b.monthM * 12 + b.onceM, NEAR.brings, 1)
  && about(a.sooner ?? 0, b.sooner ?? 0, 0, 1) && a.meets === b.meets

/** Why he cannot have both, where he cannot: the ground, the money of this month, or that there is one of it. */
export type Against = 'ground' | 'money' | 'one'
export function against(a: Thing, b: Thing, s: Stand): Against | null {
  const both = new Set(a.takes ?? []), shared = (b.takes ?? []).filter((x) => both.has(x))
  if (shared.some((x) => !x.includes(':'))) return 'one'
  if (shared.length) return 'ground'
  return a.priceM + b.priceM > s.cashM && a.priceM >= 1 && b.priceM >= 1 ? 'money' : null
}
/** Each is the better in something he would notice: guests, money by the time he has, safety, a goal, how soon. */
export function trades(a: Thing, b: Thing, s: Stand): boolean {
  const g = Math.max(0.5, 0.01 * s.guests), m = Math.max(1, 0.05 * s.monthM), d = [a.guests - b.guests, leavesM(a, s) - leavesM(b, s), (b.sooner ?? 0) - (a.sooner ?? 0), Number(!!a.meets) - Number(!!b.meets), (b.inMonths ?? 0) - (a.inMonths ?? 0)], least = [g, m, 1, 0.5, 0.5]
  return d.some((x, i) => x > least[i]!) && d.some((x, i) => x < -least[i]!)
}
/** One thing with two sides, its price aside: it brings him something he would notice and takes something else he would notice, guests or safety. */
export const twoSided = (t: Thing, s: Stand): boolean => { const g = Math.max(0.5, 0.01 * s.guests), m = Math.max(1, 0.05 * s.monthM); return (t.guests >= g || t.onceM >= m) && ((t.sooner ?? 0) >= 2 || t.guests <= -g) }
/** Of what there is one of, an evening for this month or for the next but one, he does one: the best of them stands for all. */
export function oneOfEach(all: readonly Thing[], s: Stand): readonly Thing[] {
  const word = (t: Thing): string | undefined => t.takes?.find((x) => !x.includes(':')), best = new Map<string, Thing>()
  for (const t of all) { const w = word(t), had = w ? best.get(w) : undefined; if (w && (!had || leavesM(t, s) > leavesM(had, s))) best.set(w, t) }
  return all.filter((t) => { const w = word(t); return !w || best.get(w) === t })
}
/** What sort of new thing it is: each kind of animal, herd or zone one of its own, and of walks, towers and evenings all together one. */
export const sortOf = (t: Thing): string => (['a new kind of animal', 'a herd', 'land'].includes(t.kind) ? `${t.kind}:${t.says.split(/ in |,/)[0]}` : t.kind)
