/**
 * Look round thirty-one, step 2 (R186 (1), the owner 2026-12-20: "Map tutorial should say to press M to bring up the map."):
 * the lesson is his line, then on its own line under it "Press M to bring up the map." (LESSON.key), and nothing else
 * written but the margin's two labels.
 */
import { describe, expect, it } from 'vitest'
import { LESSON } from '../../core/data/mapNight.ts'
import { lessonHtml } from './lesson.ts'

describe('the lesson', () => {
  it("is his line, then the key's line on its own line under it", () => {
    const html = lessonHtml(4)
    const esc = (t: string) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;')
    expect(html.startsWith(`<p>${esc(LESSON.line)}<span class="key">Press M to bring up the map.</span></p>`)).toBe(true)
    // Nothing else written but the margin's two labels.
    expect([...html.matchAll(/<b>([^<]*)<\/b>/g)].map((m) => m[1])).toEqual([LESSON.margin.circle, LESSON.margin.fan])
  })
})
