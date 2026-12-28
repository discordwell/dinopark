/**
 * The sheets of a night as the page has them: asked for once, printed beside the page (print.worker.ts), and there from the first moment as far as they are printed. Where a browser gives a worker no card
 * the page prints them itself, in the same steps.
 */
import type { WebGLRenderer } from 'three'
import type { IslePaper, ParkPaper } from '../../contract/paper.ts'
import { groundOnce } from '../builder/dayGround.ts'
import { PEN_FACES } from './ink.ts'
import type { Press } from './press.ts'
import { atSize, print, shapeOf, type Asked, type Piece } from './print.ts'
import type { Ask, Told } from './print.worker.ts'
import { loadFaces, SHEET, type Printed, type SheetShape } from './sheet.ts'

/** A sheet as far as it is printed: the area he is in, or on the back of it the island (R342). */
export interface MadeSheet {
  readonly shape: SheetShape
  readonly isle?: true
  /** Its own pixels. */
  readonly width: number
  readonly height: number
  /** What there is of it, each place at each size once: the last that was printed there. */
  readonly pieces: ReadonlyMap<string, Piece>
  /** Told the key of every piece that comes from now on, until it says it is gone. */
  told(piece: (key: string) => void): () => void
  /** What is printed on it: nothing yet, until it is `done`. */
  printed(): Printed
  readonly done: Promise<void>
}

const NOTHING: Printed = { words: [], things: [] }
/** Of the last nights' sheets: how long each step held the card, and when each was done, for the tools (tools/paper/steady.ts). */
const steps: [ms: number, what: string][] = [], dones: number[] = []
Object.assign(globalThis, { __paperSteps: steps, __paperDone: dones })

interface Making { readonly made: MadeSheet; came(pieces: readonly Piece[]): void; ends(printed: Printed): void; readonly asked: Asked }
function making(asked: Asked, width: number): Making {
  const pieces = new Map<string, Piece>(), listeners = new Set<(key: string) => void>(), shape = shapeOf(asked)
  let printed = NOTHING, end: () => void = () => {}
  const done = new Promise<void>((yes) => { end = yes })
  return {
    asked,
    made: { shape, ...('isle' in asked ? { isle: true as const } : {}), width, height: Math.round((width * shape.height) / shape.width), pieces, told(f) { listeners.add(f); return () => void listeners.delete(f) }, printed: () => printed, done },
    came(all) {
      for (const p of all) {
        const key = `${p.size}:${p.x}:${p.y}`
        pieces.get(key)?.image.close()
        pieces.set(key, p)
        for (const f of listeners) f(key)
      }
    },
    ends(all) { printed = all; dones.push(performance.now()); end() },
  }
}

/** The one press of the page. */
let worker: Worker | null | undefined, alone = false, next = 0
const now = new Map<number, Making>()
/** Prints on the page itself, one after another. */
let queue: Promise<void> = Promise.resolve()
function here(renderer: WebGLRenderer, m: Making): void {
  const press: Press = { renderer, ground: groundOnce, alone: () => alone, told: (ms, what) => void steps.push([ms, what]) }
  queue = queue.then(async () => m.ends(await print(press, m.asked, m.made.width, (p) => m.came(p)))).catch((error: unknown) => console.warn('the map did not print', error))
}

function begin(renderer: WebGLRenderer, asked: Asked): MadeSheet {
  const m = making(asked, Math.min(SHEET.pixels, renderer.capabilities.maxTextureSize)), id = next++
  // The pen writes on the page itself, in its own hand.
  void loadFaces(PEN_FACES)
  if (worker === undefined) {
    try { worker = typeof OffscreenCanvas === 'undefined' ? null : new Worker(new URL('./print.worker.ts', import.meta.url), { type: 'module' }) } catch { worker = null }
    const fails = (why: unknown): void => {
      console.warn('the map is printed on the page:', why)
      worker?.terminate()
      worker = null
      for (const left of now.values()) here(renderer, left)
      now.clear()
    }
    if (worker !== null) {
      worker.onerror = (e) => { e.preventDefault(); fails(e.message) }
      worker.onmessage = ({ data }: MessageEvent<Told>) => {
        if ('step' in data) { steps.push([data.step, data.what]); if (steps.length > 20_000) steps.splice(0, 10_000); return }
        if ('fails' in data) return fails(data.fails)
        const at = now.get(data.id)
        if (at === undefined) return
        if ('pieces' in data) return at.came(data.pieces)
        now.delete(data.id)
        at.ends(data.printed)
      }
      worker.postMessage({ alone } satisfies Ask)
    }
  }
  if (worker === null) here(renderer, m)
  else { now.set(id, m); worker!.postMessage({ id, print: asked, pixels: m.made.width } satisfies Ask) }
  return m.made
}

/** Whether the page draws nothing else that anybody waits for: then the printing takes the card whole, else a few milliseconds at a time (press.ts). */
export function pressAlone(is: boolean): void {
  alone = is
  worker?.postMessage({ alone } satisfies Ask)
}

/** One sheet a park in a page's life: a night begun again does not print it again. */
const areas = new WeakMap<ParkPaper, MadeSheet>()
/** The back of the paper, printed once a night: every leg of it is handed the same island anew. */
let isle: { readonly of: string; readonly made: MadeSheet } | null = null

/** What is on the board: the area he is in on top and the island on the back, on a road the island alone (R342), as far as each is printed. */
export function sheetsOf(renderer: WebGLRenderer, paper: ParkPaper | undefined, back: IslePaper | undefined): readonly MadeSheet[] {
  const out: MadeSheet[] = []
  if (paper?.asLeft !== undefined) {
    let made = areas.get(paper)
    if (made === undefined) areas.set(paper, (made = begin(renderer, { area: paper })))
    out.push(made)
  }
  if (back?.asLeft !== undefined) {
    const key = JSON.stringify(back)
    if (isle?.of !== key) isle = { of: key, made: begin(renderer, { isle: back }) }
    out.push(isle.made)
  }
  return out
}

/** The night is off the page: what printed for it goes, and a sheet it had not done is begun anew the next time. */
export function pressGone(): void {
  worker?.terminate()
  worker = worker === null ? null : undefined
  for (const { asked } of now.values()) if ('area' in asked) areas.delete(asked.area); else isle = null
  now.clear()
}

/** The sheet as one picture at one of its sizes, for whatever shows it small (fp/mapFace.ts) and for the tools. */
export function wholeOf(sheet: MadeSheet, size: number): HTMLCanvasElement {
  const canvas = document.createElement('canvas'), height = atSize(sheet.height, size)
  canvas.width = atSize(sheet.width, size)
  canvas.height = height
  const ctx = canvas.getContext('2d')!
  // Its rows are kept from the lowest up, as the card has them.
  ctx.translate(0, height)
  ctx.scale(1, -1)
  for (const p of sheet.pieces.values()) if (p.size === size) ctx.drawImage(p.image, p.x, p.y)
  return canvas
}
