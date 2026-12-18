/**
 * Unit `soundpage`. The night's sounds as the test page lists them: each row of night.ts with a button
 * that plays it, its line of the measured table (docs/proof/sound/night.json, written by
 * `node tools/sound/table.ts`) and its spectrogram (docs/proof/sound/night/<row>.png). A row the
 * table has not measured yet says so instead of showing an old reading.
 */
import measured from '../../docs/proof/sound/night.json'
import { NIGHT_PROOF } from '../core/data/sound.ts'
import { fileOf, NIGHT_SOUNDS } from './night.ts'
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

const READINGS = new Map((measured as readonly Measured[]).map((m) => [m.id, m.reading]))
const PICTURES = import.meta.glob('../../docs/proof/sound/night/*.png', { query: '?url', import: 'default', eager: true }) as Record<string, string>
/** The picture's file name, as table.ts writes it. */
const pictureOf = (id: string): string | undefined => PICTURES[`../../docs/proof/sound/night/${fileOf(id)}.png`]
const f = (x: number | null, d = 1): string => (x !== null && Number.isFinite(x) ? x.toFixed(d) : '-inf')

const COLUMNS = ['', 'tells', 'raised by', 'reach in the rules', 'deserves', 'length s', 'peak dBFS', 'LUFS', 'max', 'laptop max', 'band Hz', 'centre Hz', 'attack ms', 'picture']

export function nightList(play: (button: HTMLButtonElement, timeline: Timeline) => void): readonly HTMLElement[] {
  const P = NIGHT_PROOF.picture
  const about = Object.assign(document.createElement('p'), {
    textContent: `Each alone in the night's space, a placed one ${NIGHT_PROOF.aheadMetres} m ahead, as docs/proof/sound/night.md measures it (LUFS over its length, max over its loudest 400 ms). Each picture runs ${P.lowHz} Hz to ${P.highHz / 1000} kHz from bottom to top on a log scale, ${P.pxPerSecond} px a second, ${P.rangeDb} dB of colour.`,
  })
  const wrap = document.createElement('div')
  wrap.className = 'table'
  const table = document.createElement('table')
  const head = table.createTHead().insertRow()
  for (const c of COLUMNS) head.append(Object.assign(document.createElement('th'), { textContent: c }))
  const body = table.createTBody()
  for (const row of NIGHT_SOUNDS) {
    const tr = body.insertRow()
    tr.id = `night-${row.id}`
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
