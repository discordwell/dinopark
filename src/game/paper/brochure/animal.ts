/** The animal of a pen as the printed map has it: that one and no other, in its coat, with its marks, from its side, its head to the right. */
import type { AssetName } from '../../../contract/asset-names.ts'
import type { PaperPen } from '../../../contract/paper.ts'
import type { SpeciesId } from '../../../contract/park.ts'
import { lookOf } from '../../../core/data/genes.ts'
import type { PictureOf, Pictures } from '../pictures.ts'
import { hatch, nthMark, shapeOf, stand } from './marks.ts'

export const ANIMAL: Readonly<Record<SpeciesId, AssetName>> = {
  gallimimus: 'animal.gallimimus',
  stegosaurus: 'animal.stegosaurus',
  triceratops: 'animal.triceratops',
  diplodocus: 'animal.diplodocus',
  dilophosaurus: 'animal.dilophosaurus',
  velociraptor: 'animal.velociraptor',
  tyrannosaurus: 'animal.apex',
}

export const animalOf = (p: Pick<PaperPen, 'species' | 'coat' | 'genes'>): Omit<PictureOf, 'scale'> => ({
  asset: ANIMAL[p.species], turn: 90, pitch: 0, clip: 'idle', ...(p.coat === undefined ? {} : { coat: p.coat }), ...(p.genes === undefined ? {} : { traits: lookOf(p.species, p.genes) }),
})

/**
 * 520 (playtest far-10, 2026-12-27: "Came out at Ember's, not Puddle's: the triceratops is the same picture"): the number a pen's animal has among those of its
 * kind, on the map and on its door below alike; null for the only one, and for a ground with a herd on it.
 */
export function nthOfKind(pens: readonly Pick<PaperPen, 'id' | 'kind' | 'species'>[], pen: Pick<PaperPen, 'id' | 'kind' | 'species'>): number | null {
  if (pen.kind !== 'pen') return null
  const all = pens.filter((p) => p.kind === 'pen' && p.species === pen.species).map((p) => p.id).sort((a, b) => a - b)
  return all.length < 2 ? null : all.indexOf(pen.id) + 1
}

/** Units of an enamel plate's side, and of what stands on it: as high as `high`, unless it is longer than `long` then; its head this far from the right edge, and what is too long of its tail runs out at the left. */
const PLATE = { side: 48, high: 37, long: 76, head: 1.8, inks: { over: '#ece0b8', under: '#c9a765' } } as const

/** R381: the same picture on a square of cream enamel: over a pen's door below, on its tunnel's signs and on the hall's board. Null: a hatch that comes up in no pen of his, and there the map has a hatch. */
export function drawPlate(ctx: CanvasRenderingContext2D, pictures: Pictures, pen: Pick<PaperPen, 'species' | 'coat' | 'genes'> | null, nth: number | null = null): void {
  const { side, high, long, head, inks } = PLATE
  ctx.save()
  ctx.scale(ctx.canvas.width / side, ctx.canvas.height / side)
  ctx.fillStyle = inks.over
  ctx.fillRect(0, 0, side, side)
  if (pen === null) { hatch(ctx, [side / 2, side / 2], 16); ctx.restore(); return }
  // The ground it stands on.
  const of = animalOf(pen), c = { ctx, pictures }, tall = shapeOf(c, of), wide = Math.min(long, high / tall)
  const foot = side / 2 + (wide * tall) / 2 + 1
  ctx.fillStyle = inks.under
  ctx.fillRect(0, foot - 2.2, side, side)
  stand(c, of, [Math.min(side / 2, side - head - wide / 2), foot - (wide * tall) / 2 - 1], wide, { middle: true, line: 0.9 })
  if (nth !== null) nthMark(ctx, [9.6, 9.6], nth, 8.6)
  ctx.restore()
}
