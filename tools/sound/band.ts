// Where a render's energy sits in a window, by octave, in dB full scale (RMS of both channels): to
// see whether one sound is heard through another (the hiss's 2 to 4 kHz under the horn).
//
//   node tools/sound/band.ts <from s> <to s> <file.wav>...
import { basename } from 'node:path'
import { bandPass } from './meter.ts'
import { readWav } from './repeat.ts'

export const OCTAVES = [250, 500, 1000, 2000, 4000, 8000] as const

export function octaveLevels(data: Float32Array, rate: number): number[] {
  return OCTAVES.map((hz) => {
    const band = bandPass(data, rate, hz, Math.SQRT2)
    let e = 0
    for (const x of band) e += x * x
    return 10 * Math.log10(e / band.length + 1e-12)
  })
}

if (import.meta.main) {
  const [from, to, ...files] = process.argv.slice(2)
  console.log(`${'window'.padEnd(28)} ${OCTAVES.map((hz) => `${hz} Hz`.padStart(8)).join('')}`)
  for (const file of files) {
    const { data, rate } = readWav(file)
    const cut = data.subarray(Math.round(Number(from) * rate), Math.round(Number(to) * rate))
    console.log(`${basename(file).padEnd(28)} ${octaveLevels(cut, rate).map((db) => db.toFixed(1).padStart(8)).join('')}`)
  }
}
