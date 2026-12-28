/**
 * The island's days with the night in them (R274): the island on its clock, the big one when it comes, the night on the
 * area where the player's chair is, and the morning after on the same island. Every way onto the island opens it here: the game
 * itself (running/runDay.ts), and the test page's `?areas=1` (startAreas.ts).
 */
import type { BreachAct } from '../../contract/game.ts'
import { bigPutOff, bigSoon, chairIn } from '../../core/areas/bigOne.ts'
import { areaNight } from '../../core/areas/night.ts'
import { enterIsle, type IsleRun } from '../../core/areas/run.ts'
import { encodeIsle, openIsle, type IsleAsLeft } from '../../core/keep/isleKeep.ts'
import { cameHome } from '../../core/areas/crew.ts'
import type { Isle, ZooLeft } from '../../core/areas/state.ts'
import type { Journey } from '../../contract/journey.ts'
import type { HeartId } from '../../core/data/areas.ts'
import { encodeNight, journeyIn } from '../../core/keep/nightKeep.ts'
import { heartAssets } from '../../assets/looks/brochure/areas/nightHeart.ts'
import { registerAssets } from '../../assets/registry.ts'
import type { Stage } from '../../gfx/stage.ts'
import { allTheFallen, dropUnready, journeyOn, keptBy, layIsleAhead, layIsleLeft, layOnIsle, legsOf, morningsOf, nightDeeds, nightReportOf, playNight, startJourney, whileItIsLaid } from '../app/nightPage.ts'
import type { Hung, Keepsake, Photo, Says } from '../app/gameSave.ts'
import { hasNowBeen } from '../front/settings.ts'
import { SAYS_ISLE, SAYS_NIGHT } from './areasWords.ts'
import { openAreas, type AreasHooks } from './areasGame.ts'

declare global {
  interface Window { __areas?: AreasHooks }
}

/** Where the island is kept while it is played, and the night on it: both as text (gameSave.ts `Stands`). */
export interface IsleKeeper {
  readonly works: () => boolean
  readonly island: (isle: string, says: Says) => void
  readonly night: (isle: string, night: string, says: Says) => void
  /** What it looks like, each morning. */
  readonly picture?: (photo: Photo) => void
  /** The pictures he took and hung (R400); and all that hang now, false where there is no room for them. */
  readonly wall?: () => readonly Hung[]
  readonly hangs?: (all: readonly Hung[]) => boolean
  /** The photograph of the last day of his own (R388): the one there is, and one as it is taken. */
  readonly ownDay?: () => Keepsake | null
  readonly keepsOwnDay?: (kept: Keepsake) => void
  /** The photograph of the town's last day, with the place he has given it (D295). */
  readonly keeps?: (kept: Keepsake) => void
  /** The town's picture of the zoo he left, till it has come (R420). */
  readonly left?: () => Keepsake | null
  readonly keepsLeft?: (left: Keepsake | null) => void
  /** The letters of the inbox (src/game/bar/inbox.ts). */
  readonly inbox?: () => string | null
  readonly keepsInbox?: (text: string | null) => void
}

export interface IsleDayStart {
  readonly seed: number
  readonly headless: boolean
  /** The zoo it is landed with, or the island it goes on from. */
  readonly zoo: ZooLeft
  readonly isle?: Isle | undefined
  readonly left?: IsleAsLeft | undefined
  /** `encodeNight`'s text of the night it was left in the middle of; `left` is then the island at its cut. */
  readonly night?: string | undefined
  readonly keep?: IsleKeeper | undefined
  /** The photograph of the town's last day: it hangs where he comes in (R382). */
  readonly keepsake?: Keepsake | null
  /** The town's picture of the zoo he has just left, to come some mornings on (R420); absent: the one that is kept, or none. */
  readonly fromTown?: Keepsake | null
  /** The tower was spoken of in the zoo. */
  readonly towerTold?: boolean
}

export { openIsle }
export { beforeSquares } from '../../core/keep/isleKeep.ts'

/** Where a night on the island as it stands is: across it from its first area on (R339), or on the area the chair is in. */
const nightOn = (isle: Isle): HeartId | Journey => (journeyOn() ? startJourney(isle) : chairIn(isle))
/** Where one that was left is; one kept from before there was a journey is on the chair's area alone, and is played there to its end. */
const leftOn = (isle: Isle, night: string): HeartId | Journey => journeyIn(night, isle) ?? chairIn(isle)

/** A machine with fewer cores than this has none to spare while the island moves: it does nothing ahead but at a pause. */
const SPARE = 4
/**
 * What the night needs is worked out ahead of it, beside the game (cutNight.ts `layAhead`): as the month before it begins, again as its own does and as it comes if the island is another by then, and at every pause on
 * a machine with few cores. Nothing of it is said, seen or heard, and the page does nothing for it but ask. `still`: the island stands.
 */
function workAhead({ isle, cut }: IsleRun, still: boolean): void {
  if (!still && (navigator.hardwareConcurrency || SPARE) < SPARE) return dropUnready()
  if (cut || bigSoon(isle)) layIsleAhead(isle, nightOn(isle))
}
/** The same for a night that was left, while the title stands before it. */
export const workAheadLeft = ({ run: { isle } }: IsleAsLeft, night: string): void => layIsleAhead(isle, leftOn(isle, night), night)

export function playIsleDay(stage: Stage, start: IsleDayStart): void {
  registerAssets(heartAssets)
  const { keep } = start
  const textOf = (isle: IsleAsLeft): string => encodeIsle(isle, Date.now())
  let game: AreasHooks | null = null, taken: Keepsake | null = keep?.ownDay?.() ?? null, photo: Keepsake | null = start.keepsake ?? null, fromTown: Keepsake | null = start.fromTown ?? keep?.left?.() ?? null
  if (start.fromTown) keep?.keepsLeft?.(start.fromTown)
  const play = (from: Pick<IsleDayStart, 'zoo' | 'isle' | 'left'>): void => {
    game = openAreas(stage, { seed: start.seed, headless: start.headless, ...from, keepsake: photo, onKeepsake: (kept) => { photo = kept; keep?.keeps?.(kept) }, fromTown, onTown: () => { fromTown = null; keep?.keepsLeft?.(null) }, ownDay: taken, onOwnDay: (kept) => { taken = kept; keep?.keepsOwnDay?.(kept) }, ...(keep ? { onKeep: (isle) => keep.island(textOf(isle), SAYS_ISLE(isle.run)), onPicture: keep.picture, inbox: keep.inbox?.() ?? null, onInbox: keep.keepsInbox, wall: keep.wall?.() ?? [], onHang: keep.hangs } : {}), towerTold: start.towerTold, onCut: toNight, ...(start.headless ? {} : { onSoon: workAhead }) })
    window.__areas = game
  }
  const toNight = (r: IsleRun): void => {
    if (!start.headless) void Promise.resolve(stage.renderer.domElement.requestPointerLock()).catch(() => {})
    const { isle } = r
    // The glass of the control screen is black by now.
    whileItIsLaid(layOnIsle(isle, nightOn(isle)), (night, due) => playTheNight(r, night, !start.headless, due), true, start.headless ? 0 : undefined, () => putOff(r))
    game?.dispose()
    game = null
    window.__areas = undefined
  }
  /** No night could be laid, or not the next part of it: he is over his island again, on the evening it was cut from. */
  const putOff = (r: IsleRun): void => {
    bigPutOff(r)
    const left: IsleAsLeft = { run: r }
    keep?.island(textOf(left), SAYS_ISLE(r))
    play({ zoo: start.zoo, left })
  }
  /** The night cut from the island `r`, new or as it was left, and the morning after it. */
  const playTheNight = (r: IsleRun, night: BreachAct, byClick: boolean, due: Promise<void>): Promise<void> => {
    const isle = textOf({ run: r }), says = SAYS_NIGHT(r)
    let after: IsleAsLeft | null = null
    const app = playNight(stage, night, {
      headless: start.headless,
      byClick,
      due,
      ...(night.journey === undefined ? {} : { legs: legsOf(r.isle, () => setTimeout(() => { app.dispose(); window.__dino = undefined; putOff(r) })) }),
      saving: keep && keptBy((act) => keep.night(isle, encodeNight(act, Date.now()), says), keep.works),
      morning: {
        ended(level, card, journey) {
          // R339: of every area the night went through.
          const mornings = journey === undefined ? [] : morningsOf(r.isle, journey, card), [first, ...others] = mornings
          const report = first?.report ?? nightReportOf(areaNight(r.isle, chairIn(r.isle))!.park, level, card)
          enterIsle(r, { tick: r.tick, kind: 'morning', report, ...(others.length === 0 ? {} : { others }), ...(journey === undefined ? {} : { deeds: nightDeeds(r.isle, journey, card, r.isle.day) }), crew: cameHome(card, journey), ...(journey?.litter ? { litter: journey.litter } : {}) })
          if (!start.headless) hasNowBeen('through')
          after = { run: r, night: first === undefined ? report : { ...report, fallen: allTheFallen(mornings) } }
          keep?.island(textOf(after), SAYS_ISLE(r))
          return []
        },
        go() {
          app.dispose()
          window.__dino = undefined
          if (after) play({ zoo: start.zoo, left: after })
        },
      },
    })
    return app.settled
  }
  const { left, night } = start
  if (!left || night === undefined) return play(start)
  // One this build can make nothing of is lost: the evening it was cut from is played again, and cuts to a new one.
  const { isle } = left.run
  whileItIsLaid(layIsleLeft(night, isle, leftOn(isle, night)), (laid, due) => (laid ? playTheNight(left.run, laid, false, due) : play(start)), true, start.headless ? 0 : undefined, () => play(start))
}
