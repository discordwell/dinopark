// The page tools/paper/print.ts opens: prints a park's map or an island's (src/game/paper) as the hands would have it, and hands the pictures and what was
// printed where back. Served by the tool's own Vite; it is no page of the game's build.
import { WebGLRenderer } from 'three'
import type { IslePaper, ParkPaper } from '../../src/contract/paper.ts'
import { pressAlone, sheetsOf, wholeOf, type MadeSheet } from '../../src/game/paper/sheets.ts'
import { createPictures, type PictureOf } from '../../src/game/paper/pictures.ts'
import { SIZE, type Printed } from '../../src/game/paper/sheet.ts'

const renderer = new WebGLRenderer({ antialias: true, alpha: true, stencil: true })
document.body.append(renderer.domElement)
let last: HTMLCanvasElement | null = null
// Nobody plays here: it takes the card whole, unless the address says otherwise.
pressAlone(!new URLSearchParams(location.search).has('played'))

/** How long it took, and the longest the page stood still meanwhile: what a night that goes on beside it would feel. */
async function timed(make: () => readonly MadeSheet[]): Promise<{ readonly printed: Printed; readonly ms: number; readonly still: readonly number[]; readonly width: number; readonly height: number; readonly card: string }> {
  const began = performance.now(), gaps: number[] = []
  let beat = began, on = true
  const channel = new MessageChannel()
  channel.port1.onmessage = () => { const now = performance.now(); if (now - beat > 30) gaps.push(Math.round(now - beat)); beat = now; if (on) channel.port2.postMessage(0) }
  channel.port2.postMessage(0)
  const [made] = make()
  await made!.done
  last = wholeOf(made!, 0)
  on = false
  const gl = renderer.getContext(), info = gl.getExtension('WEBGL_debug_renderer_info')
  return { printed: made!.printed(), ms: performance.now() - began, still: gaps.sort((a, b) => b - a).slice(0, 8), width: last.width, height: last.height, card: info ? String(gl.getParameter(info.UNMASKED_RENDERER_WEBGL)) : '' }
}

const api = {
  size: SIZE,
  print: (paper: ParkPaper) => timed(() => sheetsOf(renderer, paper, undefined)),
  isle: (isle: IslePaper) => timed(() => sheetsOf(renderer, undefined, isle)),
  /** A part of the last sheet, shares of it from its top left, `out` pixels across. */
  part(x: number, y: number, w: number, h: number, out: number): string {
    const from = last!
    const canvas = document.createElement('canvas')
    canvas.width = Math.round(out)
    canvas.height = Math.round((out * h * from.height) / (w * from.width))
    const ctx = canvas.getContext('2d')!
    ctx.imageSmoothingQuality = 'high'
    // Brought down by halves, as the screen's own smaller copies of it are.
    let source: HTMLCanvasElement = from
    while (source.width * w > canvas.width * 2) {
      const half = document.createElement('canvas')
      half.width = Math.round(source.width / 2)
      half.height = Math.round(source.height / 2)
      const c = half.getContext('2d')!
      c.imageSmoothingQuality = 'high'
      c.drawImage(source, 0, 0, half.width, half.height)
      source = half
    }
    ctx.drawImage(source, x * source.width, y * source.height, w * source.width, h * source.height, 0, 0, canvas.width, canvas.height)
    return canvas.toDataURL('image/png')
  },
  /** One of the kit's pictures alone, on grey. */
  picture: (of: PictureOf): string => createPictures(renderer).take(of).canvas.toDataURL('image/png'),
}
declare global {
  interface Window { __paper?: typeof api }
}
window.__paper = api
