/**
 * Unit `soundpage`. The night's sounds as the test page lists them: each row of night.ts with a button
 * that plays it, its line of the measured table (docs/proof/sound/night.json, written by
 * `node tools/sound/table.ts`) and its spectrogram (docs/proof/sound/night/<row>.png). A row the
 * table has not measured yet says so instead of showing an old reading.
 */
import measured from '../../docs/proof/sound/night.json'
import measuredDay from '../../docs/proof/sound/day.json'
import { NIGHT_PROOF } from '../core/data/sound.ts'
import { BED_SECONDS, DAY_SOUNDS } from './day.ts'
import { fileOf, NIGHT_SOUNDS, type NightSound } from './night.ts'
import type { Timeline } from './timeline.ts'

interface Measured {
  readonly id: string
  readonly reading: {
    readonly length: number
    readonly peakDb: number
    readonly lufs: number | null
    readonly max: number
    readonly laptop: number
    readonly band: number
    readonly centreHz: number
    readonly attack: number
  }
}

const PICTURES = {
  night: import.meta.glob('../../docs/proof/sound/night/*.png', { query: '?url', import: 'default', eager: true }) as Record<string, string>,
  day: import.meta.glob('../../docs/proof/sound/day/*.png', { query: '?url', import: 'default', eager: true }) as Record<string, string>,
}
const f = (x: number | null, d = 1): string => (x !== null && Number.isFinite(x) ? x.toFixed(d) : '-inf')

const COLUMNS = ['', 'tells', 'raised by', 'reach in the rules', 'deserves', 'length s', 'peak dBFS', 'LUFS', 'max', 'laptop max', 'band Hz', 'centre Hz', 'attack ms', 'picture']

export function nightList(play: (button: HTMLButtonElement, timeline: Timeline) => void): readonly HTMLElement[] {
  const P = NIGHT_PROOF.picture
  return proofList('night', NIGHT_SOUNDS, measured as readonly Measured[], play, `Each alone in the night's space, a placed one ${NIGHT_PROOF.aheadMetres} m ahead, as docs/proof/sound/night.md measures it (LUFS over its length, max over its loudest 400 ms). Each picture runs ${P.lowHz} Hz to ${P.highHz / 1000} kHz from bottom to top on a log scale, ${P.pxPerSecond} px a second, ${P.rangeDb} dB of colour.`)
}

/** Round five: the first half's sounds, as docs/proof/sound/day.md measures them. */
export function dayList(play: (button: HTMLButtonElement, timeline: Timeline) => void): readonly HTMLElement[] {
  return proofList('day', DAY_SOUNDS, measuredDay as readonly Measured[], play, `Each cue alone in the day's space as the builder plays it, each bed its first ${BED_SECONDS} s, as docs/proof/sound/day.md measures them (LUFS over its length, max over its loudest 400 ms). "deserves" runs from 1, a verdict, to 5, the hand's ticks and the bed.`)
}

function proofList(half: 'night' | 'day', rows: readonly NightSound[], readings: readonly Measured[], play: (button: HTMLButtonElement, timeline: Timeline) => void, text: string): readonly HTMLElement[] {
  const READINGS = new Map(readings.map((m) => [m.id, m.reading]))
  const pictureOf = (id: string): string | undefined => PICTURES[half][`../../docs/proof/sound/${half}/${fileOf(id)}.png`]
  const about = Object.assign(document.createElement('p'), { textContent: text })
  const wrap = document.createElement('div')
  wrap.className = 'table'
  const table = document.createElement('table')
  const head = table.createTHead().insertRow()
  for (const c of COLUMNS) head.append(Object.assign(document.createElement('th'), { textContent: c }))
  const body = table.createTBody()
  for (const row of rows) {
    const tr = body.insertRow()
    tr.id = `${half}-${row.id}`
    const button = Object.assign(document.createElement('button'), { textContent: row.id })
    button.addEventListener('click', () => play(button, row.make()))
    tr.insertCell().append(button)
    for (const text of [row.tells, row.event, row.reach, String(row.deserves)]) tr.insertCell().textContent = text
    const g = READINGS.get(row.id)
    if (!g) {
      const cell = tr.insertCell()
      cell.colSpan = COLUMNS.length - 5
      cell.className = 'unmeasured'
      cell.textContent = 'not measured yet: node tools/sound/table.ts'
      continue
    }
    for (const text of [f(g.length, 2), f(g.peakDb), f(g.lufs), f(g.max), f(g.laptop), String(g.band), String(Math.round(g.centreHz)), String(Math.round(g.attack * 1000))]) {
      const cell = tr.insertCell()
      cell.className = 'n'
      cell.textContent = text
    }
    const picture = pictureOf(row.id)
    const cell = tr.insertCell()
    if (picture) cell.append(Object.assign(document.createElement('img'), { src: picture, alt: `spectrogram of ${row.id}`, loading: 'lazy' }))
  }
  wrap.append(table)
  return [about, wrap]
}
