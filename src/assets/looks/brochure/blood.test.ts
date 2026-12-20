import { describe, expect, it } from 'vitest'
import { createBlood, bloodMend, bloodPeriod } from './blood.ts'
import { last, pools, runs, veins } from './blood-lines.ts'

function mask(bytes: Uint8ClampedArray) {
  return bytes.filter((_, i) => i % 4 === 3)
}

describe('blood on the night print', () => {
  it('draws every stroke through complete knots of positive radius', () => {
    for (const path of [...pools, ...veins, ...runs, ...last]) {
      expect(path.length % 3).toBe(0)
      expect(path.every((n, i) => Number.isFinite(n) && (i % 3 !== 2 || n > 0))).toBe(true)
    }
  })

  it.each([[320,180], [288,180], [240,180], [421,180], [480,270]])(
    'keeps the lifted face and the sight clear at %i × %i', (w, h) => {
      const { rgba, step } = createBlood(w, h)
      step({ seconds: 0 })
      const pixels = mask(rgba)
      // 208 × 128 at 180 rows includes the widest extent of the raised face.
      const clear = pixels.every((alpha, i) => {
        const dx = Math.abs(i % w + .5 - w / 2) * 180 / h
        const y = (Math.floor(i / w) + .5) * 180 / h
        return dx > 104 || y < 40 || y >= 168 || alpha === 0
      })
      expect(clear).toBe(true)
      const covered = pixels.filter(Boolean).length
      expect(covered).toBeLessThan(w * h * .25)
      if (w === 320) expect(covered).toBe(13197)
      // A wet root and a break on each edge, even on the narrow print.
      for (const [start, stride, length] of [[0,1,w], [(h-1)*w,1,w], [0,w,h], [w-1,w,h]] as const) {
        const edge = Array.from({length}, (_, i) => pixels[start + i * stride])
        expect(edge).toContain(255)
        expect(edge).toContain(0)
      }
    },
  )

  it('shows the whole mask at the hit, holds it across a two-beat pulse and seeks back exactly', () => {
    const { step, rgba } = createBlood(320, 180)
    step({ seconds: 0 })
    const arrival = rgba.slice()
    step({ seconds: .35 })
    const low = rgba.slice()
    expect(step({ seconds: .35 + bloodPeriod / 2 })).toBe(true)
    expect(rgba.every((v,i) => i % 4 !== 3 || v === arrival[i])).toBe(true)
    expect(low.every((v,i) => i % 4 !== 3 || v === arrival[i])).toBe(true)
    expect(rgba.every((v,i) => Math.abs(v - low[i]!) <= 17)).toBe(true)
    const levels = new Set(Array.from({length: 32}, (_, i) => Math.round(255 * i / 31)))
    expect(rgba.every(v => levels.has(v))).toBe(true)
    expect(step({ seconds: 12, beats: 1 })).toBe(false)
    step({ seconds: 0, fatal: true })
    expect(mask(rgba).filter(Boolean).length).toBeGreaterThan(2 * 13197)
    expect(rgba[4 * (90 * 320 + 160) + 3]).toBe(0)
    step({ seconds: 0 })
    expect(rgba.every((v,i) => v === arrival[i])).toBe(true)
  })

  it('keeps reduced motion still and fades it in place', () => {
    const { step, rgba } = createBlood(320, 180)
    step({ seconds: 0, reducedMotion: true })
    const still = rgba.slice()
    expect(step({ seconds: 7, beats: 1, reducedMotion: true })).toBe(false)
    step({ seconds: 9, mend: .5, reducedMotion: true })
    expect(rgba.every((v,i) => i % 4 === 3 ? v === Math.round(still[i]! / 2) : v === still[i])).toBe(true)
  })

  it('withdraws to the edges over one second, then resets on a fresh hit', () => {
    const { step, rgba } = createBlood(320, 180)
    let previous = Infinity
    for (let i = 0; i <= 30; i++) {
      step({ seconds: 8 + i / 30, mend: bloodMend * i / 30 })
      const covered = mask(rgba).filter(Boolean).length
      expect(covered).toBeLessThanOrEqual(previous)
      if (i < 30) expect(covered).toBeGreaterThan(0)
      previous = covered
    }
    expect(previous).toBe(0)
    step({ seconds: 0 })
    expect(mask(rgba).filter(Boolean).length).toBe(13197)
  })
})
