/**
 * Unit `shell`. The test door (the owner, 2026-12-18: "options to just Trigger the attack early and
 * do the attack with some prebuilt park"). Loaded by testParks.ts only when the address carries `park=` or
 * `islandcut=`; a plain page never imports this file, so nothing of it reaches a player. public/test/
 * lists every address:
 *
 *   ?park=<name>              a reference park (src/core/testing/referenceParks.ts) on the running clock, B armed
 *   ?park=<name>&attack=1     the opening scene and the breach on it at once
 *   ?park=<name>&attack=door  the breach at the door after the opening scene, the map not yet taken
 *   ?park=<name>&attack=last  the one night before its last all-clear, in that room (src/core/testing/lastRoom.ts)
 *   ?park=<name>&morning=1    the morning after its night, on a night the door reports (endNight)
 *   ?islandcut=<name>&attack=1|door  a reference island at its cut (src/core/testing/islands.ts), its night from the cut
 *                             or at the door (round twenty: 07's "the test door gains an island at the cut")
 *
 * Every night of the door's is the one the game cuts to (R260 to R267, breach/oneNight.ts), laid off the page as the game lays it.
 * `&way=map&night=one`, which chose it while there were others, may stand in an address and choose nothing.
 *
 * Armed, B on the clock cuts to the attack on the park as it stands, through the core's `nightOf`
 * (Shift+B: at the door). In any night the door opened (or B, or the cut on a page the door opened), N
 * ends the night as escaped, one of the detail at a station lost (endNight): the ending card, and its
 * button the morning after on a park (round fourteen, step 4). Nothing a test does is saved.
 */
import type { BreachAct, EndingAct } from '../../contract/game.ts'
import type { Seed } from '../../contract/ids.ts'
import { endingCard } from '../../core/breach/ending.ts'
import { attackOn, nightAhead } from '../../core/frontback/iceAge.ts'
import type { NightReport } from '../../core/frontback/morning.ts'
import { nightOf, nightReportOf } from '../../core/frontback/night.ts'
import { squareCells, type FbPark } from '../../core/frontback/park.ts'
import { BUILDING_SIDE } from '../../core/data/frontBack.ts'
import { DAY_TICKS } from '../../core/running/clock.ts'
import type { RunLog, RunStart } from '../../core/running/step.ts'
import { atTheDoor, cutAt, type Supplied } from '../../core/testing/cut.ts'
import { atTheLastRoom } from '../../core/testing/lastRoom.ts'
import { isReferencePark, referencePark } from '../../core/testing/referenceParks.ts'
import { islandNight } from '../../core/island/night.ts'
import { REFERENCE_ISLAND_NAMES, referenceIsland, type ReferenceIslandName } from '../../core/testing/islands.ts'
import { newRisk } from '../../core/park/newPark.ts'
import { layOneNight } from './cutNight.ts'

/** A park whose night is ahead, and how the clock came to it. */
export interface AtItsCut {
  readonly park: FbPark
  readonly start: RunStart
  readonly log: RunLog
}

/** A park as it stands, its night brought on now where nothing has brought it yet. */
export function atItsCut(seed: number, park: FbPark): AtItsCut {
  const cut = nightAhead(park) ? park : { ...park, attack: attackOn(park, 'bell', park.day + 1) }
  return { park: cut, start: { seed, endsAt: null, park: cut }, log: { seed, endsAt: null, entries: [], tick: park.day * DAY_TICKS } }
}
/** The clock's log with its night behind it: it goes on from the dawn after. */
export const dawnAfter = (log: RunLog, report: NightReport): RunLog => ({ ...log, entries: [...log.entries, { tick: log.tick, kind: 'night', report }] })

export interface TestDoor {
  /** The test park as the clock opens on it, the moment before its cut; undefined for an island. */
  readonly zoo: { readonly seed: number; readonly park: FbPark } | undefined
  /** The same at its cut: what a night opened at once was cut from, and its morning goes on from. */
  readonly cutFrom: AtItsCut | undefined
  /** The night the page opens on at once (attack=1|door), being laid; undefined for the zoo. */
  readonly night: Promise<BreachAct> | undefined
  /** What the night of `morning=1` came to, as endNight has it. */
  readonly morning: NightReport | undefined
  /** The night on `park` now, as B makes it, with what the door had to say about it. */
  cut(park: FbPark, seed: number, door: boolean): Promise<BreachAct>
  /**
   * Arms B (Shift+B: at the door) on the clock; `cut` is called with `door`, once. What the door did goes to the
   * console, never to the screen (round twenty-two): public/test/ says each door's keys beside its link. Returns what takes B away again.
   */
  arm(cut: (door: boolean) => void): () => void
  /** Arms N in a night: `end` is called once, to end it (endNight). */
  armNight(end: () => void): () => void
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

/**
 * What the door says, to the console only (round twenty-two: its line over the game's first frame told a stranger
 * how the night ends before they had moved). public/test/index.html says each door's keys beside its link.
 */
const tell = (line: string): void => console.info(line)

const DOOR_FORMS = ['1', 'door', 'last'] as const
type AttackForm = (typeof DOOR_FORMS)[number]

const SUPPLIED_NAMES: Readonly<Record<Supplied['what'], string>> = { pen: 'a first animal', bunker: 'a command center', strongpoint: 'a strongpoint', station: 'a station', walk: 'a walk', view: 'a viewing point' }
function suppliedLine(supplied: readonly Supplied[]): string | null {
  if (supplied.length === 0) return null
  // What, never where: a proof player read the places as a cheat sheet (proofj, finding 25).
  const parts = supplied.map((s) => SUPPLIED_NAMES[s.what])
  return `Test door: the park lacked what the night needs, so it added ${parts.join(', ')}.`
}

/** A key that does its thing once. */
function armed(code: string, does: (e: KeyboardEvent) => void): () => void {
  const off = (): void => window.removeEventListener('keydown', onKey)
  const onKey = (e: KeyboardEvent): void => {
    if (e.code !== code || e.repeat || e.ctrlKey || e.metaKey || e.altKey) return
    if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return
    e.preventDefault()
    off()
    does(e)
  }
  window.addEventListener('keydown', onKey)
  return off
}

export function openTestDoor(params: URLSearchParams): TestDoor {
  const attack = params.get('attack')
  const form: AttackForm | null = attack === null ? null : (DOOR_FORMS as readonly string[]).includes(attack) ? (attack as AttackForm) : '1'
  const laid = (act: BreachAct, supplied: readonly Supplied[], built: FbPark, door: boolean): Promise<BreachAct> => {
    const line = suppliedLine(supplied)
    if (line) tell(line)
    return layOneNight(door ? atTheDoor(act) : act, built)
  }
  const cut = (park: FbPark, seed: number, door: boolean): Promise<BreachAct> => {
    const { act, supplied } = nightOf(park, seed as Seed)
    return laid(act, supplied, park, door)
  }
  const keys = { cut, arm: (onB: (door: boolean) => void) => armed('KeyB', (e) => onB(e.shiftKey)), armNight: (end: () => void) => armed('KeyN', end) }

  // Not `island=`: that is the island's own first screen (lane/island, its 11:34Z ask).
  const island = params.get('islandcut')
  if (island !== null) {
    // Round twenty: an island at its cut, as core round twelve hands it to the night (islandNight, then the cut as
    // the reference parks go). Its night has no morning: the ending card's button loads the page again.
    if (!(REFERENCE_ISLAND_NAMES as readonly string[]).includes(island)) throw new Error(`Test door: no reference island named ${island}; try ${REFERENCE_ISLAND_NAMES.join(', ')}.`)
    const game = referenceIsland(island as ReferenceIslandName)
    const block = islandNight(game.island)
    const { act, supplied } = cutAt({ version: 1, act: 'build', seed: game.seed as Seed, park: block.state, risk: newRisk(), round: 'seriesA' })
    return { ...keys, zoo: undefined, cutFrom: undefined, morning: undefined, night: laid(act, supplied, block.park, form === 'door') }
  }
  const name = params.get('park')
  if (name === null) throw new Error('Test door: no park named; try ?park=compact, sprawling or exposed.')
  if (!isReferencePark(name)) throw new Error(`Test door: no reference park named ${name}; try compact, sprawling or exposed.`)
  // The park as saved at its cut (src/core/data/parks, 07 step 9: tools/reference-parks-save.ts --check holds it to
  // the rounds' play), with its late park and its player's attention laid on it (referencePark).
  const { seed, park } = referencePark(name)
  const cutFrom = atItsCut(seed, park)
  // On the clock the park opens the moment before its cut: the attack not yet come, so it takes clicks (from the IPO the
  // cut is inside the round, and a park at it refuses every click).
  const door = { ...keys, zoo: { seed, park: { ...park, attack: null } }, cutFrom, morning: undefined, night: undefined }
  if (params.get('morning') === '1') {
    const { act } = nightOf(park, seed as Seed)
    return { ...door, morning: nightReportOf(park, act.level, endNight(act, park).card) }
  }
  const night = form === null ? undefined : cut(park, seed, form !== '1')
  return night === undefined ? door : { ...door, night: form === 'last' ? night.then((act) => atTheLastRoom(act)) : night }
}
