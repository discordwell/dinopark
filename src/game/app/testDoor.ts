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
import { decodeSave } from '../../core/save.ts'
import { atTheDoor, cutAt, type Supplied } from '../../core/testing/cut.ts'
import { isReferencePark, referenceParkFile } from '../../core/testing/referenceParks.ts'
import type { App } from './hooks.ts'
import type { Saving } from './saving.ts'

export interface TestDoor {
  /** The state the page opens on; undefined for the run a plain page would open. */
  readonly start: GameState | undefined
  readonly ui: Partial<ScreenUi> | undefined
  /** The save the page keeps: the player's own until the cut (attack=key), else one that never writes. */
  readonly saving: Saving
  /** Arms B on the running app, and says for a while what the door did and that B is armed. */
  arm(app: App, canvas: HTMLCanvasElement, say: (text: string | null) => void): void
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

async function referencePark(name: string): Promise<GameState> {
  if (!isReferencePark(name)) throw new Error(`Test door: no reference park named ${name}; try compact, sprawling or exposed.`)
  const response = await fetch(new URL(referenceParkFile(name), location.href))
  if (!response.ok) throw new Error(`Test door: cannot load the park ${name} (${response.status}).`)
  const save = decodeSave(await response.text())
  if (!save.ok) throw new Error(`Test door: the park ${name} was made under other rules (${save.reason}); run node tools/reference-parks.ts.`)
  return save.game
}

export async function openTestDoor(params: URLSearchParams, own: Saving | null): Promise<TestDoor> {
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
    const found = await referencePark(park)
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
    arm(app, canvas, say) {
      const tell = (line: string | null): void => {
        say(line)
        if (line !== null) setTimeout(() => document.getElementById('status')?.textContent === line && say(null), NOTE_MS)
      }
      // The reminder of B only where B does something: not over the night's own screen.
      const armed = app.hooks.state().game.act === 'breach' ? [] : [ARMED]
      tell([...notes.splice(0), ...armed].join(' ') || null)
      window.addEventListener('keydown', (e) => {
        if (e.code !== 'KeyB' || e.repeat || e.ctrlKey || e.metaKey || e.altKey) return
        if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return
        const { game } = app.hooks.state()
        if (game.act === 'breach') return
        e.preventDefault()
        try {
          const next = at(game, e.shiftKey)
          app.replace(next)
          tell(notes.splice(0).join(' ') || null)
          // The key is the gesture the pointer lock needs, as the IPO card's click is (R41).
          Promise.resolve(canvas.requestPointerLock()).catch(() => {})
        } catch (error) {
          tell(error instanceof Error ? error.message : String(error))
        }
      })
    },
  }
}
