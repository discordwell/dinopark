import { describe, expect, it } from 'vitest'
import { meter } from './meter.ts'

const rate = 48000
const sine = (hz: number, amplitude: number, seconds: number): Float32Array => Float32Array.from({ length: rate * seconds }, (_, i) => amplitude * Math.sin((2 * Math.PI * hz * i) / rate))

describe('the sound meter', () => {
  it('reads a 1 kHz tone at -20 dBFS in both ears as -20 LUFS, centred, unclipped', () => {
    const tone = sine(1000, 0.1, 2)
    const m = meter([tone, tone], rate)
    expect(m.lufs).toBeCloseTo(-20, 0)
    expect(m.peakDb).toBeCloseTo(-20, 0)
    expect(m.clipped).toBe(0)
    expect(Math.abs(m.sideDb)).toBeLessThan(0.1)
    expect(m.bands.find(([hz]) => hz === 1000)?.[1]).toBe(0)
  })

  it('says which side a sound is on, how fast it starts, and whether it clips', () => {
    const loud = sine(500, 1.2, 1)
    const m = meter([sine(500, 0.05, 1), loud], rate)
    expect(m.sideDb).toBeGreaterThan(20)
    expect(m.clipped).toBeGreaterThan(0)
    expect(m.attack).toBeLessThan(0.02)
  })

  it('hears through a laptop: a 1 kHz tone as it is, a 100 Hz thump 20 dB down, a 50 Hz rumble all but gone', () => {
    const read = (hz: number) => {
      const tone = sine(hz, 0.1, 2)
      const m = meter([tone, tone], rate)
      return m.lufs - m.small.lufs
    }
    expect(Math.abs(read(1000))).toBeLessThan(0.5)
    expect(read(100)).toBeGreaterThan(20)
    expect(read(50)).toBeGreaterThan(35)
    // The roll-off above 10 kHz is gentle: a 12 kHz tone loses only a few dB.
    expect(read(12000)).toBeGreaterThan(1)
    expect(read(12000)).toBeLessThan(6)
  })

  it('tells a rasp from a smooth tone', () => {
    const smooth = sine(300, 0.3, 1)
    const rasp = smooth.map((x, i) => x * (0.5 + 0.5 * Math.sin((2 * Math.PI * 38 * i) / rate)))
    expect(meter([rasp, rasp], rate).roughness).toBeGreaterThan(meter([smooth, smooth], rate).roughness + 0.2)
  })
})
