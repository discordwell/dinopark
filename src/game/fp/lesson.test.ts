/**
 * Look round thirty-one, step 2 (R186 (1), the owner 2026-12-20: "Map tutorial should say to press M to bring up the map."):
 * his line, then on its own line under it "Press M to bring up the map." (LESSON.key). R206 (ruling M; night-step-31 to
 * -33: the key's line was on screen while the map was up): that plate is the map-down one (pressMHtml); the first raise's
 * is his line and the margin's two labels, and no key line.
 */
import { describe, expect, it } from 'vitest'
import { LESSON, RADIO } from '../../core/data/mapNight.ts'
import { SAID_BY } from '../../core/data/look.ts'
import type { WayView } from '../../contract/way.ts'
import { lessonHtml, pressMHtml, saidHtml } from './lesson.ts'
import { saidOf } from '../../core/view/said.ts'

describe('the lesson', () => {
  const esc = (t: string) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;')
  it("asks for M with the map down: his line, then the key's line on its own line under it, and nothing else", () => {
    expect(pressMHtml()).toBe(`<p>${esc(LESSON.line)}<span class="key">Press M to bring up the map.</span></p>`)
  })
  it("on the first raise is his line and the margin's two labels, and never the key's line", () => {
    const html = lessonHtml(4)
    expect(html.startsWith(`<p>${esc(LESSON.line)}</p>`)).toBe(true)
    expect(html).not.toContain(LESSON.key)
    // Nothing else written but the margin's two labels.
    expect([...html.matchAll(/<b>([^<]*)<\/b>/g)].map((m) => m[1])).toEqual([LESSON.margin.circle, LESSON.margin.fan])
  })
})

// Addendum 33 item 2 (step-11 and step-13: two players stood at the radio and the rings changed "with no sound or word"):
// the radio's answer is written while it plays, his line word for word, and the lockdown's line while there is one.
// Look round thirty-two (R196, R197; night-step-23: "The storm is just too nasty." appeared "with no speaker"): each line
// after who says it, the radio or you.
describe('what is said on the map night', () => {
  const way = (more: Partial<WayView>) => ({ ...more }) as unknown as WayView
  const radio = { of: RADIO.answerSeconds, by: 'radio' as const, from: { x: 0, z: 0 } }
  const you = { of: 8, by: 'you' as const }
  it("writes the radio's answer while it plays, as the radio's, and nothing when nothing is said", () => {
    expect(saidOf(way({ answer: { line: RADIO.storm, seconds: 1, ...radio } }))).toEqual([{ line: RADIO.storm, by: 'radio' }])
    expect(saidHtml(saidOf(way({ answer: { line: RADIO.storm, seconds: 1, ...radio } })))).toBe(`<p><span class="by">${SAID_BY.radio}</span> ${RADIO.storm}</p>`)
    expect(saidOf(way({}))).toEqual([])
    expect(saidOf(undefined)).toEqual([])
  })
  it("writes the lockdown's line as yours, only while there is one", () => {
    expect(saidOf(way({ lockdown: { at: 'town', seconds: 1, line: null, ...you } }))).toEqual([])
    expect(saidOf(way({ lockdown: { at: 'town', seconds: 1, line: 'his', ...you }, answer: { line: RADIO.aviary, seconds: 1, ...radio } }))).toEqual([{ line: RADIO.aviary, by: 'radio' }, { line: 'his', by: 'you' }])
    expect(saidHtml([{ line: 'his', by: 'you' }])).toBe(`<p><span class="by">${SAID_BY.you}</span> his</p>`)
  })
  it('writes what is said under the lesson while the lesson shows, so a first raise as the radio speaks hides nothing', () => {
    const html = lessonHtml(4, 1, [{ line: RADIO.storm, by: 'radio' }])
    expect(html).toContain(`<span class="said"><span class="by">${SAID_BY.radio}</span> ${RADIO.storm}</span></p>`)
    expect(lessonHtml(4)).not.toContain('class="said"')
  })
  it('names the radio and you plainly', () => {
    expect(SAID_BY).toEqual({ radio: 'Radio:', you: 'You:' })
  })
})
