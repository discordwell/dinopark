/**
 * Unit `fp-view`. Look round twenty-nine (08 section 2.5, R175 (1)): the lesson, the first time the map is up after the
 * checkpoint (MapNightView.lesson): his line, in the top third over the raised map, as he wrote it (LESSON.line in
 * src/core/data/mapNight.ts carries the dated mark that it is his), and under it the margin's two small drawings with
 * their two words each (his side's): a pencil ring "about here", a pencil fan "facing about so". Nothing else is written.
 */
import { LESSON } from '../../core/data/mapNight.ts'
import { PENCIL } from '../../core/data/look.ts'

/** A pencil ring on a scrap of the paper, `size` pixels. */
function ringSvg(size: number): string {
  const r = size * 0.32
  return `<svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}"><rect width="${size}" height="${size}" rx="2" fill="${PENCIL.paper}"/><ellipse cx="${size / 2}" cy="${size / 2}" rx="${r}" ry="${r * 0.62}" fill="none" stroke="${PENCIL.graphite}" stroke-width="2"/></svg>`
}

/** A pencil fan from a small ring on a scrap of the paper, `size` pixels. */
function fanSvg(size: number): string {
  const [cx, cy] = [size * 0.3, size * 0.62]
  const r = size * 0.1
  const reach = size * 0.62
  const half = 0.42
  const yaw = -0.55
  const p = (a: number, d: number) => `${(cx + Math.cos(yaw + a) * d).toFixed(1)},${(cy + Math.sin(yaw + a) * d).toFixed(1)}`
  return `<svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}"><rect width="${size}" height="${size}" rx="2" fill="${PENCIL.paper}"/><ellipse cx="${cx}" cy="${cy}" rx="${r}" ry="${r * 0.62}" fill="none" stroke="${PENCIL.graphite}" stroke-width="2"/><path d="M${p(-half, r)} L${p(-half, reach)} A${reach} ${reach} 0 0 1 ${p(half, reach)} L${p(half, r)}" fill="none" stroke="${PENCIL.graphite}" stroke-width="2" stroke-linejoin="round"/></svg>`
}

/** The lesson's HTML: his line, then the two drawings each with its two words. `size`: a drawing's side in pixels. */
export function lessonHtml(size: number): string {
  const esc = (t: string) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;')
  return `<p>${esc(LESSON.line)}</p><div class="margin"><span>${ringSvg(size)}<b>${esc(LESSON.margin.circle)}</b></span><span>${fanSvg(size)}<b>${esc(LESSON.margin.fan)}</b></span></div>`
}
