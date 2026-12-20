/**
 * Look round thirty-one, step 2 (R186 (1), the owner 2026-12-20: "Map tutorial should say to press M to bring up the map."):
 * the lesson is his line, then on its own line under it "Press M to bring up the map." (LESSON.key), and nothing else
 * written but the margin's two labels.
 */
import { describe, expect, it } from 'vitest'
import { LESSON, RADIO } from '../../core/data/mapNight.ts'
import type { WayView } from '../../contract/way.ts'
import { lessonHtml, saidHtml, saidOf } from './lesson.ts'

describe('the lesson', () => {
  it("is his line, then the key's line on its own line under it", () => {
    const html = lessonHtml(4)
    const esc = (t: string) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;')
    expect(html.startsWith(`<p>${esc(LESSON.line)}<span class="key">Press M to bring up the map.</span></p>`)).toBe(true)
    // Nothing else written but the margin's two labels.
    expect([...html.matchAll(/<b>([^<]*)<\/b>/g)].map((m) => m[1])).toEqual([LESSON.margin.circle, LESSON.margin.fan])
  })
})

// Addendum 33 item 2 (step-11 and step-13: two players stood at the radio and the rings changed "with no sound or word"):
// the radio's answer is written while it plays, his line word for word, and the lockdown's line once it is his.
describe('what is said on the map night', () => {
  const way = (more: Partial<WayView>) => ({ ...more }) as unknown as WayView
  const radio = { of: RADIO.answerSeconds, by: 'radio' as const, from: { x: 0, z: 0 } }
  const you = { of: 8, by: 'you' as const }
  it("writes the radio's answer while it plays, and nothing when nothing is said", () => {
    expect(saidOf(way({ answer: { line: RADIO.storm, seconds: 1, ...radio } }))).toEqual([RADIO.storm])
    expect(saidHtml(saidOf(way({ answer: { line: RADIO.storm, seconds: 1, ...radio } })))).toBe(`<p>${RADIO.storm}</p>`)
    expect(saidOf(way({}))).toEqual([])
    expect(saidOf(undefined)).toEqual([])
  })
  it("writes the lockdown's line only once one is approved", () => {
    expect(saidOf(way({ lockdown: { at: 'town', seconds: 1, line: null, ...you } }))).toEqual([])
    expect(saidOf(way({ lockdown: { at: 'town', seconds: 1, line: 'his', ...you }, answer: { line: RADIO.aviary, seconds: 1, ...radio } }))).toEqual([RADIO.aviary, 'his'])
  })
})
