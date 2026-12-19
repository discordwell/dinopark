// Every sound the night can make, measured (round four, step 1). Renders each row of
// src/soundpage/night.ts through the game's engine offline, and writes:
//   docs/proof/sound/night.json   the rows and their readings (the test page reads it)
//   docs/proof/sound/night.md     the table, the pairs a person could confuse, and the sounds louder than they deserve
//   docs/proof/sound/night/<row>.png   each row's spectrogram
//   .audit/s4/table/<row>.wav     each render (git-ignored)
//
//   node tools/sound/table.ts [match]     only rows whose id has `match` (the .md and .json are then not written)
//   node tools/sound/table.ts day [match] round five: the first half's sounds (src/soundpage/day.ts) into
//                                         docs/proof/sound/day.json, day.md and day/<row>.png; `day cues` is
//                                         every cue without the beds, its pairs and loudness ladder printed, nothing written
import { mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { NIGHT_PROOF } from '../../src/core/data/sound.ts'
import { BED_SECONDS, DAY_SOUNDS } from '../../src/soundpage/day.ts'
import { fileOf, type NightSound, NIGHT_SOUNDS } from '../../src/soundpage/night.ts'
import { spectrogram } from '../../src/soundpage/spectrogram.ts'
import { bandPass, meter, wav } from './meter.ts'
import { png } from './png.ts'
import { root, withRenderer } from './renderer.ts'

export interface Reading {
  /** Seconds from its first to its last 5 ms within 40 dB of its peak. */
  readonly length: number
  readonly peakDb: number
  /** RMS over the stretch it sounds, dBFS. */
  readonly rmsDb: number
  readonly lufs: number
  /** Its loudest 400 ms, LUFS. */
  readonly max: number
  /** Its loudest 400 ms through a laptop's speakers. */
  readonly laptop: number
  /** The octave band with the most energy, and the energy's centre (Hz). */
  readonly band: number
  readonly centreHz: number
  readonly attack: number
  /** Each third of an octave's energy, dB under the loudest (NIGHT_PROOF.confuse.thirds), floored. */
  readonly profile: readonly number[]
  /** Its loudness every 20 ms from where it starts, dB under its loudest, floored. */
  readonly envelope: readonly number[]
}

export type Row = Omit<NightSound, 'make'> & { readonly reading: Reading }

const RATE = 44100

export function readingOf(channels: readonly Float32Array[], rate: number): Reading {
  const m = meter(channels, rate)
  const n = channels[0]!.length
  const frame = Math.round(0.01 * rate)
  const energies: number[] = []
  for (let s = 0; s + frame <= n; s += frame) {
    let e = 0
    for (const ch of channels) for (let i = s; i < s + frame; i++) e += ch[i]! * ch[i]!
    energies.push(e / (frame * channels.length))
  }
  const top = Math.max(...energies)
  const on = energies.map((e, i) => [e, i] as const).filter(([e]) => e > top * 1e-4)
  const span = on.length ? energies.slice(on[0]![1], on[on.length - 1]![1] + 1) : [0]
  const rms = span.reduce((a, b) => a + b, 0) / span.length
  const C = NIGHT_PROOF.confuse
  const mid = Float32Array.from(channels[0]!, (x, i) => (x + (channels[1] ?? channels[0]!)[i]!) / 2)
  const thirds = THIRDS.map((hz) => {
    const band = bandPass(mid, rate, hz, 4.32)
    let e = 0
    for (const x of band) e += x * x
    return e
  })
  const total = thirds.reduce((a, b) => a + b, 0)
  const centre = 2 ** (thirds.reduce((a, e, i) => a + Math.log2(THIRDS[i]!) * e, 0) / total)
  const loudest = Math.max(...thirds)
  const profile = thirds.map((e) => Math.max(C.floorDb, 10 * Math.log10(e / loudest + 1e-20)))
  const octave = m.bands.reduce((best, b) => (b[1] > best[1] ? b : best), m.bands[0]!)[0]
  const from = on.length ? on[0]![1] : 0
  const envelope: number[] = []
  for (let k = from; k < energies.length && envelope.length < C.envelopeSeconds / 0.02; k += 2) envelope.push(Math.max(C.floorDb, 10 * Math.log10(((energies[k] ?? 0) + (energies[k + 1] ?? 0)) / 2 / top + 1e-20)))
  return { length: m.sounding, peakDb: m.peakDb, rmsDb: 10 * Math.log10(rms + 1e-20), lufs: m.lufs, max: m.maxMomentary, laptop: m.small.maxMomentary, band: octave, centreHz: centre, attack: m.attack, profile, envelope }
}

/** Third-octave centres from 50 Hz to 16 kHz. */
const THIRDS = Array.from({ length: 26 }, (_, i) => 50 * 2 ** (i / 3))

/** The mean of two dB curves' differences where either is within `within` dB of its top, the shorter padded with the floor. */
function curveDistance(a: readonly number[], b: readonly number[], within: number): number {
  const F = NIGHT_PROOF.confuse.floorDb
  const n = Math.max(a.length, b.length)
  let [sum, count] = [0, 0]
  for (let i = 0; i < n; i++) {
    const [x, y] = [a[i] ?? F, b[i] ?? F]
    if (Math.max(x, y) < -within) continue
    sum += Math.abs(x - y)
    count++
  }
  return sum / Math.max(1, count)
}

/** How far apart two rows sound in pitch and colour: the mean dB difference of their third-octave profiles. */
export const bandDistance = (a: Reading, b: Reading): number => curveDistance(a.profile, b.profile, -NIGHT_PROOF.confuse.floorDb)
/** How far apart two rows are in time: the mean dB difference of their envelopes from their starts, where either sounds (not their tails in the night's reverb). */
export const shapeDistance = (a: Reading, b: Reading): number => curveDistance(a.envelope, b.envelope, NIGHT_PROOF.confuse.bodyDb)

/** Whether a person could take `a` for `b`: the same colour and the same shape in time (NIGHT_PROOF.confuse). */
export function confusable(a: Reading, b: Reading): boolean {
  const C = NIGHT_PROOF.confuse
  return bandDistance(a, b) < C.bandDb && shapeDistance(a, b) < C.shapeDb
}

/** A row that is one sound, not the night's ground (`bed`) or two at once (`mask`). */
const isCue = (r: Row): boolean => r.sound !== 'bed' && r.sound !== 'mask' && Number.isFinite(r.reading.max)

/**
 * Two rows of one sound: the same cue (an animal's hiss and its roused hiss), or two held rows that tell the player the
 * same thing (sound nine: the way out and a stunned animal at two distances; a man's save in each of its three stagings,
 * which all say "one of yours saved you, and died with it"), so being taken for each other costs the player nothing.
 */
const sameSound = (a: Pick<Row, 'sound' | 'tells'>, b: Pick<Row, 'sound' | 'tells'>): boolean => (a.sound === b.sound && a.sound !== 'held') || (a.sound === 'held' && b.sound === 'held' && a.tells === b.tells)

/** The rows a person could confuse, each pair once, nearest first. Beds are the ground, not a sound, and a row is never confused with another of the same sound. */
export function confusedPairs(rows: readonly Row[]): { readonly a: string; readonly b: string; readonly band: number; readonly shape: number }[] {
  const cues = rows.filter((r) => isCue(r))
  const out: { a: string; b: string; band: number; shape: number }[] = []
  cues.forEach((a, i) => cues.slice(i + 1).forEach((b) => {
    if (sameSound(a, b)) return
    if (confusable(a.reading, b.reading)) out.push({ a: a.id, b: b.id, band: bandDistance(a.reading, b.reading), shape: shapeDistance(a.reading, b.reading) })
  }))
  return out.sort((x, y) => x.band + x.shape - y.band - y.shape)
}

/** Each row's nearest other row (by colour plus shape), for the table: how far it stands from being taken for another. */
export function nearest(rows: readonly Row[], r: Row): { readonly id: string; readonly band: number; readonly shape: number } | null {
  const others = rows.filter((o) => o !== r && isCue(o) && !sameSound(o, r))
  if (!isCue(r) || !others.length) return null
  const d = (o: Row) => bandDistance(r.reading, o.reading) + shapeDistance(r.reading, o.reading)
  const o = others.reduce((best, x) => (d(x) < d(best) ? x : best))
  return { id: o.id, band: bandDistance(r.reading, o.reading), shape: shapeDistance(r.reading, o.reading) }
}

/** Each row louder (its loudest 400 ms, by more than `by` LU) than a row that deserves more, with the one it outshouts most. */
export function louderThanDeserved(rows: readonly Row[], by = 3): { readonly id: string; readonly over: string; readonly lu: number; readonly count: number }[] {
  const cues = rows.filter((r) => isCue(r))
  return cues.flatMap((r) => {
    const beaten = cues.filter((o) => o.deserves < r.deserves && r.reading.max - o.reading.max > by)
    if (!beaten.length) return []
    const worst = beaten.reduce((w, o) => (r.reading.max - o.reading.max > r.reading.max - w.reading.max ? o : w))
    return [{ id: r.id, over: worst.id, lu: r.reading.max - worst.reading.max, count: beaten.length }]
  })
}

const f = (x: number, d = 1): string => (Number.isFinite(x) ? x.toFixed(d) : '-inf')

export function markdown(rows: readonly Row[], half: 'night' | 'day' = 'night'): string {
  const lines = [
    '| row | tells | raised by | reach in the rules | deserves | length s | peak dBFS | RMS dB | LUFS | max | laptop max | band Hz | centre Hz | attack ms | nearest other (colour + shape dB) | picture |',
    '| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |',
    ...rows.map((r) => {
      const g = r.reading
      const n = nearest(rows, r)
      return `| \`${r.id}\` | ${r.tells} | ${r.event} | ${r.reach} | ${r.deserves} | ${f(g.length, 2)} | ${f(g.peakDb)} | ${f(g.rmsDb)} | ${f(g.lufs)} | ${f(g.max)} | ${f(g.laptop)} | ${g.band} | ${Math.round(g.centreHz)} | ${Math.round(g.attack * 1000)} | ${n ? `\`${n.id}\` ${f(n.band)} + ${f(n.shape)}` : ''} | [png](${half}/${fileOf(r.id)}.png) |`
    }),
  ]
  const pairs = confusedPairs(rows)
  const loud = louderThanDeserved(rows)
  return [
    half === 'day'
      ? `Rendered by \`node tools/sound/table.ts day\`: each cue alone in the day's space, unplaced (as the builder plays it at the middle of the screen), a pen with its animal; each bed for its first ${BED_SECONDS} s as the builder's park makes it, at ${RATE} Hz. "deserves" is 1 (a verdict, the round's moment) to 5 (the hand's ticks, the bed) (src/soundpage/day.ts).`
      : `Rendered by \`node tools/sound/table.ts\`: each row alone in the night's space, a placed one ${NIGHT_PROOF.aheadMetres} m ahead (heard at its own volume), at ${RATE} Hz. "deserves" is 1 (your life or a man's, a shot, the big one near) to 5 (your feet, the floor) (night.ts \`Deserves\`).`,
    '',
    ...lines,
    '',
    `### Pairs a person could confuse (${pairs.length})`,
    '',
    `Two rows whose third-octave profiles differ by less than ${NIGHT_PROOF.confuse.bandDb} dB on average (colour) and whose loudness every 20 ms from their starts differs by less than ${NIGHT_PROOF.confuse.shapeDb} dB on average (shape) over the 20 ms steps where either is within ${NIGHT_PROOF.confuse.bodyDb} dB of its loudest (the sound, not the night's reverb after it), both floored at ${NIGHT_PROOF.confuse.floorDb} dB under their loudest. Rows of the same sound (an animal's hiss and its roused hiss; held rows that tell the same thing, as one sound at two distances) are not compared.`,
    '',
    ...(pairs.length ? pairs.map((p) => `- \`${p.a}\` and \`${p.b}\`: colour ${f(p.band)} dB, shape ${f(p.shape)} dB apart`) : ['- none']),
    '',
    `### Louder than they deserve (${loud.length})`,
    '',
    'A row whose loudest moment is more than 3 LU over a row that deserves more, with the one it outshouts most and how many it outshouts.',
    '',
    ...(loud.length ? loud.map((l) => `- \`${l.id}\` is ${f(l.lu)} LU over \`${l.over}\` (and ${l.count - 1} more)`) : ['- none']),
    '',
  ].join('\n')
}

if (import.meta.main) {
  const half = process.argv[2] === 'day' ? 'day' : 'night'
  const match = half === 'day' ? process.argv[3] : process.argv[2]
  // Sound twelve, step 3: STRUCK=meant measures the table with struck sounds as meant (synth.ts struckAs) into
  // docs/proof/sound/struck/<half>.json and .md, with the pairs that become confusable or stop being so against the
  // table as now (docs/proof/sound/<half>.json, which must be this head's); no pictures.
  const struck = process.env.STRUCK === 'meant' ? ('meant' as const) : ('now' as const)
  const pictures = join(root, struck === 'meant' ? '.audit/struck-pictures' : `docs/proof/sound/${half}`)
  const wavs = join(root, half === 'day' ? '.audit/s5/table' : '.audit/s4/table')
  mkdirSync(pictures, { recursive: true })
  mkdirSync(wavs, { recursive: true })
  const chosen = (half === 'day' ? DAY_SOUNDS : NIGHT_SOUNDS).filter((r) => !match || (match === 'cues' ? !r.id.startsWith('bed:') : r.id.includes(match)))
  const rows: Row[] = await withRenderer(async (render) => {
    const out: Row[] = []
    for (const { make, ...row } of chosen) {
      const { ints, floats } = await render({ ...(half === 'day' ? { day: row.id } : { night: row.id }), sampleRate: RATE, seed: 1, struck })
      const reading = readingOf(floats, RATE)
      const mono = Float32Array.from(floats[0]!, (x, i) => (x + floats[1]![i]!) / 2)
      writeFileSync(join(pictures, `${fileOf(row.id)}.png`), png(spectrogram(mono, RATE)))
      writeFileSync(join(wavs, `${fileOf(row.id)}.wav`), wav(ints, RATE))
      const g = reading
      console.log(`${row.id.padEnd(34)} len ${f(g.length, 2)}  peak ${f(g.peakDb)}  rms ${f(g.rmsDb)}  lufs ${f(g.lufs)}  max ${f(g.max)}  laptop ${f(g.laptop)}  band ${g.band}  centre ${Math.round(g.centreHz)}  attack ${Math.round(g.attack * 1000)} ms`)
      out.push({ ...row, reading })
    }
    return out
  })
  if (!match && struck === 'meant') {
    const dir = join(root, 'docs/proof/sound/struck')
    mkdirSync(dir, { recursive: true })
    writeFileSync(join(dir, `${half}.json`), `${JSON.stringify(rows.map((r) => ({ ...r, reading: { ...r.reading, lufs: Number.isFinite(r.reading.lufs) ? r.reading.lufs : null } })), null, 1)}\n`)
    const now = JSON.parse(readFileSync(join(root, `docs/proof/sound/${half}.json`), 'utf8')) as Row[]
    const key = (p: { a: string; b: string }) => [p.a, p.b].sort().join(' / ')
    const before = new Map(confusedPairs(now).map((p) => [key(p), p]))
    const after = new Map(confusedPairs(rows).map((p) => [key(p), p]))
    const line = (p: { band: number; shape: number }) => `colour ${f(p.band)} + shape ${f(p.shape)}`
    const pairOf = (rs: readonly Row[], k: string) => {
      const [a, b] = k.split(' / ').map((id) => rs.find((r) => r.id === id)!)
      return { band: bandDistance(a!.reading, b!.reading), shape: shapeDistance(a!.reading, b!.reading) }
    }
    const became = [...after.keys()].filter((k) => !before.has(k))
    const stopped = [...before.keys()].filter((k) => !after.has(k) && rows.some((r) => r.id === k.split(' / ')[0]) && rows.some((r) => r.id === k.split(' / ')[1]))
    const changes = [
      `## ${half}: struck sounds as meant against as now`,
      '',
      `Confusable now: ${before.size}; as meant: ${after.size}.`,
      '',
      `### Become confusable as meant (${became.length})`,
      '',
      ...(became.length ? became.map((k) => `- ${k}: now ${line(pairOf(now, k))}, as meant ${line(after.get(k)!)}`) : ['- none']),
      '',
      `### Stop being confusable as meant (${stopped.length})`,
      '',
      ...(stopped.length ? stopped.map((k) => `- ${k}: now ${line(before.get(k)!)}, as meant ${line(pairOf(rows, k))}`) : ['- none']),
      '',
      `### Confusable either way (${[...after.keys()].filter((k) => before.has(k)).length})`,
      '',
      ...[...after.keys()].filter((k) => before.has(k)).map((k) => `- ${k}: now ${line(before.get(k)!)}, as meant ${line(after.get(k)!)}`),
      '',
    ].join('\n')
    writeFileSync(join(dir, `${half}.md`), `# The ${half}'s sounds, struck as meant\n\n${changes}\n${markdown(rows, half)}`)
    console.log(changes)
  } else if (!match) {
    const kept = new Set(rows.map((r) => `${fileOf(r.id)}.png`))
    for (const name of readdirSync(pictures)) if (!kept.has(name)) rmSync(join(pictures, name))
    writeFileSync(join(root, `docs/proof/sound/${half}.json`), `${JSON.stringify(rows.map((r) => ({ ...r, reading: { ...r.reading, lufs: Number.isFinite(r.reading.lufs) ? r.reading.lufs : null } })), null, 1)}\n`)
    if (half === 'night') writeFileSync(join(root, 'docs/proof/sound/night.md'), `# The night's sounds, measured\n\n${markdown(rows)}`)
    // The day's table is a section of docs/proof/sound/day.md, between its markers, under the prose written by hand.
    else writeFileSync(join(root, '.audit/s5/day-table.md'), markdown(rows, 'day'))
  }
  if ((!match && struck === 'now') || match === 'cues') console.log(markdown(rows, half).split('### ').slice(1).map((s) => `### ${s}`).join('\n'))
  // Sound nine: the rows matched, each against the others and against the measured table's rows (its .json), nearest first.
  else if (match) {
    const table = (JSON.parse(readFileSync(join(root, `docs/proof/sound/${half}.json`), 'utf8')) as Row[]).filter((r) => !rows.some((m) => m.id === r.id))
    for (const r of rows) {
      const n = nearest([...rows, ...table], r)
      if (n) console.log(`${r.id.padEnd(34)} nearest ${n.id} colour ${f(n.band)} + shape ${f(n.shape)}${n.band < NIGHT_PROOF.confuse.bandDb && n.shape < NIGHT_PROOF.confuse.shapeDb ? '  CONFUSABLE' : ''}`)
    }
  }
}
