/**
 * Unit `shell`. The test door (the owner, 2026-12-18: "options to just Trigger the attack early and
 * do the attack with some prebuilt park"). Loaded only when the address carries `park=` or
 * `attack=`; a plain page never imports this file, so nothing of it reaches a player. public/test/
 * lists every address:
 *
 *   ?park=<name>              a reference park (src/core/testing/referenceParks.ts) in the builder, B armed
 *   ?park=<name>&attack=1     the opening scene and the breach on it at once
 *   ?park=<name>&attack=door  the breach at the door after the opening scene, the map not yet taken
 *   ?attack=1, ?attack=door   the same on the run saved in this browser
 *   ?attack=key               the player's own run, as a plain page plays it, with B armed
 *
 * Armed, B cuts to the attack from any act but the breach (Shift+B: at the door), through `cutAt`.
 * The player's own save is never written by a test: a reference park is never saved, and the own run
 * stops saving at the cut, so a reload brings back the run as it was before it.
 */
import type { GameState } from '../../contract/game.ts'
import type { ScreenUi } from '../../contract/view.ts'
import { cellX, cellY } from '../../core/ids.ts'
import { atTheDoor, cutAt, type Supplied } from '../../core/testing/cut.ts'
import { isReferencePark } from '../../core/testing/referenceParks.ts'
import { buildReferencePark } from '../../../tools/test-door/parks.ts'
import type { App } from './hooks.ts'
import type { Saving } from './saving.ts'

export interface TestDoor {
  /** The state the page opens on; undefined for the run a plain page would open. */
  readonly start: GameState | undefined
  readonly ui: Partial<ScreenUi> | undefined
  /** The save the page keeps: the player's own until the cut (attack=key), else one that never writes. */
  readonly saving: Saving
  /**
   * Arms B on the running app, and shows for a while (by `show`) what the door did and that B is
   * armed. Returns what B does: the cut, from the opening scene or (`door`) at the door.
   */
  arm(app: App, show: (text: string | null) => void): (door: boolean) => void
}

const ARMED = 'Test door: B starts the attack on this park (Shift+B: at the door).'
/** How long a test door line stays up. */
const NOTE_MS = 12_000

const DOOR_FORMS = ['1', 'door', 'key'] as const
type AttackForm = (typeof DOOR_FORMS)[number]

/** A save that keeps `own` (when given) until `frozen()`, and never asks before a reload. */
function guarded(own: Saving | null, frozen: () => boolean): Saving {
  return {
    found: own?.found ?? null,
    works: true,
    save(game) {
      if (!frozen()) own?.save(game)
    },
    clear: () => own?.clear(),
  }
}

const xy = (cell: number): string => `(${cellX(cell as never)}, ${cellY(cell as never)})`
const SUPPLIED_NAMES: Readonly<Record<Supplied['what'], string>> = { pen: 'a first animal', bunker: 'a command center', strongpoint: 'a strongpoint', station: 'a station', walk: 'a walk', view: 'a viewing point' }
function suppliedLine(supplied: readonly Supplied[]): string | null {
  if (supplied.length === 0) return null
  const parts = supplied.map((s) => `${SUPPLIED_NAMES[s.what]}${'cell' in s ? ` at ${xy(s.cell)}` : 'corner' in s ? ` at ${xy(s.corner)}` : ''}`)
  return `Test door: the park lacked what the night needs, so it added ${parts.join(', ')}.`
}

/**
 * A reference park, built here by its scripted player from the rules this page was built with
 * (about 0.1 s): there is no file to go stale when the rules change.
 */
function referencePark(name: string): GameState {
  if (!isReferencePark(name)) throw new Error(`Test door: no reference park named ${name}; try compact, sprawling or exposed.`)
  return buildReferencePark(name)
}

export function openTestDoor(params: URLSearchParams, own: Saving | null): TestDoor {
  const attack = params.get('attack')
  const form: AttackForm | null = attack === null ? null : (DOOR_FORMS as readonly string[]).includes(attack) ? (attack as AttackForm) : '1'
  const park = params.get('park')
  let cut = false
  const notes: string[] = []
  const at = (state: GameState, door: boolean): GameState => {
    const { act, supplied } = cutAt(state)
    cut = true
    const line = suppliedLine(supplied)
    if (line) notes.push(line)
    return door ? atTheDoor(act) : act
  }

  let start: GameState | undefined
  let ui: Partial<ScreenUi> | undefined
  if (park !== null) {
    const found = referencePark(park)
    // At the bell's moment the builder is the between-days rebuild; the console's bell is one click away.
    if (form === null || form === 'key') ui = { rebuilding: true }
    start = form === '1' || form === 'door' ? at(found, form === 'door') : found
  } else if (form === '1' || form === 'door') {
    const found = own?.found
    if (found?.ok) start = at(found.game, form === 'door')
    else notes.push('Test door: there is no saved run in this browser to attack. B is armed on this new run.')
  }
  // A reference park, or an attack on the saved run, is never saved; the own run (attack=key) is saved until the cut.
  const ownRun = park === null && form === 'key'
  const saving = guarded(ownRun ? own : null, () => !ownRun || cut)

  return {
    start,
    ui,
    saving: ownRun ? saving : { ...saving, found: null },
    arm(app, show) {
      let shown: string | null = null
      const tell = (line: string | null): void => {
        shown = line
        show(line)
        if (line !== null) setTimeout(() => shown === line && tell(null), NOTE_MS)
      }
      // The reminder of B only where B does something: not over the night's own screen.
      const armed = app.hooks.state().game.act === 'breach' ? [] : [ARMED]
      tell([...notes.splice(0), ...armed].join(' ') || null)
      // The attack opens paused until a click on the view, as the links do (app.replace): B takes no
      // pointer lock, so a tester who presses it and looks away misses nothing (stranger B, round seven:
      // the opening ran 100 s with no word while the lock B took held the mouse).
      const cut = (door: boolean): void => {
        const { game } = app.hooks.state()
        if (game.act === 'breach') return
        try {
          app.replace(at(game, door))
          tell(notes.splice(0).join(' ') || null)
        } catch (error) {
          tell(error instanceof Error ? error.message : String(error))
        }
      }
      window.addEventListener('keydown', (e) => {
        if (e.code !== 'KeyB' || e.repeat || e.ctrlKey || e.metaKey || e.altKey) return
        if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return
        if (app.hooks.state().game.act === 'breach') return
        e.preventDefault()
        cut(e.shiftKey)
      })
      return cut
    },
  }
}

/**
 * The test door's own line on the page, at the left above the advisor's line: index.html's status
 * line stands over the builder's Build panel (stranger B, round seven: the B reminder covered its title).
 */
export function noteOnPage(): (text: string | null) => void {
  const line = document.createElement('p')
  line.id = 'test-door-note'
  line.style.cssText = 'position:fixed;left:16px;bottom:96px;z-index:6;max-width:min(420px,calc(100vw - 32px));margin:0;padding:6px 12px;border-radius:6px;background:rgb(20 32 28 / .88);color:#fff;font:14px/1.4 system-ui,sans-serif'
  line.hidden = true
  document.body.append(line)
  return (text) => {
    line.textContent = text ?? ''
    line.hidden = text === null
  }
}
