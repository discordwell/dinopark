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
 * Armed, B in the builder cuts to the attack on the park as it stands, through the core's `nightOf`
 * (Shift+B: at the door). The player's own save is never written by a test: a reference park is never
 * saved, and the own run stops saving at the cut, so a reload brings back the run as it was before it.
 */
import type { BreachAct } from '../../contract/game.ts'
import type { Seed } from '../../contract/ids.ts'
import { cellX, cellY } from '../../core/ids.ts'
import { nightOf } from '../../core/frontback/night.ts'
import type { FbPark } from '../../core/frontback/park.ts'
import { atTheDoor, cutAt, type Supplied } from '../../core/testing/cut.ts'
import { isReferencePark, referencePark } from '../../core/testing/referenceParks.ts'
import { flowReplay } from '../../core/view/fbFlow.ts'
import type { FbSaving } from './fbSaving.ts'
import type { Saving } from './saving.ts'

export interface TestDoor {
  /** The night the page opens on at once (attack=1|door); undefined for the builder. */
  readonly night: BreachAct | undefined
  /** A reference park the builder opens on (park=<name> alone). */
  readonly park: { readonly seed: number; readonly park: FbPark } | undefined
  /** The builder's save: the player's own until the cut (attack=key), else none. */
  readonly builderSaving: FbSaving | null
  /** The night's save: never written by a test. */
  readonly nightSaving: Saving
  /** The night on `park` now, as B makes it, with what the door had to say about it. */
  cut(park: FbPark, seed: number, door: boolean): BreachAct
  /** Arms B (Shift+B: at the door) on the builder, and shows what the door did. `cut` is called with `door`. */
  arm(cut: (door: boolean) => void, show: (text: string | null) => void, inNight: boolean): void
}

const ARMED = 'Test door: B starts the attack on this park (Shift+B: at the door).'
/** How long a test door line stays up. */
const NOTE_MS = 12_000

const DOOR_FORMS = ['1', 'door', 'key'] as const
type AttackForm = (typeof DOOR_FORMS)[number]

const xy = (cell: number): string => `(${cellX(cell as never)}, ${cellY(cell as never)})`
const SUPPLIED_NAMES: Readonly<Record<Supplied['what'], string>> = { pen: 'a first animal', bunker: 'a command center', strongpoint: 'a strongpoint', station: 'a station', walk: 'a walk', view: 'a viewing point' }
function suppliedLine(supplied: readonly Supplied[]): string | null {
  if (supplied.length === 0) return null
  const parts = supplied.map((s) => `${SUPPLIED_NAMES[s.what]}${'cell' in s ? ` at ${xy(s.cell)}` : 'corner' in s ? ` at ${xy(s.corner)}` : ''}`)
  return `Test door: the park lacked what the night needs, so it added ${parts.join(', ')}.`
}

const neverSaved: Saving = { found: null, works: true, save: () => {}, clear: () => {} }

export function openTestDoor(params: URLSearchParams, own: { readonly night: Saving | null; readonly builder: FbSaving | null }): TestDoor {
  const attack = params.get('attack')
  const form: AttackForm | null = attack === null ? null : (DOOR_FORMS as readonly string[]).includes(attack) ? (attack as AttackForm) : '1'
  const name = params.get('park')
  const notes: string[] = []
  const cut = (park: FbPark, seed: number, door: boolean): BreachAct => {
    const { act, supplied } = nightOf(park, seed as Seed)
    const line = suppliedLine(supplied)
    if (line) notes.push(line)
    return door ? atTheDoor(act) : act
  }

  let night: BreachAct | undefined
  let park: TestDoor['park']
  if (name !== null) {
    if (!isReferencePark(name)) throw new Error(`Test door: no reference park named ${name}; try compact, sprawling or exposed.`)
    // Built here by its scripted player from the rules this page was built with: no file to go stale.
    const found = referencePark(name)
    if (form === '1' || form === 'door') night = cut(found.park, found.seed, form === 'door')
    // In the builder the park opens the moment before its cut: the attack not yet come, so the builder
    // takes clicks (from the IPO the cut is inside the round, and a park at it refuses every click).
    else park = { ...found, park: { ...found.park, attack: null } }
  } else if (form === '1' || form === 'door') {
    const builder = own.builder?.found
    const saved = own.night?.found
    if (builder?.ok) {
      const flow = flowReplay(builder.run)
      night = cut(flow.park, flow.seed, form === 'door')
    } else if (saved?.ok) {
      // A night saved in this browser: the attack again from its cut.
      const { act } = cutAt(saved.game)
      night = form === 'door' ? atTheDoor(act) : act
    } else notes.push('Test door: there is no saved run in this browser to attack. B is armed on this new run.')
  }

  return {
    night,
    park,
    // Only the own run (attack=key) is saved, and only until the cut.
    builderSaving: name === null && form === 'key' ? own.builder : null,
    nightSaving: neverSaved,
    cut,
    arm(onB, show, inNight) {
      let shown: string | null = null
      const tell = (line: string | null): void => {
        shown = line
        show(line)
        if (line !== null) setTimeout(() => shown === line && tell(null), NOTE_MS)
      }
      // The reminder of B only where B does something: not over the night's own screen.
      tell([...notes.splice(0), ...(inNight ? [] : [ARMED])].join(' ') || null)
      if (inNight) return
      let used = false
      const onKey = (e: KeyboardEvent): void => {
        if (used || e.code !== 'KeyB' || e.repeat || e.ctrlKey || e.metaKey || e.altKey) return
        if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return
        e.preventDefault()
        used = true
        window.removeEventListener('keydown', onKey)
        try {
          onB(e.shiftKey)
          tell(notes.splice(0).join(' ') || null)
        } catch (error) {
          tell(error instanceof Error ? error.message : String(error))
        }
      }
      window.addEventListener('keydown', onKey)
    },
  }
}

/**
 * The test door's own line on the page, at the left above the advisor's line: index.html's status
 * line stands over the builder's palette (stranger B, round seven: the B reminder covered its title).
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
