/**
 * What the head nurse says of each egg she holds to the lamp (day-7, D398: at the third clutch "only the same three sentences in another order"): of what it was born with where that is so, else of what it does in there.
 * By the clutch's number alone, so that it is the same however often one looks; none comes again before ten clutches more have been laid. Words by home/door, 2026-12-27.
 */
import type { Clutch, Isle } from '../../core/areas/state.ts'
import { copiesOf, shown, type Copy, type Genes, type Trait } from '../../core/data/genes.ts'

/** A sentence to an egg, three to a clutch, for ten clutches. */
const DOES: readonly string[] = [
  'It turns its head to the light.', 'It has the hiccups.', 'It lies upside down, and seems to like it.', 'It follows my finger along the shell.', 'It has found its own foot.', 'It yawned. I did not know that they could.',
  'It has one eye open.', 'It hides behind its tail.', 'It has turned its back on us.', 'It wakes up when I say good morning.', 'It was facing the other way an hour ago.', 'It taps. I tapped back. It has stopped.',
  'It sleeps with its mouth open.', 'It lies curled up as small as it goes.', 'It stretched just now. You missed it.', 'It likes the warm side. I have turned it twice.', 'It has its tail in its mouth.', 'It breathes slowly. I catch myself doing it too.',
  'I think it heard the door.', 'It leans toward the others.', 'This is the one that rolled. I put it back.', 'It has hardly moved, and I have hardly looked away.', 'It blinked. I am nearly sure.', 'It rocks a little when somebody laughs.',
  'It is always the last to settle.', 'It seems to be listening to you.', 'It sits up straight, as far as one can in there.', 'I have warm hands, and it knows.', 'Something tickles it. Its own toes, I think.', 'It has been up since five. So have I.',
]
/** Of a thing it has, each in one clutch of ten: `on`, its last figure. */
const HAS: Readonly<Partial<Record<Copy, readonly (readonly [on: number, says: string])[]>>> = {
  small: [[2, 'There is room in there for two of it.'], [7, 'I nearly lost it in the straw.']], big: [[0, 'It has hardly room to turn round.'], [5, 'I had to raise the lamp for this one.']],
  fierce: [[1, 'It kicked as I lifted it.'], [6, 'It does not care for the lamp, and says so.']], gentle: [[3, 'Asleep. It was asleep yesterday, too.'], [8, 'It let me turn it, and sighed.']],
  high: [[4, 'It squeaks when I turn it.'], [9, 'It answers when I whistle.']], deep: [[2, 'Lay a hand on it. One feels it more than one hears it.'], [6, 'My cup rattles beside this one.']],
  lean: [[0, 'It weighs less than my lunch.'], [5, 'There is a good deal of shell round very little.']], stout: [[3, 'It fills the shell already.'], [8, 'It will want a wide door.']],
  stripes: [[1, 'One can count the stripes already.'], [9, 'The stripes came first. The rest is catching up.']], spots: [[4, 'It has its spots already. I stopped at forty.'], [7, 'One spot more than yesterday.']],
  back: [[5, 'Dark on top, as if it had pulled up a blanket.']], mask: [[0, 'It has a mask on. I have checked my pockets.']],
  crest: [[2, 'There is more on its head than there is room for.']], horns: [[2, 'There is more on its head than there is room for.']], frill: [[2, 'There is more on its head than there is room for.']], ruff: [[2, 'There is more on its head than there is room for.']],
  plates: [[2, 'It lies on its side. The plates are in its way.']], red: [[1, 'That is not the lamp. That is its throat.']], pale: [[3, 'Put the lamp out. There. It does that by itself.']],
}
/** And of its body's colour. */
const COAT: Readonly<Partial<Record<Copy, readonly [on: number, says: string]>>> = {
  rust: [6, 'The red one. It looks warm.'], moss: [7, 'Green. I took it for a leaf.'], slate: [8, 'Violet, and I think it knows.'], ochre: [9, 'As yellow as the yolk.'], ash: [4, 'So white that I looked twice whether anybody was in.'], sand: [1, 'The colour of the straw. I count them twice now.'],
}
const ROUND = 10, EACH = 3

/** The how-manieth of the island a clutch that lies there is: as many as have been laid, less those laid since. */
export function clutchNth(isle: Pick<Isle, 'areas' | 'bred'>, c: Pick<Clutch, 'days'>): number {
  return isle.bred.clutches - isle.areas.reduce((n, a) => n + (a.brood?.clutches.filter((x) => x.days < c.days).length ?? 0), 0)
}
/** One for each egg of a clutch, the `clutch`th laid; null for one she has nothing to say of. `named`: the traits he knows the words of; of any other she says nothing. */
export function eggsSay(clutch: number, eggs: readonly { readonly genes: Genes }[], named: readonly Trait[]): readonly (string | null)[] {
  const used = new Set<string>(), on = clutch % ROUND, from = on * EACH
  let next = 0
  return eggs.map(({ genes }) => {
    const body = copiesOf(genes, 'coat')[0], colour = body ? COAT[body] : undefined
    const has = named.flatMap((t) => (t === 'coat' ? (colour ? [colour] : []) : shown(genes, t).flatMap((s) => HAS[s.copy] ?? []))).find(([at, says]) => at === on && !used.has(says))?.[1]
    const says = has ?? (next < EACH ? DOES[from + next++]! : null)
    if (says) used.add(says)
    return says
  })
}
