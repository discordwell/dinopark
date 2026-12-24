/**
 * The night the game cuts to (R267, docs/design/round-13/one-night.md): the one night, from the zoo of a test park, from the island, and
 * again as it was left in this browser. It takes three seconds to lay, so it is laid in a worker, and what the player has before him
 * meanwhile is his builder's picture failing (`whileItIsLaid`): the owner's "your view fuzzing", at the moment the park goes.
 */
import { COMFORT } from '../../core/view/comfort.ts'
import type { BreachAct } from '../../contract/game.ts'
import type { MapSource } from '../../contract/paper.ts'
import type { Journey, Laying } from '../../contract/journey.ts'
import type { Cuttable } from '../../core/areas/night.ts'
import type { Laid, LayAsk } from './oneNight.worker.ts'

/** Whether the game's own big night goes across the island (R339), or stays on the landing: `&journey=1` in the address turns it on, `&journey=0` off, until this does. */
const JOURNEY_AT_THE_CUT = false
export const journeyOn = (params: URLSearchParams = new URLSearchParams(location.search)): boolean => (params.has('journey') ? params.get('journey') !== '0' : JOURNEY_AT_THE_CUT)

/** Asked of the worker, with what it worked out of the ground; on the page itself where no worker starts. */
function offThePage<T extends BreachAct | null>(ask: LayAsk, here: () => Promise<T>): Promise<T> {
  return new Promise<T>((done, fail) => {
    const worker = new Worker(new URL('./oneNight.worker.ts', import.meta.url), { type: 'module' })
    worker.onmessage = ({ data: { night, made } }: MessageEvent<Laid>) => {
      worker.terminate()
      if (night === null || made === null) return done(night as T)
      void Promise.all([import('../../core/ground/made.ts'), import('../../core/breach/posts.ts'), import('../../core/view/firstPersonView.ts')]).then(([{ haveMade }, { postsMade }, { sceneryMade }]) => {
        haveMade(night.level, made)
        postsMade(night.level, made.posts)
        sceneryMade(night.level, made.scenery)
        done(night as T)
      })
    }
    worker.onerror = () => (worker.terminate(), fail(new Error('the night could not be laid off the page')))
    worker.postMessage(ask)
  }).catch(here)
}

const asked = (cut: BreachAct, built?: MapSource): LayAsk => ({ cut, ...(built === undefined ? {} : { built: { pens: built.pens, grounds: built.grounds, terrain: built.terrain, kind: Array.from(built.kind) } }) })
/** What of the island a leg is laid from, and nothing that cannot be sent. */
const isleAsked = ({ seed, areas, bred, lost, day }: Cuttable, journey: Journey): LayAsk => ({ isle: { seed, areas, bred, ...(lost === undefined ? {} : { lost }), ...(day === undefined ? {} : { day }) }, journey })

/** The one night laid on a cut. */
export const layOneNight = (cut: BreachAct, built?: MapSource, how?: Laying): Promise<BreachAct> =>
  offThePage({ ...asked(cut, built), ...(how === undefined ? {} : { how }) }, async () => (await import('../../core/breach/oneNight.ts')).withOneNight(cut, { built, how }))

/** A leg of the night across the island (R339): its first, or one laid while he is still on the leg before. */
export const layNextLeg = (isle: Cuttable, journey: Journey): Promise<BreachAct> =>
  offThePage(isleAsked(isle, journey), async () => (await import('../../core/journey/legs.ts')).layLeg(isle, journey))

/** A night left in this browser (`encodeNight`'s text), on the cut it was laid on, as it stood (R313, R337); null where this build can make nothing of it. */
export const layNightLeft = (left: string, cut: BreachAct, built: MapSource): Promise<BreachAct | null> =>
  offThePage({ ...asked(cut, built), left }, async () => {
    const [{ withOneNight }, { openNight }] = await Promise.all([import('../../core/breach/oneNight.ts'), import('../../core/keep/nightKeep.ts')])
    return openNight(left, withOneNight(cut, { built }))
  })

/** The same for a night left on a leg of the journey: `journey` is the one written with it (nightKeep.ts `journeyIn`). */
export const layLegLeft = (left: string, isle: Cuttable, journey: Journey): Promise<BreachAct | null> =>
  offThePage({ ...isleAsked(isle, journey), left }, async () => {
    const [{ layLeg }, { openNight }] = await Promise.all([import('../../core/journey/legs.ts'), import('../../core/keep/nightKeep.ts')])
    return openNight(left, layLeg(isle, journey))
  })

/** Seconds the picture takes to go. */
const GOES = 0.9

/**
 * The builder's last picture fuzzes, tears and goes dark while `night` is being laid, and `start` is given it and says when its own first picture is up. It covers the page from the
 * call on, so what stood there is taken off after it and never before: the page's bare ground was seen between the two for a second.
 * `gone`: the picture has gone already (the control screen's glass is black, or there was none), and nothing shows through from the first frame.
 */
export function whileItIsLaid<T>(night: Promise<T>, start: (act: T) => void | Promise<void>, gone = false): void {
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
    // With the flashes made fewer the picture only goes dark (R338).
    const still = COMFORT.flash < 1
    const t = gone ? 1 : Math.min(1, (performance.now() - from) / 1000 / GOES)
    const { data, width } = picture
    // Bars that roll down it, snow in them, and the dark coming up behind.
    const roll = ((performance.now() - from) / 1000) * 1.7
    for (let k = 0; k < data.length; k += 4) {
      const y = Math.floor(k / 4 / width) / over.height
      const bar = Math.max(0, Math.sin((y * 2.3 - roll) * Math.PI * 2)) ** 3
      const snow = still ? 0.18 : Math.random()
      const lit = snow * (0.25 + 0.75 * bar) * (1 - 0.72 * t)
      data[k] = 150 * lit
      data[k + 1] = 178 * lit
      data[k + 2] = 186 * lit
      data[k + 3] = gone ? 255 : 255 * Math.min(1, t * (0.55 + 0.45 * bar) + t * t * 0.6)
    }
    ctx.putImageData(picture, 0, 0)
    frame = requestAnimationFrame(draw)
  }
  draw()
  void night.then((act) => {
    // The night is mounted under it, and it is gone with the night's first frame.
    void Promise.resolve(start(act)).finally(() => requestAnimationFrame(() => {
      cancelAnimationFrame(frame)
      over.remove()
    }))
  })
}
