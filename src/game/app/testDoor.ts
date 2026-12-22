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
 *   ...&way=map               any night above under the map's night (lane/way, 2026-12-19; R173, docs/design/08): no lead,
 *                             the held map, the checkpoint and its pistol, the lie; BreachState.way; combines with &fight=
 *   ...&way=map&paper=2       the printed map (home/paper-map, 2026-12-22; docs/design/round-12/paper-map.md) in the hands in
 *                             place of today's; &paper=2a and &paper=2b hold the two sheets that were drawn, 2 the chosen one
 *   ...&way=map&room=1        prototype 1 (lane/room, 2026-12-20; R188 (2), docs/design/09 section 14 step 7): one zone's
 *                             room behind the map's night, its ring the night's one objective; BreachLevel.room; without
 *                             &way=map it does nothing
 *   ...&way=map&rooms=1       every zone's keeper room (home/rooms, 2026-12-22; R234 to R236, docs/design/round-11/rooms.md): the
 *                             town's gate waits for each zone's all-clear, signalled by hand under its pens; BreachLevel.rooms;
 *                             without &way=map it does nothing, and with it &room=1 does nothing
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
import { withWay } from '../../core/breach/mapNight.ts'
import { withRoom } from '../../core/breach/room.ts'
import { withPaper } from '../../core/paper/survey.ts'
import type { PaperHandId } from '../../contract/paper.ts'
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
  /**
   * Arms B (Shift+B: at the door) on the builder; `cut` is called with `door`. What the door did goes to the
   * console, never to the screen (round twenty-two): public/test/ says each door's keys beside its link.
   */
  arm(cut: (door: boolean) => void): void
  /** Arms N in a night: `end` is called once, to end it (endNight). */
  armNight(end: () => void): void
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

/** Which printed map each value of `&paper=` holds: 2 is the one chosen (docs/design/round-12/paper-map.md). */
const PAPERS: Readonly<Record<string, PaperHandId | undefined>> = { '2': 'a', '2a': 'a', '2b': 'b' }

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
  // lane/pack, 2026-12-19: the second fight, set where each night is made (builder's 13:31Z), never on the plain address.
  // lane/way, 2026-12-19 (R173 (1)): the map's night, set in the same place and the same way, never on the plain address.
  // lane/room, 2026-12-20 (R188 (2)): prototype 1's room, laid on the map's night only, never on the plain address.
  const roomed = (act: BreachAct): BreachAct => (params.get('room') === '1' && params.get('rooms') !== '1' ? withRoom(act) : act)
  const fought = (act: BreachAct): BreachAct => roomed(withWay(params.get('fight') === 'wound' ? withFight(act, 'wound') : act, params.get('way') === 'map' ? 'map' : undefined, { rooms: params.get('rooms') === '1' }))
  const cut = (park: FbPark, seed: number, door: boolean): BreachAct => {
    const { act, supplied } = nightOf(park, seed as Seed)
    const line = suppliedLine(supplied)
    if (line) tell(line)
    return papered(door ? atTheDoor(act) : act, park)
  }

  let night: BreachAct | undefined
  // home/paper-map, 2026-12-22 (R240): the printed map, laid last on the map's night only, from the builder's park where there is one.
  const papered = (act: BreachAct, built?: FbPark): BreachAct => withPaper(fought(act), PAPERS[params.get('paper') ?? ''], built)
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
    if (line) tell(line)
    night = papered(form === 'door' ? atTheDoor(act) : act)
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
      night = papered(form === 'door' ? atTheDoor(act) : act)
    } else tell('Test door: there is no saved run in this browser to attack. B is armed on this new run.')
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
    arm(onB) {
      let used = false
      const onKey = (e: KeyboardEvent): void => {
        if (used || e.code !== 'KeyB' || e.repeat || e.ctrlKey || e.metaKey || e.altKey) return
        if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return
        e.preventDefault()
        used = true
        window.removeEventListener('keydown', onKey)
        onB(e.shiftKey)
      }
      window.addEventListener('keydown', onKey)
    },
    armNight(end) {
      const onKey = (e: KeyboardEvent): void => {
        if (e.code !== 'KeyN' || e.repeat || e.ctrlKey || e.metaKey || e.altKey) return
        e.preventDefault()
        window.removeEventListener('keydown', onKey)
        end()
      }
      window.addEventListener('keydown', onKey)
    },
  }
}
