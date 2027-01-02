/**
 * The night the game cuts to (R267, notes/design/round-13/one-night.md): the one night, from the zoo of a test park, from the island, and
 * again as it was left in this browser. It takes some seconds to lay, so it is laid in a worker, ahead of time where the rules know that it comes (`layAhead`), and what the player has
 * before him between the two is his builder's picture failing (`whileItIsLaid`): the owner's "your view fuzzing", at the moment the park goes.
 */
import { COMFORT } from '../../core/view/comfort.ts'
import type { BreachAct } from '../../contract/game.ts'
import type { MapSource } from '../../contract/paper.ts'
import type { Journey, Laying } from '../../contract/journey.ts'
import type { Cuttable } from '../../core/areas/night.ts'
import type { Isle } from '../../core/areas/state.ts'
import type { HeartId } from '../../core/data/areas.ts'
import { layAnyway } from '../../core/journey/layAnyway.ts'
import type { VisitKind } from '../../core/visit/lay.ts'
import type { Laid, LayAsk, LayWord, LIES_READY } from './oneNight.worker.ts'

/** Whether the game's own big night goes across the island (R339), or stays on the landing: since 2026-12-24, when a stranger had played it whole and said Yes (notes/play/far-4). `&journey=0` in the address: the landing alone. */
const JOURNEY_AT_THE_CUT = true
export const journeyOn = (params: URLSearchParams = new URLSearchParams(location.search)): boolean => (params.has('journey') ? params.get('journey') !== '0' : JOURNEY_AT_THE_CUT)

const newWorker = (): Worker => new Worker(new URL('./oneNight.worker.ts', import.meta.url), { type: 'module' })

/** The night that is laid before it is asked for. It stays in its worker: nothing of it comes to the page, which would stand still for it, until `offThePage` asks. */
interface Early { readonly worker: Worker; ask: LayAsk; ready: boolean }
let early: Early | null = null

/** Whether two asks are of one and the same thing, by what they hold and not by what is in it: every rule of the island that changes anything makes it anew. */
function isSame(a: LayAsk, b: LayAsk): boolean {
  if (!('isle' in a) || !('isle' in b) || a.left !== b.left) return false
  if (!(['seed', 'areas', 'bred', 'lost', 'day'] as const).every((k) => a.isle[k] === b.isle[k])) return false
  return 'area' in a ? 'area' in b && a.area === b.area : !('area' in b) && JSON.stringify(a.journey) === JSON.stringify(b.journey)
}

/** The night laid ahead on the island as it stands. Asked again for the same it does nothing; for another, what the night is cut from is looked at, and it is laid anew only where that is another too. */
export function layAhead(ask: LayAsk): void {
  if (early !== null && isSame(early.ask, ask)) return
  try {
    const mine: Early = early ?? { worker: newWorker(), ask, ready: false }
    if (mine !== early) {
      mine.worker.onmessage = () => { mine.ready = true }
      mine.worker.onerror = () => { mine.worker.terminate(); if (early === mine) early = null }
    }
    Object.assign(mine, { ask, ready: false })
    mine.worker.postMessage({ ask, ahead: true } satisfies LayWord)
    early = mine
  } catch { early = null }
}
/** Work begun ahead and not done is dropped; what lies ready stays. */
export function dropUnready(): void {
  if (early === null || early.ready) return
  early.worker.terminate()
  early = null
}

/** Asked of the worker, with what it worked out of the ground; on the page itself where no worker starts. `own`: of that one, and what was laid ahead is let lie. */
function offThePage<T extends BreachAct | null>(ask: LayAsk, here: () => Promise<T>, own?: () => Worker): Promise<T> {
  return new Promise<T>((done, fail) => {
    const had = own ? null : early
    if (!own) early = null
    const worker = own?.() ?? had?.worker ?? newWorker()
    worker.onmessage = ({ data }: MessageEvent<Laid | typeof LIES_READY>) => {
      if (data === 'ready') return
      worker.terminate()
      const { night, made } = data
      if (night === null || made === null) return done(night as T)
      void Promise.all([import('../../core/ground/made.ts'), import('../../core/breach/posts.ts'), import('../../core/view/firstPersonView.ts'), import('../../core/data/told.ts')]).then(([{ haveMade }, { postsMade }, { sceneryMade }, { hears }]) => {
        hears(made.told)
        haveMade(night.level, made)
        postsMade(night.level, made.posts)
        sceneryMade(night.level, made.scenery)
        done(night as T)
      })
    }
    worker.onerror = () => (worker.terminate(), fail(new Error('the night could not be laid off the page')))
    worker.postMessage((had !== null && isSame(had.ask, ask) ? { kept: true } : { ask }) satisfies LayWord)
  }).catch(here).then(logged)
}
/** The night as it came, and in the log what of his park the conversion could not say (core/convert). */
function logged<T extends BreachAct | null>(night: T): T {
  for (const what of night?.park.unsaid ?? []) console.error('the night was laid without', what)
  return night
}

/** Enough of the builder's park for the paper (core/paper/survey.ts); a zoo goes whole, for the sheet is a picture of it. */
const mapOf = (built: MapSource): MapSource => ('buildings' in built && built.asLeft === undefined ? built : (({ pens, grounds, terrain, kind, asLeft }) => ({ pens, grounds, terrain, kind: Array.from(kind), ...(asLeft === undefined ? {} : { asLeft }) }))(built))
/** What of the island a night is cut from, and nothing that cannot be sent. */
const isleOf = ({ seed, areas, bred, lost, day }: Cuttable): Cuttable => ({ seed, areas, bred, ...(lost === undefined ? {} : { lost }), ...(day === undefined ? {} : { day }) })
const asked = (isle: Cuttable, on: HeartId | Journey, left?: string): LayAsk => ({ isle: isleOf(isle), ...(typeof on === 'string' ? { area: on } : { journey: on }), ...(left === undefined ? {} : { left }) })

/** The one night laid on a cut. */
export const layOneNight = (cut: BreachAct, built?: MapSource, how?: Laying): Promise<BreachAct> =>
  offThePage({ cut, ...(built === undefined ? {} : { built: mapOf(built) }), ...(how === undefined ? {} : { how }) }, async () => (await import('../../core/breach/oneNight.ts')).withOneNight(cut, { built, how }))

/** The night on an island as it stands: on one of its areas, or a leg of the night across it (R339), its first or one laid while he is still on the leg before. */
export const layOnIsle = (isle: Cuttable, on: HeartId | Journey, /** Where no worker is to be had the page lays it, and stands still for it: not before this. */ dark?: Promise<void>): Promise<BreachAct> => offThePage(asked(isle, on), async () => (await dark, here(isle, on)))
/** The night of an area for one who only visits it (R444), begun at once: it takes some seconds, and he is on his way there meanwhile. `drop`: he goes another way, or not at all. */
export function layVisitTo(isle: Isle, area: HeartId, visit: VisitKind): { readonly night: Promise<BreachAct>; drop(): void } {
  // A worker of its own: the great night that is laid ahead stays where it is.
  let worker: Worker | null = null, dropped = false
  const own = (): Worker => (worker = newWorker())
  const night = offThePage<BreachAct>({ isle, area, visit }, async () => (dropped ? new Promise<BreachAct>(() => {}) : (await import('../../core/visit/lay.ts')).layVisit(isle, area, visit)), own)
  return { night, drop() { dropped = true; worker?.terminate() } }
}
/** The same laid ahead, for whoever asks for it with `layOnIsle` or `layIsleLeft`. */
export const layIsleAhead = (isle: Cuttable, on: HeartId | Journey, left?: string): void => layAhead(asked(isle, on, left))

/** A night left on an island in this browser (`encodeNight`'s text), on the area or the leg it was laid on, as it stood (R313, R337); null where this build can make nothing of it. `journey`: the one written with it (nightKeep.ts `journeyIn`). */
export const layIsleLeft = (left: string, isle: Cuttable, on: HeartId | Journey): Promise<BreachAct | null> =>
  offThePage(asked(isle, on, left), async () => (await import('../../core/keep/nightKeep.ts')).openNight(left, await here(isle, on, true)))

async function here(isle: Cuttable, on: HeartId | Journey, left = false): Promise<BreachAct> {
  // With the page from the first: each leg of a night asks for a worker, and where there is none to be had any more (a new version is out, the connection is gone) this is all there is between him and a shut gate (2027-01-01).
  if (typeof on !== 'string') return layAnyway(isle, on, left)
  const [{ withOneNight }, { cutArea }] = await Promise.all([import('../../core/breach/oneNight.ts'), import('../../core/areas/night.ts')])
  const { act, park } = cutArea(isle, on)!
  return withOneNight(act, { built: park })
}

/** Seconds the picture takes to go. */
const GOES = 0.9
/**
 * Seconds from the cut to the night's first picture, however soon the night lies there (2026-12-24): the picture is gone by 0.9 s, and then it is dark with snow in it for as long as one asks
 * himself once whether that was the game or the machine, and not twice. It goes on longer only while the night is truly not there.
 */
const HOLDS = 2.5

/**
 * The builder's last picture fuzzes, tears and goes dark while `night` is being laid, and `start` is given it and says when its own first picture is up. It covers the page from the
 * call on, so what stood there is taken off after it and never before: the page's bare ground was seen between the two for a second.
 * `gone`: the picture has gone already (the control screen's glass is black, or there was none), and nothing shows through from the first frame. `start` is told besides when the night's
 * first picture is due (`HOLDS`): it is built before that and begins then, and not unseen. `holds`: 0 for a page whose clock is moved by hand.
 * `fails`: no night could be laid, or not begun, for whatever reason: whoever asked for it puts him back where he was (till 2026-12-28 he sat before the snow for good).
 */
export function whileItIsLaid<T>(night: Promise<T>, start: (act: T, due: Promise<void>) => void | Promise<void>, gone = false, holds: number = HOLDS, fails?: () => void): void {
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
  const due = holds > 0 ? new Promise<void>((done) => setTimeout(done, holds * 1000)) : Promise.resolve()
  const lifts = (): void => void requestAnimationFrame(() => {
    cancelAnimationFrame(frame)
    over.remove()
  })
  void night.then((act) => {
    // The night is mounted under it, and it is gone with the night's first frame.
    const begun = start(act, due)
    void Promise.all([begun, due]).finally(lifts)
  }).catch((why: unknown) => {
    console.error('no night could be laid', why)
    lifts()
    fails?.()
  })
}
