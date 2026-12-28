/** The sheets printed off the page's own thread, on a card of its own making (sheets.ts): the scenes of the day are built here, their programs made, and what is printed is read back here. */
import './pageless.ts'
import { WebGLRenderer } from 'three'
import { reliefUnder } from '../../core/areas/relief.ts'
import { made } from '../builder/dayGround.ts'
import { warmed } from './dayPicture.ts'
import type { Press } from './press.ts'
import { print, type Asked, type Piece } from './print.ts'
import type { Printed } from './sheet.ts'

/** What the page says: print this (`id` its number), or whether anybody plays now. */
export type Ask = { readonly id: number; readonly print: Asked; readonly pixels: number } | { readonly alone: boolean }
/** And what it is told: pieces of a sheet; the whole of it done; a step's time on the card; or that this thread has no card. */
export type Told = { readonly id: number; readonly pieces: readonly Piece[] } | { readonly id: number; readonly printed: Printed } | { readonly step: number; readonly what: string } | { readonly fails: string }

const thread = self as unknown as { onmessage: ((e: MessageEvent<Ask>) => void) | null; postMessage(told: Told, hand?: Transferable[]): void }
let alone = false, press: Press | null = null, queue: Promise<void> | null = null

function pressOf(): Press {
  if (press !== null) return press
  const renderer = new WebGLRenderer({ canvas: new OffscreenCanvas(4, 4) as unknown as HTMLCanvasElement, antialias: false, alpha: true, stencil: true, powerPreference: 'high-performance' })
  press = {
    renderer, alone: () => alone, told: (ms, what) => thread.postMessage({ step: ms, what }),
    ground: async (of) => {
      // Ground no night can be cut from yet is level (builder/dayGround.worker.ts).
      try { const relief = reliefUnder(of); return relief && made(relief) } catch { return null }
    },
  }
  return press
}

thread.onmessage = ({ data }) => {
  if ('alone' in data) alone = data.alone
  // The card's programs first, before anything is asked for: that is in the dark.
  queue ??= warmed(pressOf()).catch((error: unknown) => thread.postMessage({ fails: String(error) }))
  if ('alone' in data) return
  const { id, print: asked, pixels } = data
  queue = queue.then(async () => {
    try {
      const printed = await print(pressOf(), asked, Math.min(pixels, pressOf().renderer.capabilities.maxTextureSize), (pieces) => thread.postMessage({ id, pieces }, pieces.map((p) => p.image)))
      thread.postMessage({ id, printed })
    } catch (error) { thread.postMessage({ fails: String(error) }) }
  })
}
