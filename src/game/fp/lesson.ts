/**
 * Unit `fp-view`. Look round twenty-nine (08 section 2.5, R175 (1)): the lesson, the first time the map is up after the
 * checkpoint (MapNightView.lesson): his line, in the top third over the raised map, as he wrote it (LESSON.line in
 * src/core/data/mapNight.ts carries the dated mark that it is his), and under it the margin's two small drawings with
 * their two words each (his side's): a pencil ring "about here", a pencil fan "facing about so". Nothing else is written.
 *
 * Look round thirty (art/post-scene 60e157ba's handoff): the two drawings are the kit's wordless margin scraps
 * (pencilMargin), placed on the print by LESSON_MARGIN, the two labels between them.
 *
 * Look round thirty-one, step 2 (R186 (1)): "Press M to bring up the map." (LESSON.key) on its own line under his.
 *
 * Look round thirty-two (night-step-21: "The 'about here' sticker shows a plain circle, but no plain circle was drawn on
 * the map"): the two drawings are the paper's own mark, drawn by the kit's pencilBearing at the paper's projection, its
 * pressure and its printed inks (LESSON_MARGIN): the ring alone by "about here", the ring with its fan by "facing about so".
 * The HTML holds a canvas for each; `drawMarks` draws them once the HTML is on the page.
 */
import { Vector3 } from 'three'
import { pencilBearing, type Projection } from '../../assets/looks/brochure/index.ts'
import { LESSON } from '../../core/data/mapNight.ts'
import { LESSON_MARGIN, SAID_BY } from '../../core/data/look.ts'
import type { WayView } from '../../contract/way.ts'
import { isoPictureCamera } from '../../gfx/rigs/iso.ts'

const esc = (t: string) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;')

/**
 * The lesson's HTML: his line, then the two drawings each with its two words. `px`: screen pixels a print pixel; `sure`:
 * the pressure of the paper's mark now (the kit's bearingSure), to a tenth, so the drawings are drawn as the paper is.
 */
export function lessonHtml(px: number, sure = 1, said: readonly Said[] = []): string {
  const size = LESSON_MARGIN.size
  const [fw, fh] = LESSON_MARGIN.fanSize
  const left = LESSON_MARGIN.circle * px
  const width = (LESSON_MARGIN.fan + fw - LESSON_MARGIN.circle) * px
  const margin = `top:${Math.round(LESSON_MARGIN.top * px)}px;left:calc(50% + ${Math.round(left)}px);width:${Math.round(width)}px`
  const q = (Math.round(sure * 10) / 10).toFixed(1)
  const mark = (kind: 'circle' | 'fan', w: number, h: number) =>
    `<canvas data-mark="${kind}" data-sure="${q}" width="${w}" height="${h}" style="width:${Math.round(w * px)}px;height:${Math.round(h * px)}px"></canvas>`
  // R186 (1), the owner 2026-12-20 (Addendum 31: "Map tutorial should say to press M to bring up the map."): under his line,
  // on its own line, LESSON.key, his side's wording (08 section 2.5), as the data table holds it.
  // Look round thirty-two: what is said while the lesson shows goes under it in the same plate, never hidden by it.
  const also = said.length > 0 ? `<span class="said">${saidLines(said)}</span>` : ''
  return `<p>${esc(LESSON.line)}<span class="key">${esc(LESSON.key)}</span>${also}</p><div class="margin" style="${margin}"><span>${mark('circle', size, size)}<b>${esc(LESSON.margin.circle)}</b></span><span><b>${esc(LESSON.margin.fan)}</b>${mark('fan', fw, fh)}</span></div>`
}

/** The paper's own projection's turn and slant (the builder's picture camera, as parkPicture draws the paper), a metre on each ground axis, in its pixels down the page. */
let axes: { readonly ex: readonly [number, number]; readonly ez: readonly [number, number] } | undefined
function paperAxes(): NonNullable<typeof axes> {
  if (axes) return axes
  const camera = isoPictureCamera({ min: { x: 0, z: 0 }, max: { x: 1, z: 1 } }, 1, 0)
  camera.updateMatrixWorld(true)
  const at = (x: number, z: number): [number, number] => {
    const p = new Vector3(x, 0, z).project(camera)
    return [p.x, -p.y]
  }
  const [o, x, z] = [at(0, 0), at(1, 0), at(0, 1)]
  axes = { ex: [x[0] - o[0], x[1] - o[1]], ez: [z[0] - o[0], z[1] - o[1]] }
  return axes
}

/**
 * One of the margin's drawings on `c` (`w` by `h` print pixels): a scrap of paper in the printed chalk, and on it the
 * paper's mark as pencilBearing draws it, a metre's ring LESSON_MARGIN.ringPixels across its half width: the ring alone
 * (`circle`), or the ring low on the left and its fan up to the right (`fan`), at pressure `sure`.
 */
export function marginMark(c: CanvasRenderingContext2D, kind: 'circle' | 'fan', w: number, h: number, sure: number): void {
  const inks = LESSON_MARGIN.printed
  c.fillStyle = inks.chalk
  c.beginPath()
  c.moveTo(0, 1)
  c.lineTo(w - 1, 0)
  c.lineTo(w, h - 1)
  c.lineTo(1, h)
  c.closePath()
  c.fill()
  const { ex, ez } = paperAxes()
  const s = LESSON_MARGIN.ringPixels / Math.max(Math.hypot(...ex), Math.hypot(...ez))
  const r = LESSON_MARGIN.ringPixels + 2
  const [cx, cy] = kind === 'circle' ? [w / 2, h / 2] : [r + 1, h - r - 1]
  const at: Projection = (x, z) => [cx + s * (ex[0] * x + ez[0] * z), cy + s * (ex[1] * x + ez[1] * z)]
  // The fan toward the drawing's far corner: of the yaws a degree apart, the one whose step on the paper leans most that way.
  const toward = [w - cx, -(cy - 2)]
  let yaw = 0
  let best = -Infinity
  for (let d = 0; d < 360; d++) {
    const a = (d * Math.PI) / 180
    const [u, v] = at(-Math.sin(a), -Math.cos(a))
    const lean = ((u - cx) * toward[0]! + (v - cy) * toward[1]!) / Math.hypot(u - cx, v - cy)
    if (lean > best) [best, yaw] = [lean, a]
  }
  pencilBearing(c, at, { x: 0, z: 0, yaw, radius: 1, halfAngle: LESSON_MARGIN.fanDegrees, sure, reach: LESSON_MARGIN.fanReach }, kind === 'fan', inks)
}

/** Draws each margin drawing `lessonHtml` left under `root` and not yet drawn. */
export function drawMarks(root: ParentNode): void {
  for (const canvas of root.querySelectorAll<HTMLCanvasElement>('canvas[data-mark]')) {
    if (canvas.dataset.drawn === '1') continue
    const c = canvas.getContext('2d')
    if (!c) continue
    canvas.dataset.drawn = '1'
    marginMark(c, canvas.dataset.mark === 'fan' ? 'fan' : 'circle', canvas.width, canvas.height, Number(canvas.dataset.sure ?? 1))
  }
}

/**
 * Look round thirty-one (Addendum 33 item 2, R191 (2): "Two players stood at the radio ... and did not press"; "the rings
 * changed with no sound or word"): what is said on the map's night, in the lesson's plate, word for word as the rules give
 * it: the radio's answer while it plays (WayView.answer, his line) and the lockdown's line (WayView.lockdown.line, the
 * coordinating session's draft until he gives his, null when off). Empty: nothing is said.
 *
 * Look round thirty-two (R196, ruling C: "shown as coming from the radio, so a player who never touched the radio still
 * knows who spoke"; night-step-23: "The storm is just too nasty." came with no speaker): each line with who says it
 * (`by`, the rules'), which the plate writes before it (SAID_BY).
 */
export function saidOf(way: WayView | undefined): Said[] {
  const lines = [way?.answer, way?.lockdown]
  return lines.flatMap((s) => (s !== undefined && typeof s.line === 'string' && s.line.length > 0 ? [{ line: s.line, by: s.by }] : []))
}

/** A line said on the map's night and who says it. */
export interface Said {
  readonly line: string
  readonly by: 'radio' | 'you'
}

/** The said lines, one a line, each after its speaker (SAID_BY), the line itself as given. */
const saidLines = (lines: readonly Said[]): string => lines.map((s) => `<span class="by">${esc(SAID_BY[s.by])}</span> ${esc(s.line)}`).join('<br>')

/** The said lines' HTML in the lesson's plate, when the lesson is not showing. */
export function saidHtml(lines: readonly Said[]): string {
  return `<p>${saidLines(lines)}</p>`
}
