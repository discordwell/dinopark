/**
 * Unit `shell`. The test door (the owner, 2026-12-18: "options to just Trigger the attack early and
 * do the attack with some prebuilt park"). Loaded only when the address carries `park=` or
 * `attack=`; a plain page never imports this file, so nothing of it reaches a player. public/test/
 * lists every address:
 *
 *   ?park=<name>              a reference park (src/core/testing/referenceParks.ts) in the builder, B armed
 *   ?park=<name>&attack=1     the opening scene and the breach on it at once
 *   ?park=<name>&attack=door  the breach at the door after the opening scene, the map not yet taken
 *   ?park=<name>&morning=1    the morning after its night, on a night the door reports (endNight)
 *   ?attack=1, ?attack=door   the same on the run saved in this browser
 *   ?attack=key               the player's own run, as a plain page plays it, with B armed
 *   ?islandcut=<name>&attack=1|door  a reference island at its cut (src/core/testing/islands.ts), its night from the cut
 *                             or at the door (round twenty: 07's "the test door gains an island at the cut")
 *   ...&fight=wound           any night above under the second fight (lane/pack, 2026-12-19; docs/design/round-6/pack.md):
 *                             BreachState.fight, the one field it is read from; B's cut on that page too
 *
 * Armed, B in the builder cuts to the attack on the park as it stands, through the core's `nightOf`
 * (Shift+B: at the door). In any night the door opened (or B, or the cut on a page the door opened), N
 * ends the night as escaped, one of the detail at a station lost (endNight): the ending card, and its
 * button the morning after when the night came from a cut (round fourteen, step 4). The player's own save
 * is never written by a test: a reference park is never saved, and B's night saves nothing, so a reload
 * brings back the run as it was before it.
 */
import type { BreachAct, EndingAct } from '../../contract/game.ts'
import type { Seed } from '../../contract/ids.ts'
import { endingCard } from '../../core/breach/ending.ts'
import { nightOf, nightReportOf } from '../../core/frontback/night.ts'
import { squareCells, type FbPark } from '../../core/frontback/park.ts'
import { BUILDING_SIDE } from '../../core/data/frontBack.ts'
import { atTheDoor, cutAt, type Supplied } from '../../core/testing/cut.ts'
import { isReferencePark, referencePark } from '../../core/testing/referenceParks.ts'
import { flowAtCut, flowMorning, flowReplay, type Flow } from '../../core/view/fbFlow.ts'
import { islandNight } from '../../core/island/night.ts'
import { REFERENCE_ISLAND_NAMES, referenceIsland, type ReferenceIslandName } from '../../core/testing/islands.ts'
import { newRisk } from '../../core/park/newPark.ts'
import { withFight } from '../../core/breach/animals/pack.ts'
import type { FbSaving } from './fbSaving.ts'
import type { Saving } from './saving.ts'

export interface TestDoor {
  /** The night the page opens on at once (attack=1|door); undefined for the builder. */
  readonly night: BreachAct | undefined
  /** A reference park the builder opens on (park=<name> alone). */
  readonly park: { readonly seed: number; readonly park: FbPark } | undefined
  /** The flow the night opened at once was cut from, when it was a cut: its morning comes after it. */
  readonly cutFlow: Flow | undefined
  /** The morning after a reference park's night as endNight reports it (park=<name>&morning=1). */
  readonly morning: Flow | undefined
  /** The builder's save: the player's own until the cut (attack=key), else none. */
  readonly builderSaving: FbSaving | null
  /** The night's save: never written by a test. */
  readonly nightSaving: Saving
  /** The night on `park` now, as B makes it, with what the door had to say about it. */
  cut(park: FbPark, seed: number, door: boolean): BreachAct
  /** Arms B (Shift+B: at the door) on the builder, and shows what the door did. `cut` is called with `door`. */
  arm(cut: (door: boolean) => void, show: (text: string | null) => void, inNight: boolean): void
  /** Arms N in a night: `end` is called once, to end it (endNight). `morning`: a morning after follows its card. */
  armNight(end: () => void, show: (text: string | null) => void, morning: boolean): void
}

/**
 * The night ended now as the door ends it (N): escaped, as the helicopter at the strongpoint ends it, with the
 * first of the detail waiting at a station lost, so the morning names one at a station. The card is the night's
 * own (gameplay's endingCard); nothing else of the night changes. Round twenty: it was contained, and contain is
 * not offered on any park since R153 (level.ending.containOffered), so N ended the night in a way no player can;
 * the morning after is the same for both (morning.ts). Undo: kind 'contain'.
 */
export function endNight(act: BreachAct, park?: FbPark): EndingAct {
  const gone = new Set([...act.breach.dead, ...act.level.detail.culled])
  // A station the player built, where the park has one: the night adds stations of its own, and a name lost
  // at one of those is named at the control room instead (morningAfter).
  const own = (cell: number): boolean => park?.buildings.some((b) => b.kind === 'station' && squareCells(b.corner, BUILDING_SIDE)!.includes(cell)) ?? false
  const waiting = (m: { id: number }, at: (cell: number) => boolean): boolean => !gone.has(m.id as never) && act.level.stations.some((s) => s.waiting.includes(m.id as never) && at(s.cell))
  const lost = act.park.detail.find((m) => waiting(m, own)) ?? act.park.detail.find((m) => waiting(m, () => true))
  const ended: BreachAct = { ...act, breach: { ...act.breach, phase: 'ended', holding: null, dead: lost ? [...act.breach.dead, lost.id] : act.breach.dead, ending: { kind: 'escape', sharePercent: 0 } } }
  return { version: act.version, seed: act.seed, act: 'ending', park: act.park, risk: act.risk, card: endingCard(ended) }
}

const ARMED = 'Test door: B starts the attack on this park (Shift+B: at the door).'
const NIGHT_ARMED = 'Test door: N ends the night here, escaped by the helicopter, and its card leads to the morning.'
/** Round twenty-one: a night with no morning after it (an island's, or one opened by B before the cut). */
const NIGHT_ARMED_NO_MORNING = 'Test door: N ends the night here, escaped by the helicopter. Its card loads the page again: this night has no morning.'
/** How long a test door line stays up. */
const NOTE_MS = 12_000

const DOOR_FORMS = ['1', 'door', 'key'] as const
type AttackForm = (typeof DOOR_FORMS)[number]

const SUPPLIED_NAMES: Readonly<Record<Supplied['what'], string>> = { pen: 'a first animal', bunker: 'a command center', strongpoint: 'a strongpoint', station: 'a station', walk: 'a walk', view: 'a viewing point' }
function suppliedLine(supplied: readonly Supplied[]): string | null {
  if (supplied.length === 0) return null
  // What, never where: a proof player read the places as a cheat sheet (proofj, finding 25).
  const parts = supplied.map((s) => SUPPLIED_NAMES[s.what])
  return `Test door: the park lacked what the night needs, so it added ${parts.join(', ')}.`
}

const neverSaved: Saving = { found: null, works: true, save: () => {}, clear: () => {} }

export function openTestDoor(params: URLSearchParams, own: { readonly night: Saving | null; readonly builder: FbSaving | null }): TestDoor {
  const attack = params.get('attack')
  const form: AttackForm | null = attack === null ? null : (DOOR_FORMS as readonly string[]).includes(attack) ? (attack as AttackForm) : '1'
  const name = params.get('park')
  const notes: string[] = []
  // lane/pack, 2026-12-19: the second fight, set where each night is made (builder's 13:31Z), never on the plain address.
  const fought = (act: BreachAct): BreachAct => (params.get('fight') === 'wound' ? withFight(act, 'wound') : act)
  const cut = (park: FbPark, seed: number, door: boolean): BreachAct => {
    const { act, supplied } = nightOf(park, seed as Seed)
    const line = suppliedLine(supplied)
    if (line) notes.push(line)
    return fought(door ? atTheDoor(act) : act)
  }

  let night: BreachAct | undefined
  let park: TestDoor['park']
  let cutFlow: Flow | undefined
  let morning: Flow | undefined
  // Not `island=`: that is the island's own first screen (lane/island, its 11:34Z ask).
  const island = params.get('islandcut')
  if (island !== null) {
    // Round twenty: an island at its cut, as core round twelve hands it to the night (islandNight, then the cut as
    // the reference parks go). Its night has no morning: the ending card's button loads the page again.
    if (!(REFERENCE_ISLAND_NAMES as readonly string[]).includes(island)) throw new Error(`Test door: no reference island named ${island}; try ${REFERENCE_ISLAND_NAMES.join(', ')}.`)
    const game = referenceIsland(island as ReferenceIslandName)
    const { act, supplied } = cutAt({ version: 1, act: 'build', seed: game.seed as Seed, park: islandNight(game.island).state, risk: newRisk(), round: 'seriesA' })
    const line = suppliedLine(supplied)
    if (line) notes.push(line)
    night = fought(form === 'door' ? atTheDoor(act) : act)
  } else if (name !== null) {
    if (!isReferencePark(name)) throw new Error(`Test door: no reference park named ${name}; try compact, sprawling or exposed.`)
    // The park as saved at its cut (src/core/data/parks, 07 step 9: tools/reference-parks-save.ts --check holds it to
    // the rounds' play), with its late park and its player's attention laid on it (referencePark).
    const found = referencePark(name)
    if (params.get('morning') === '1') {
      const at = flowAtCut(found.seed, found.park)
      const { act } = nightOf(found.park, found.seed as Seed)
      morning = flowMorning(at, nightReportOf(found.park, act.level, endNight(act, found.park).card)) ?? undefined
    } else if (form === '1' || form === 'door') {
      night = cut(found.park, found.seed, form === 'door')
      cutFlow = flowAtCut(found.seed, found.park)
    }
    // In the builder the park opens the moment before its cut: the attack not yet come, so the builder
    // takes clicks (from the IPO the cut is inside the round, and a park at it refuses every click).
    else park = { ...found, park: { ...found.park, attack: null } }
  } else if (form === '1' || form === 'door') {
    const builder = own.builder?.found
    const saved = own.night?.found
    if (builder?.ok) {
      const flow = flowReplay(builder.run)
      night = cut(flow.park, flow.seed, form === 'door')
      if (flow.beat.kind === 'end') cutFlow = flow
    } else if (saved?.ok) {
      // A night saved in this browser: the attack again from its cut.
      const { act } = cutAt(saved.game)
      night = fought(form === 'door' ? atTheDoor(act) : act)
    } else notes.push('Test door: there is no saved run in this browser to attack. B is armed on this new run.')
  }

  return {
    night,
    park,
    cutFlow,
    morning,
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
    armNight(end, show, morning) {
      show(morning ? NIGHT_ARMED : NIGHT_ARMED_NO_MORNING)
      setTimeout(() => show(null), NOTE_MS)
      const onKey = (e: KeyboardEvent): void => {
        if (e.code !== 'KeyN' || e.repeat || e.ctrlKey || e.metaKey || e.altKey) return
        e.preventDefault()
        window.removeEventListener('keydown', onKey)
        show(null)
        end()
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
