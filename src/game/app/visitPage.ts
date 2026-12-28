/**
 * A visit to his own park by night on the page (R444): the night's own app over a night that has no story (core/visit), and back to whoever sent him there, with where he stood. Whoever plays by day
 * asks for this module as he goes down, and never with the page.
 */
import type { BreachAct } from '../../contract/game.ts'
import type { Stage } from '../../gfx/stage.ts'
import { cabinNow } from '../../core/breach/cableways.ts'
import { seatOf } from '../../core/breach/seat.ts'
import { usableOf } from '../../core/breach/usable.ts'
import { SEAT_WORDS } from '../../core/view/seatWords.ts'
import { visitFrom, type VisitAt } from '../../core/visit/lay.ts'
import { createSeatSays } from '../areas/seatSays.ts'
import { createApp, type App, type VisitOver } from './hooks.ts'

export { layVisitTo } from './cutNight.ts'
export type { VisitAt } from '../../core/visit/lay.ts'

export interface Visit {
  /** Its first picture is up. */
  readonly settled: Promise<void>
  /** Where he stands now. */
  at(): VisitAt
  frame(seconds: number): void
  /** The night is off the page. */
  dispose(): void
}
/** Seconds for which he is told how he goes, and between two looks at what he has before him. */
const HINT = 5, LOOKS = 0.15

/** What E does for him there; null: nothing, or what his hand shows him by itself. */
export function sayOf({ level, breach }: BreachAct): string | null {
  const at = usableOf(level, breach)
  switch (at?.kind) {
    case 'cable': return SEAT_WORDS.cable
    case 'brake': return SEAT_WORDS.brake
    case 'rungs': return SEAT_WORDS.rungs
    case 'rope': return SEAT_WORDS.rope
    case 'seat': return seatOf(breach) === null ? SEAT_WORDS.on : SEAT_WORDS.off
  }
  // The cabin that has come for him stands with its door open.
  const { player } = breach, by = player.up === undefined && breach.cables?.some((n, i) => { const c = level.own!.lines![i]!, p = n.phase === 'waits' ? cabinNow(c, n, n.cabin) : null; return p !== null && Math.hypot(p.x - player.at.x, p.z - player.at.z) < 4.5 && Math.abs(p.y - (player.feet ?? 0)) < 1 })
  return by ? SEAT_WORDS.steps : null
}

/** `over`: how it ended, told once; whoever is told takes it off the page. */
export function playVisit(stage: Stage, night: BreachAct, from: VisitAt, headless: boolean, over: (how: VisitOver, at: VisitAt) => void): Visit {
  const paper = Object.assign(document.createElement('div'), { className: 'overlay' }), says = createSeatSays(paper)
  paper.style.pointerEvents = 'none'
  document.body.append(paper)
  const had = window.__dino
  let where: VisitAt = from, up = false, seconds = 0, looks = 0
  const act = (): BreachAct | null => { const { game } = app.hooks.state(); return game.act === 'breach' ? game : null }
  const at = (): VisitAt => {
    // Once one of them has had him the night has him wake elsewhere: he goes up over the place where it had him.
    const b = act()?.breach, p = b?.reloads === night.breach.reloads ? b.player : null
    if (p) where = { x: p.at.x, z: p.at.z, yaw: p.yaw, ...(p.feet === undefined ? {} : { feet: p.feet }) }
    return where
  }
  const app: App = createApp(stage, { headless, start: visitFrom(night, from), cutByClick: true, behind: true, visit: (how) => over(how, at()) })
  window.__dino = app.hooks
  if (headless) app.hooks.step(0)
  const settled = app.settled.then(() => { app.hooks.ready = up = true })
  return {
    settled, at,
    frame(s) {
      if (!up) return
      at()
      seconds += s
      looks -= s
      says.hint(seconds < HINT ? `${SEAT_WORDS.walks} ${SEAT_WORDS.back}` : null)
      if (looks > 0) return
      looks = LOOKS
      const now = act()
      says.acts(now && sayOf(now))
    },
    dispose() {
      app.dispose()
      paper.remove()
      if (had) window.__dino = had
      else delete window.__dino
    },
  }
}
