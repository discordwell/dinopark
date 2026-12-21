/**
 * Round fifteen (05 sections 1 and 10): the brass row, the rifle's rounds as cartridges under the sight, the only
 * ammunition display. One place a round the rifle holds, filled with brass while the round is in it; a spent round
 * leaves its place empty. Twelve to a row in groups of three, so a full rifle of 05 counts at a glance as four threes and
 * today's 24 stand as two rows. Drawn in the night print's pixels (BRASS), so the shapes stay whole at 320 x 180.
 */
import { BRASS } from '../../core/data/look.ts'
import { GUN_MARK, gunMark, pistolRound, rifleRound } from '../../assets/looks/brochure/brass.ts'

export interface BrassRow {
  /** SVG markup in print pixels, its viewBox `width` by `height`. */
  readonly svg: string
  readonly width: number
  readonly height: number
}

/** The places of a rifle holding `max`, in print pixels from the plate's top left: the round in each first. */
export function brassPlaces(max: number): { x: number; y: number }[] {
  const { perRow, group, width, height, gap, groupGap, rowGap, pad } = BRASS
  return Array.from({ length: max }, (_, i) => {
    const col = i % perRow
    const row = Math.floor(i / perRow)
    return { x: pad + col * (width + gap) + Math.floor(col / group) * (groupGap - gap), y: pad + row * (height + rowGap) }
  })
}

/**
 * The row for `rounds` in a rifle holding `max`; `dry`: the empty places ring red (a dry trigger). Null with no rifle.
 * Round sixteen (the kit's night core, "Window"): each place is the kit's own rifleRound, pointed brass for a round in
 * the rifle and a hollow spent case for a round gone, recorded from its canvas strokes into the row's SVG; a dry
 * trigger reddens the spent cases' outlines.
 */
/**
 * Look round twenty-nine (art/checkpoint): with the map's night's pistol (`gun` 'pistol') each place is the kit's
 * pistolRound, short brass, its spent case the rifle's; the same places (brassPlaces(7): four, then three).
 */
export function brassRow(rounds: number, max: number, dry = false, gun: 'rifle' | 'pistol' = 'rifle'): BrassRow | null {
  const round = gun === 'pistol' ? pistolRound : rifleRound
  if (max <= 0) return null
  const { perRow, width: w, height: h, pad, plate } = BRASS
  const places = brassPlaces(max)
  const cols = Math.min(max, perRow)
  const last = brassPlaces(cols)[cols - 1]!
  // R218: the gun the row is, drawn at its start (gunMark), the rounds after it.
  const width = GUN_MARK + last.x + w + pad
  const height = places[places.length - 1]!.y + h + pad
  const parts = [`<rect width="${width}" height="${height}" fill="rgba(3,7,7,${plate})"/>`]
  parts.push(...strokes((ctx) => gunMark(ctx, pad, pad, gun)).map((r) => `<rect x="${r.x}" y="${r.y}" width="${r.w}" height="${r.h}" fill="${r.fill}"/>`))
  places.forEach(({ x, y }, i) => {
    const live = i < rounds
    parts.push(...strokes((ctx) => round(ctx, GUN_MARK + x, y, live)).map((r) => {
      const fill = !live && dry && r.fill !== BRASS.case ? BRASS.dry : r.fill
      return `<rect x="${r.x}" y="${r.y}" width="${r.w}" height="${r.h}" fill="${fill}"/>`
    }))
  })
  return { svg: `<svg viewBox="0 0 ${width} ${height}" shape-rendering="crispEdges">${parts.join('')}</svg>`, width, height }
}

/** The rectangles a kit drawing fills on a canvas, in order, each with its fill. The kit's marks use fillRect alone. */
function strokes(draw: (ctx: CanvasRenderingContext2D) => void): { x: number; y: number; w: number; h: number; fill: string }[] {
  const out: { x: number; y: number; w: number; h: number; fill: string }[] = []
  const ctx = {
    fillStyle: '#000' as string,
    save() {},
    restore() {},
    fillRect(x: number, y: number, w: number, h: number) { out.push({ x, y, w, h, fill: this.fillStyle }) },
  }
  draw(ctx as unknown as CanvasRenderingContext2D)
  return out
}

/**
 * Look round twenty-three (BRASS.fillSeconds): the rounds the row shows, counting up to the rifle's one place at a time
 * after a rack, down at once after a shot. The first frame shows what the rifle holds.
 */
export function createBrassFill(): (rounds: number, frameSeconds: number, gun?: string) => number {
  let shown: number | null = null
  let wait = 0
  let held: string | undefined
  return (rounds, frameSeconds, gun) => {
    // Gameplay round twenty-four (R191 (5)): a drawn gun shows its rounds at once; only a rack's rounds count in. Counting in a
    // draw, a shot during the count read as the row climbing after the shot (the pistol's 3 then 4).
    const drawn = gun !== held
    held = gun
    if (shown === null || rounds <= shown || drawn) {
      shown = rounds
      wait = BRASS.fillSeconds
      return shown
    }
    wait -= frameSeconds
    while (wait <= 0 && shown < rounds) {
      shown += 1
      wait += BRASS.fillSeconds
    }
    return shown
  }
}
