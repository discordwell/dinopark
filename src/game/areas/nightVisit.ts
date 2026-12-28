/**
 * He goes down into his park by night (R444, the owner: "you can choose whether to visit during park hours or night hours"). He chooses as he looks for the place, and from then on that night is laid
 * in a worker; the fall to where he clicked goes down into the evening, and he walks there in the day's own picture, nobody about, till the night is there and takes over where he stands. Escape, or
 * one of his hunters, gives him back at the place he stood, over the park as he left it: the island behind it has stood still and lost nothing.
 */
import type { Object3D } from 'three'
import type { BreachAct } from '../../contract/game.ts'
import type { HeartId } from '../../core/data/areas.ts'
import type { Isle } from '../../core/areas/state.ts'
import type { Stage } from '../../gfx/stage.ts'
import type { Visit, VisitAt } from '../app/visitPage.ts'

/** When he goes: while the park is open, after it has shut, or then with his hunters out. */
export type Hours = 'park' | 'calm' | 'hunted'

export interface NightVisitHost {
  readonly stage: Stage
  readonly overlay: HTMLElement
  readonly headless: boolean
  isle(): Isle
  /** Where he stands on his own feet, down and with nothing that carries him, in the metres of the area in view, and the way he looks as the seat has it; null: he does not. */
  stands(): VisitAt | null
  readonly seat: { rests(): void; back(at: VisitAt): void }
  /** The day is heard no more till it is drawn again. */
  hushed(): void
  /** One of them had him, and he is back. */
  caught(): void
  /** The night could not be laid. */
  fails(): void
}
export interface NightVisit {
  hours(): Hours
  choose(hours: Hours): void
  /** He looks for the place, in this area; null: he does not, or no longer. */
  looks(area: HeartId | null): void
  /** He goes down in this one. */
  goes(area: HeartId): void
  /** He is up again, or on his way. */
  up(): void
  /** How far it is from the island's hour to the night, 0 to 1; and whether everybody has gone home. */
  dark(): number
  empty(): boolean
  /** Checks only: his place in the night, once its first picture is up. */
  at(): VisitAt | null
  /** True while the night has the page: the island stands, undrawn. */
  frame(seconds: number): boolean
  dispose(): void
}

/** Seconds in which it gets dark as he falls, and light again as he rises; and of the dark between the evening's picture and the night's. */
const FALLS = 1.5, RISES = 1.1, VEIL = 0.35
/** The last guests are gone before he is down. */
const EMPTY = 0.35
/** The seat looks along (sin, cos) of its yaw, the night along (-sin, -cos). */
const other = (yaw: number): number => Math.atan2(-Math.sin(yaw), -Math.cos(yaw))
const page = (): Promise<typeof import('../app/visitPage.ts')> => import('../app/visitPage.ts')

export function createNightVisit(host: NightVisitHost): NightVisit {
  interface Asked { readonly area: HeartId; readonly kind: 'calm' | 'hunted'; readonly drop: () => void; laid: BreachAct | null; plays: Awaited<ReturnType<typeof page>>['playVisit'] | null }
  interface Playing { readonly visit: Visit; readonly behind: () => void; up: boolean; ends: { readonly how: 'left' | 'caught'; readonly at: VisitAt } | null }
  /** `cannot`: the last that could not be laid, which is not tried again each frame while he looks on. */
  let hours: Hours = 'park', asked: Asked | null = null, cannot: Asked | null = null, goes = false, dark = 0, veil = 0, playing: Playing | null = null
  const el = Object.assign(document.createElement('div'), { hidden: true })
  el.style.cssText = 'position:fixed;inset:0;z-index:40;background:#04090c;pointer-events:none'
  document.body.append(el)

  const drop = (): void => { asked?.drop(); asked = null }
  const ask = (area: HeartId): void => {
    if (hours === 'park' || playing) return drop()
    if ((asked?.area === area && asked.kind === hours) || (cannot?.area === area && cannot.kind === hours)) return
    drop()
    let dropped = false, work: { drop(): void } | null = null
    const mine: Asked = { area, kind: hours, laid: null, plays: null, drop() { dropped = true; work?.drop() } }, isle = host.isle()
    asked = mine
    void page().then(async ({ layVisitTo, playVisit }) => {
      if (dropped) return
      const laying = layVisitTo(isle, area, mine.kind)
      work = laying
      mine.laid = await laying.night
      mine.plays = playVisit
    }).catch(() => {
      if (asked !== mine) return
      asked = null
      cannot = mine
      if (goes) { goes = false; host.fails() }
    })
  }

  /** All the day has on the stage is put out of the picture; what comes back puts it there again. */
  const aside = (): (() => void) => {
    const { scene, renderer } = host.stage, shown: readonly Object3D[] = scene.children.filter((c) => c.visible), { fog, background } = scene, shadows = renderer.shadowMap.enabled, { display } = host.overlay.style
    for (const c of shown) c.visible = false
    host.overlay.style.display = 'none'
    return () => {
      for (const c of shown) c.visible = true
      Object.assign(scene, { fog, background })
      renderer.shadowMap.enabled = shadows
      host.overlay.style.display = display
    }
  }
  const begin = (from: VisitAt, mine: Asked): void => {
    const { laid, plays } = mine
    host.seat.rests()
    host.hushed()
    const behind = aside(), ends = (how: 'left' | 'caught', at: VisitAt): void => { over ??= { how, at }; if (playing) playing.ends = over }
    let over: Playing['ends'] = null
    asked = null
    try {
      const visit = plays!(host.stage, laid!, { ...from, yaw: other(from.yaw) }, host.headless, ends), is: Playing = (playing = { behind, up: false, ends: over, visit })
      void visit.settled.then(() => { is.up = true }, () => { ends('left', { ...from, yaw: other(from.yaw) }); host.fails() })
    } catch (why) {
      // Laid, and it would not begin: he stands in his park as he stood, and it is day (till 2026-12-28 the page stayed black).
      console.error('no night could be begun', why)
      behind()
      goes = false
      cannot = mine
      host.seat.back(from)
      host.fails()
    }
  }
  const end = ({ visit, behind, ends }: Playing): void => {
    visit.dispose()
    behind()
    playing = null
    goes = false
    veil = 1
    host.seat.back({ ...ends!.at, yaw: other(ends!.at.yaw) })
    if (ends!.how === 'caught') host.caught()
  }

  return {
    hours: () => hours,
    choose(next) { hours = next },
    looks(area) { if (goes || playing) return; if (area === null) { cannot = null; drop() } else ask(area) },
    goes(area) { ask(area); goes = asked !== null },
    up() { if (playing) return; goes = false; drop() },
    dark: () => dark,
    empty: () => dark > EMPTY,
    at: () => (playing?.up ? playing.visit.at() : null),
    frame(seconds) {
      if (playing?.ends) end(playing)
      const ready = goes && asked?.laid && asked.plays && dark >= 1 ? host.stands() : null, to = playing ? (playing.up ? 0 : 1) : ready ? 1 : 0
      dark = goes ? Math.min(1, dark + seconds / FALLS) : Math.max(0, dark - seconds / RISES)
      veil = to > veil ? Math.min(to, veil + seconds / VEIL) : Math.max(to, veil - seconds / VEIL)
      el.hidden = veil <= 0
      el.style.opacity = String(veil)
      if (ready && veil >= 1) begin(ready, asked!)
      playing?.visit.frame(seconds)
      return playing !== null
    },
    dispose() {
      drop()
      if (playing) { playing.visit.dispose(); playing.behind(); playing = null }
      el.remove()
    },
  }
}
