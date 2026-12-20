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
 */
import { pencilMargin } from '../../assets/looks/brochure/index.ts'
import { LESSON } from '../../core/data/mapNight.ts'
import { LESSON_MARGIN } from '../../core/data/look.ts'
import type { WayView } from '../../contract/way.ts'

/** The lesson's HTML: his line, then the two drawings each with its two words. `px`: screen pixels a print pixel. */
export function lessonHtml(px: number): string {
  const esc = (t: string) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;')
  const size = Math.round(LESSON_MARGIN.size * px)
  const left = LESSON_MARGIN.circle * px
  const width = (LESSON_MARGIN.fan + LESSON_MARGIN.size - LESSON_MARGIN.circle) * px
  const margin = `top:${Math.round(LESSON_MARGIN.top * px)}px;left:calc(50% + ${Math.round(left)}px);width:${Math.round(width)}px`
  // R186 (1), the owner 2026-12-20 (Addendum 31: "Map tutorial should say to press M to bring up the map."): under his line,
  // on its own line, LESSON.key, his side's wording (08 section 2.5), as the data table holds it.
  return `<p>${esc(LESSON.line)}<span class="key">${esc(LESSON.key)}</span></p><div class="margin" style="${margin}"><span>${pencilMargin('circle', size)}<b>${esc(LESSON.margin.circle)}</b></span><span><b>${esc(LESSON.margin.fan)}</b>${pencilMargin('fan', size)}</span></div>`
}

/**
 * Look round thirty-one (Addendum 33 item 2, R191 (2): "Two players stood at the radio ... and did not press"; "the rings
 * changed with no sound or word"): what is said on the map's night, in the lesson's plate, word for word as the rules give
 * it: the radio's answer while it plays (WayView.answer, his line) and the lockdown's line once he has approved one
 * (WayView.lockdown.line, null till then). Empty: nothing is said.
 */
export function saidOf(way: WayView | undefined): string[] {
  return [way?.answer?.line, way?.lockdown?.line].filter((l): l is string => typeof l === 'string' && l.length > 0)
}

/** The said lines' HTML, one line each, in the lesson's plate. */
export function saidHtml(lines: readonly string[]): string {
  const esc = (t: string) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;')
  return `<p>${lines.map(esc).join('<br>')}</p>`
}
