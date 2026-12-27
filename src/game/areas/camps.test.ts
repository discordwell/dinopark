/** R432: the people by the road as they are seen and pressed. */
import { describe, expect, it } from 'vitest'
import { assetSpec } from '../../contract/asset-names.ts'
import { STILL_KINDS, type CampKind } from '../../contract/journey.ts'
import type { CampOut } from '../../core/areas/campsOut.ts'
import { CAMP_AGAIN, CAMP_SAYS, thirdSays } from '../../core/view/campWords.ts'
import { createCamps, type Camps } from './camps.ts'
import { painting, paintingUrl } from './painting.ts'

const KINDS: readonly CampKind[] = ['kettle', 'gramophone', 'easel', 'kite']
const out = (kind: CampKind, more: Partial<CampOut> = {}): CampOut => ({ kind, by: 'high', at: { x: 1464, z: 534 }, nth: 0, after: false, ...more })
/** A page seen from straight over the ground, `px` pixels a metre, what is high a little up the page. */
const page = (px: number) => (x: number, z: number, y: number) => ({ x: (x - 1464) * px + 400, y: (z - 534) * px + 300 - y * px * 0.8 })
const shown = (camp: CampOut, half = 60, gone = false): Camps => { const c = createCamps(() => 2); c.frame([camp], 0.1, 0.1, half, gone); return c }

describe('by the road', () => {
  it('each has what the night finds there, where the night has it: the very things, and its lamp beside them', () => {
    for (const kind of KINDS) {
      const views = shown(out(kind)).views(), still = views.find((v) => v.key === `camp:${kind}:still`)!
      if (kind === 'kettle' || kind === 'gramophone') expect([still.asset, still.variant]).toEqual(['prop.still', 2 * STILL_KINDS.indexOf(kind)])
      else expect(still.asset).toBe('camp.day')
      expect(views.some((v) => v.asset === 'prop.handlamp')).toBe(true)
      for (const v of views) { expect(Math.hypot(v.at.x - 1464, v.at.z - 534), v.key).toBeLessThan(5); if (v.clip) expect(assetSpec(v.asset).clips, `${v.asset} ${v.clip}`).toContain(v.clip) }
    }
  })
  it('two who dance go round each other and stay at arm’s length', () => {
    const c = createCamps(() => 1), at: { x: number; z: number }[] = []
    for (let i = 0; i < 40; i++) {
      c.frame([out('gramophone')], 0.5, 0.5, 60, false)
      const a = c.where()[0]!, b = c.where()[1]!
      expect(Math.hypot(a.x - b.x, a.z - b.z)).toBeCloseTo(0.66, 5)
      at.push({ x: a.x - b.x, z: a.z - b.z })
    }
    expect(Math.min(...at.map((p) => p.x))).toBeLessThan(-0.6)
    expect(Math.max(...at.map((p) => p.x))).toBeGreaterThan(0.6)
  })
  it('stands still with the island’s clock, and is not there from high up', () => {
    const c = shown(out('gramophone')), was = JSON.stringify(c.where())
    c.frame([out('gramophone')], 3, 0, 60, false)
    expect(JSON.stringify(c.where())).toBe(was)
    expect(shown(out('kettle'), 700).views()).toEqual([])
    expect(shown(out('kettle'), 700).lights()).toEqual([])
  })
  it('as the siren goes their things are there, and nobody', () => {
    const c = shown(out('kettle'), 60, true)
    expect(c.where()).toEqual([])
    expect(c.views().some((v) => v.asset === 'person.camp')).toBe(false)
    expect(c.views().some((v) => v.asset === 'prop.still')).toBe(true)
  })
})

describe('a press', () => {
  it('has the one under it say his own line, for a while, and nobody where there is nobody', () => {
    const camp = out('kettle'), c = shown(camp), to = page(14)
    const said = c.where().map((w) => { const p = to(w.x, w.z, 1.7); expect(c.press(p, to)).toBe(true); return c.says()!.text })
    expect(said).toEqual([`“${CAMP_SAYS.kettle[0]![0]}”`, `“${CAMP_SAYS.kettle[1]![0]}”`])
    c.frame([camp], 10, 10, 60, false)
    expect(c.says()).toBeNull()
    expect(c.press({ x: 40, y: 40 }, to)).toBe(false)
    // From so far off that they are a few points nobody is hit.
    expect(c.press(page(1)(c.where()[0]!.x, c.where()[0]!.z, 1), page(1))).toBe(false)
  })
  it('after the night: a line of that evening; and the man with the third mug by his name', () => {
    const c = shown(out('kettle', { after: true, nth: 1, third: { man: 'Reyes', of: 'Marsh' } })), to = page(14), at = c.where().find((w) => w.who === 'third')!
    expect(c.man()).toBe('Reyes')
    c.press(to(at.x, at.z, 1.7), to)
    expect(c.says()!.text).toBe(`Reyes: “${thirdSays('Marsh')}”`)
    const him = c.where().find((w) => w.who === 'him')!
    c.press(to(him.x, him.z, 1.7), to)
    // She is the first of the two, in their lines as on the ground.
    expect(c.where().map((w) => w.who)).toEqual(['her', 'him', 'third'])
    expect(c.says()!.text).toBe(`“${CAMP_AGAIN.kettle[1]![1]}”`)
  })
})

it('the picture that comes is the one on the easel, small enough to keep, and says where the easel stands', () => {
  const svg = decodeURIComponent(paintingUrl().split(',')[1]!)
  expect(svg).toMatch(/^<svg [^>]*viewBox="-552 22 1090 700">/)
  expect(svg).not.toMatch(/NaN|undefined/)
  // Its moon and its animal.
  expect(svg).toContain('#f76636')
  expect(svg).toContain('#184658')
  expect(paintingUrl().length).toBeLessThan(60_000)
  expect(painting('high').says).toContain('the high land')
  expect(painting('town').says).toContain('the town')
})
