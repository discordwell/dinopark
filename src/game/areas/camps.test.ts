/** R432: the people by the road as they are seen and pressed. */
import { describe, expect, it } from 'vitest'
import { assetSpec } from '../../contract/asset-names.ts'
import { STILL_KINDS, type CampKind } from '../../contract/journey.ts'
import type { SoundCue } from '../../contract/view.ts'
import { CAMPERS } from '../../assets/looks/brochure/assets/person.camp.ts'
import { CAMP_RECORDS, CAMP_SOUND, phraseSeconds } from '../../core/data/campSound.ts'
import { PHRASES } from '../../core/data/eveningTune.ts'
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

describe('who they are', () => {
  it('is the same people at the same thing on every evening, before the night and after it, in clothes no two of them share', () => {
    const at = (kind: CampKind, nth: number, after: boolean): string => shown(out(kind, { nth, after })).views().filter((v) => v.asset === 'person.camp').map((v) => v.variant).sort().join()
    const all = KINDS.map((kind) => new Set([0, 1, 2, 5, 11].flatMap((nth) => [at(kind, nth, false), at(kind, nth, true)])))
    expect(all.map((s) => s.size)).toEqual([1, 1, 1, 1])
    expect(all.flatMap((s) => [...s][0]!.split(',')).sort()).toEqual(CAMPERS.map((_, i) => String(i)))
  })
})

describe('from close by', () => {
  const cues = (kind: CampKind, half: number, seconds: number, view = { x: 1464, z: 534 }, after = false): SoundCue[] => {
    const c = createCamps(() => 2), all: SoundCue[] = []
    for (let t = 0; t < seconds; t += 0.1) { c.frame([out(kind, { after })], 0.1, 0.1, half, false); all.push(...c.heard(view)) }
    return all
  }
  it('one hears the kettle begin to sing and their waltz, a phrase after the other, very low; the painter and the kite not', () => {
    const waltz = cues('gramophone', 40, 4 * phraseSeconds(0) + 1), kettle = cues('kettle', 40, 2 * CAMP_SOUND.kettle.every + 1)
    expect(waltz.map((c) => c.count)).toEqual([0, 1, 2, 3, 0])
    expect(kettle.map((c) => c.sound)).toEqual(['camp.kettle', 'camp.kettle', 'camp.kettle'])
    for (const c of [...waltz, ...kettle]) { expect(c.volume).toBeLessThanOrEqual(0.5); expect(c.at).toEqual({ x: 1464, y: 2, z: 534 }) }
    expect([...cues('easel', 40, 40), ...cues('kite', 40, 40)]).toEqual([])
  })
  it('the nearer the louder, and nothing from high up, from elsewhere, or while the clock stands', () => {
    expect(cues('gramophone', 25, 1)[0]!.volume).toBeGreaterThan(cues('gramophone', 80, 1)[0]!.volume!)
    expect(cues('gramophone', 200, 20)).toEqual([])
    expect(cues('gramophone', 40, 20, { x: 1200, z: 534 })).toEqual([])
    const c = createCamps(() => 2)
    for (let i = 0; i < 20; i++) { c.frame([out('kettle')], 0.1, 0, 40, false); expect(c.heard({ x: 1464, z: 534 })).toEqual([]) }
  })
  it('after the night it is another record, and neither is the goodbye’s', () => {
    expect(cues('gramophone', 40, 1, undefined, true)[0]!.count).toBe(4)
    const notes = (tune: readonly (readonly [number | null, number])[]): string => tune.map(([n]) => n).join()
    const theirs = CAMP_RECORDS.flatMap((r) => r.phrases.map((p) => notes(p.tune))), goodbye = Object.values(PHRASES).map((p) => notes(p.tune))
    expect(new Set(theirs).size).toBe(8)
    expect(theirs.filter((t) => goodbye.includes(t))).toEqual([])
    // Four bars of three, each of them.
    for (const { phrases } of CAMP_RECORDS) for (const p of phrases) expect(p.tune.reduce((n, [, beats]) => n + beats, 0)).toBe(12)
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
  it('on two who stand one before the other has first the one and then the other answer', () => {
    const c = shown(out('gramophone')), to = page(5), [a, b] = c.where().map((w) => to(w.x, w.z, 1.7)), mid = { x: (a!.x + b!.x) / 2, y: (a!.y + b!.y) / 2 }
    const said = [0, 1, 2].map(() => { c.press(mid, to); return c.says()!.text })
    expect(new Set(said.slice(0, 2))).toEqual(new Set([`“${CAMP_SAYS.gramophone[0]![0]}”`, `“${CAMP_SAYS.gramophone[1]![0]}”`]))
    expect(said[2]).toBe(said[0])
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
