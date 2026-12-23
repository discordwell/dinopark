/**
 * Which night the game cuts to (R267, docs/design/round-13/one-night.md). The one night (`&way=map&night=one` on the test page) is built and
 * stands ready here; until the coordinating session changes the default the game's own cut plays the night it has. This file is the whole of the
 * change: `ONE_NIGHT_AT_THE_CUT` true, and the zoo's cut (main.ts), the running zoo's (running/runDay.ts), the island's (areas/isleDay.ts) and a night saved
 * in the browser are all the one night. Undo: false. Off, nothing of it is loaded.
 *
 * It takes three seconds to lay, so it is laid in a worker, and what the player has before him meanwhile is his builder's picture failing
 * (`whileItIsLaid`): the owner's "your view fuzzing", at the moment the park goes.
 */
import type { BreachAct } from '../../contract/game.ts'
import type { MapSource } from '../../contract/paper.ts'
import type { LayAgain } from '../../core/save.ts'

export const ONE_NIGHT_AT_THE_CUT = false as boolean

export interface CutNight {
  /** The night the cut made, as the game plays it: at once, or as soon as it is laid. `was`: how this cut's night is laid while it is not the one night (none: as it was cut). */
  lay(cut: BreachAct, built?: MapSource, was?: (cut: BreachAct) => BreachAct): BreachAct | Promise<BreachAct>
  /** How a saved one is laid again (src/core/save.ts); none where the game plays the night as it was. */
  readonly again?: LayAgain
}

/** Fetched once, before anything can cut to it. */
export async function cutNight(on = ONE_NIGHT_AT_THE_CUT): Promise<CutNight> {
  if (!on) return { lay: (cut, _built, was) => (was === undefined ? cut : was(cut)) }
  const { oneNightAgain } = await import('../../core/breach/oneNight.ts')
  return { lay: (cut, built) => layOneNight(cut, built), again: oneNightAgain }
}

/** The one night laid on a cut in a worker; on the page itself where no worker starts. */
export function layOneNight(cut: BreachAct, built?: MapSource): Promise<BreachAct> {
  const plain = built === undefined ? undefined : { pens: built.pens, grounds: built.grounds, terrain: built.terrain, kind: Array.from(built.kind) }
  return new Promise<BreachAct>((done, fail) => {
    const worker = new Worker(new URL('./oneNight.worker.ts', import.meta.url), { type: 'module' })
    worker.onmessage = ({ data }: MessageEvent<BreachAct>) => (worker.terminate(), done(data))
    worker.onerror = () => (worker.terminate(), fail(new Error('the night could not be laid off the page')))
    worker.postMessage({ cut, ...(plain === undefined ? {} : { built: plain }) })
  }).catch(async () => (await import('../../core/breach/oneNight.ts')).withOneNight(cut, { built }))
}

/** Seconds the picture takes to go. */
const GOES = 0.9

/**
 * The builder's last picture fuzzes, tears and goes dark while `night` is being laid, and `start` is given it. The page's canvas stays as it was last drawn under it.
 */
export function whileItIsLaid(night: Promise<BreachAct>, start: (act: BreachAct) => void): void {
  const over = document.createElement('canvas')
  over.width = 240
  over.height = 150
  Object.assign(over.style, { position: 'fixed', inset: '0', width: '100%', height: '100%', imageRendering: 'pixelated', zIndex: '40', pointerEvents: 'none' })
  document.body.append(over)
  const ctx = over.getContext('2d')!
  const picture = ctx.createImageData(over.width, over.height)
  const from = performance.now()
  let frame = 0
  const draw = (): void => {
    const t = Math.min(1, (performance.now() - from) / 1000 / GOES)
    const { data, width } = picture
    // Bars that roll down it, snow in them, and the dark coming up behind.
    const roll = ((performance.now() - from) / 1000) * 1.7
    for (let k = 0; k < data.length; k += 4) {
      const y = Math.floor(k / 4 / width) / over.height
      const bar = Math.max(0, Math.sin((y * 2.3 - roll) * Math.PI * 2)) ** 3
      const snow = Math.random()
      const lit = snow * (0.25 + 0.75 * bar) * (1 - 0.72 * t)
      data[k] = 150 * lit
      data[k + 1] = 178 * lit
      data[k + 2] = 186 * lit
      data[k + 3] = 255 * Math.min(1, t * (0.55 + 0.45 * bar) + t * t * 0.6)
    }
    ctx.putImageData(picture, 0, 0)
    frame = requestAnimationFrame(draw)
  }
  draw()
  void night.then((act) => {
    // The night is mounted under it, and it is gone with the night's first frame.
    start(act)
    requestAnimationFrame(() => {
      cancelAnimationFrame(frame)
      over.remove()
    })
  })
}
