/**
 * R31, R32, R37: before the breach the player has no body, nothing says a first-person game exists,
 * and no member of the detail is named but on their station's card and in a small breakout's lines. Plays whole scripted runs of every persona to the breach and
 * holds every string the view models, the help line and the saved-run line give on the way (with
 * each builder tool in hand over a spread of cells, and the rebuild between days), and the text of
 * index.html, against src/core/view/spoilers.ts and the roster.
 */
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import type { GameEvent, GameState } from '../../contract/game.ts'
import type { ScreenUi } from '../../contract/view.ts'
import { advanceGame, newGame } from '../game.ts'
import { ARRIVAL_LINES, ASK_ANIMAL_LINES, CONSOLE_LINES, OWNER_LINES, REACTION_LINES, STEP_LINES } from '../data/advisor.ts'
import { ROSTER } from '../data/risk.ts'
import { cellAt, seedOf } from '../ids.ts'
import { whereSaved } from '../save.ts'
import { PERSONAS, type Persona } from '../scripted/personas.ts'
import { scriptedInput } from '../scripted/run.ts'
import { helpLine } from './help.ts'
import { IDLE_UI, screenOf, viewOf } from './screen.ts'
import { spoilersIn } from './spoilers.ts'
import { HANDBOOK } from './handbook.ts'
import { CLOSING_STAGE } from './handbookClosing.ts'
import { FOUND_STAGE } from './handbookFound.ts'
import { ISLAND_STAGE } from './handbookIsland.ts'
import { NIGHT_STAGE } from './handbookNight.ts'
import { bound, type Stage } from './handbookSays.ts'

/** R37: any member of the detail by name. */
const NAMED = new RegExp(`\\b(${ROSTER.join('|')})\\b`)

/** Fields that name an asset, a clip, a sound or a draw key: identifiers, never shown as text. */
const NOT_TEXT = new Set(['key', 'asset', 'clip', 'sound', 'terrain', 'tint', 'lighting'])

/** A member as the view shows them (StaffView): their name may show in it and beside it, nowhere else. */
const staffName = (value: unknown): string | null => {
  if (value === null || typeof value !== 'object') return null
  const v = value as { member?: unknown; name?: unknown; staff?: unknown }
  if (typeof v.member === 'number' && typeof v.name === 'string') return v.name
  return v.staff === undefined ? null : staffName(v.staff)
}

/**
 * Every string in a view. R37: a member's name may show only in a StaffView and the object that
 * carries one (a station's card, a small breakout's team and log line); there it is blanked, so any
 * other name, or the name anywhere else, still counts.
 */
function stringsIn(value: unknown, out: Set<string>, member: string | null = null): void {
  if (typeof value === 'string') out.add(member === null ? value : value.split(member).join('(member)'))
  else if (Array.isArray(value)) for (const v of value) stringsIn(v, out)
  else if (value !== null && typeof value === 'object') {
    const own = staffName(value)
    for (const [k, v] of Object.entries(value)) if (!NOT_TEXT.has(k)) stringsIn(v, out, own)
  }
}

/** Cells a tool is held over: a grid across the site, so ghosts land on pens, the walk, water and open ground. */
const PROBE_CELLS = Array.from({ length: 6 * 5 }, (_, i) => cellAt(2 + (i % 6) * 5, 1 + Math.floor(i / 6) * 4)).filter((c) => c !== null)

/**
 * Parks already probed, by act, rebuild and the park itself, across every run in this file: the same
 * park in the same act shows the same words under the same tool (a probe costs a whole view per tool
 * and cell, which is nearly all of this file's time).
 */
const probed = new Set<string>()

/**
 * The UIs a screen can be in for this state: at rest, the rebuild, and each palette tool over the
 * probe cells. `round` counts the probes of this act so far: the first holds every tool over every
 * cell, and each later one every other pair, alternating, so two later probes cover them all again.
 */
function uisFor(state: GameState, round: number): ScreenUi[] {
  const uis: ScreenUi[] = [IDLE_UI]
  if (state.act === 'operations' && state.ops.phase.phase === 'betweenDays') uis.push({ ...IDLE_UI, rebuilding: true })
  const builder = uis.flatMap((ui) => {
    const view = viewOf(state, ui, [])
    return view.screen === 'builder' ? [{ ui, view: view.view }] : []
  })
  for (const { ui, view } of builder) {
    const key = `${state.act} ${ui.rebuilding} ${JSON.stringify('park' in state ? state.park : null)}`
    if (probed.has(key)) continue
    probed.add(key)
    let pair = 0
    for (const entry of view.palette) for (const hover of PROBE_CELLS) {
      if (round === 0 || (pair + round) % 2 === 0) uis.push({ ...ui, cursor: { ...ui.cursor, tool: entry.tool, hover, showRegulation: true } })
      pair++
    }
  }
  return uis
}

/** Every string shown before the breach in one persona's run, with where it was first seen. */
function preBreachText(persona: Persona, seed: number): { readonly text: Map<string, string>; readonly firstPerson: string[] } {
  const text = new Map<string, string>()
  const firstPerson: string[] = []
  let state: GameState = newGame(seedOf(seed))
  let events: readonly GameEvent[] = []
  let lastAct = ''
  let lastPhase = ''
  let round = 0
  for (let i = 0; i < 400_000 && state.act !== 'breach' && state.act !== 'ending'; i++) {
    // A new act, day or siren, or a pen or a viewing point more: hold the tools over the site again.
    const phase = state.act === 'operations' ? `${state.ops.day}:${state.ops.phase.phase}:${state.ops.alarms.length}` : `${state.park.pens.length}:${state.park.views.length}`
    const look = state.act !== lastAct || phase !== lastPhase || events.length > 0 || state.act !== 'operations'
    if (look) {
      const at = `${persona} seed ${seed}, ${state.act} input ${i}`
      if (state.act !== lastAct) round = 0
      const uis = state.act !== lastAct || phase !== lastPhase ? uisFor(state, round++) : [IDLE_UI]
      for (const ui of uis) {
        if (screenOf(state, ui) === 'firstPerson') firstPerson.push(at)
        const found = new Set<string>([helpLine(state, ui), helpLine(state, ui, 'touch'), whereSaved(state)])
        stringsIn(viewOf(state, ui, events), found)
        for (const s of found) if (!text.has(s)) text.set(s, at)
      }
    }
    lastAct = state.act
    lastPhase = phase
    const next = advanceGame(state, scriptedInput(state, persona))
    if (!next.ok) throw new Error(`${persona} seed ${seed} in ${state.act} refused: ${JSON.stringify(next.refusal)}`)
    state = next.state
    events = next.events
  }
  expect(state.act).toBe('breach')
  return { text, firstPerson }
}

describe('R31, R32: nothing before the breach gives the second half away', () => {
  // On seed 1 the careful park misses its first bell and bridges; on seed 3 it misses twice and is sold.
  for (const [persona, seed] of [...PERSONAS.map((p) => [p, 1] as const), ['careful', 3] as const]) {
    it(`${persona} on seed ${seed}: no first-person screen and no spoiler in any view or help line`, () => {
      const { text, firstPerson } = preBreachText(persona, seed)
      const leaks = [...text].flatMap(([s, at]) => (spoilersIn(s).length > 0 ? [`${at}: ${JSON.stringify(s)} has ${spoilersIn(s).join(', ')}`] : []))
      const names = [...text].flatMap(([s, at]) => (NAMED.test(s) ? [`${at}: ${JSON.stringify(s)}`] : []))
      expect({ firstPerson: firstPerson.slice(0, 3), leaks, names: names.slice(0, 5) }).toEqual({ firstPerson: [], leaks: [], names: [] })
      expect(text.size).toBeGreaterThan(50)
    }, 1800_000)
  }

  it('every line the advisor can say, the reactions the screens add included (R36)', () => {
    const lines = [OWNER_LINES, STEP_LINES, ARRIVAL_LINES, ASK_ANIMAL_LINES, REACTION_LINES, CONSOLE_LINES].flatMap((table) => Object.values(table) as string[])
    expect(lines.length).toBeGreaterThan(30)
    expect(lines.filter((l) => spoilersIn(l).length > 0 || NAMED.test(l))).toEqual([])
  })

  describe('the handbook, at each of its stages (view/handbookSays.ts Stage): nothing of what comes after it', () => {
    /** What tells that the zoo has to close; that there is an island, and what is only there; that there is a night. */
    const CLOSES = /\b(farewell|goodbye|parade|late opening|last year|the notice|the news|council|has to close|must close|good looks)\b/i
    const ISLAND = /\b(island|tuvalu|lease|zones?|hotels?|resorts?|airstrip|arrivals|planes?|plots?|nursery|breed\w*|eggs?|baby|babies|incubators?|DNA|dealer|orders|traits?|pteranodons?|nets?|lookouts?|jeeps?|hunters?|hunting|herds?|fields?|riding|security stations?|command center|glass floors?|in the zoo)\b/i
    const NIGHT = /\b(nights?|dark\w*|on foot|part (one|two)|bandage\w*|rounds|flashlight|wounds?|terminal|sensor|bites?|you (run|walk|crouch))\b/i
    const STAGES = [
      ['from the first day', [], [CLOSES, ISLAND, NIGHT]],
      ['with the notice', [CLOSING_STAGE], [ISLAND, NIGHT]],
      ['on the island', [CLOSING_STAGE, FOUND_STAGE, ISLAND_STAGE], [NIGHT]],
    ] as const
    it.each(STAGES)('%s', (_, stages, hidden) => {
      // The one article that has to be called so where there is only one zoo; by day hunters shoot, and so do guards; and a manager buys planes "with your money".
      const texts = bound(HANDBOOK, stages).flatMap((p) => p.articles.map((a) => `${p.title}\n${a.title === 'Money in the zoo' ? '' : a.title}\n${a.text}`.replaceAll('with your money', '')))
      expect(texts.length).toBeGreaterThan(11)
      expect(texts.flatMap((t) => [...hidden.flatMap((of) => t.match(of)?.[0] ?? []), ...spoilersIn(t).filter((s) => s !== 'shoot'), ...(t.match(NAMED) ?? [])])).toEqual([])
    })
    it('and the lists know their stages', () => {
      const of = (stages: readonly Stage[]): string => bound([], stages).map((p) => `${p.title} ${p.articles.map((a) => a.title + a.text).join(' ')}`).join(' ') + stages.map((s) => Object.values(s.more).join(' ')).join(' ')
      expect([CLOSES.test(of([CLOSING_STAGE])), CLOSES.test(of([FOUND_STAGE])) && ISLAND.test(of([FOUND_STAGE])), ISLAND.test(of([ISLAND_STAGE])), NIGHT.test(of([NIGHT_STAGE]))]).toEqual([true, true, true, true])
    })
    it('what stands in the code of the page and of its first part is not of a later one either: it can be found there', () => {
      const code = (f: string): string => readFileSync(new URL(f, import.meta.url), 'utf8').replace(/\/\*[\s\S]*?\*\/|^\s*\/\/.*$|^import .*$/gm, '')
      // A hunter there is a predator, by the name the rules have for it (data/frontBack.ts TAGS).
      for (const f of ['./handbook.ts', './handbookSays.ts', '../../game/front/handbookPage.ts', '../../game/front/handbookHtml.ts', '../../game/front/handbookWords.ts', '../../game/bar/ask.ts']) expect([CLOSES, ISLAND, /night/i].flatMap((of) => code(f).replace(/money-in-the-zoo|Money in the zoo|\bhunter\b/g, '').match(of)?.[0] ?? []), f).toEqual([])
      expect(code('./handbookClosing.ts')).not.toMatch(ISLAND)
      for (const f of ['./handbookClosing.ts', './handbookFound.ts', './handbookIsland.ts', '../../game/front/handbookSoFar.ts']) expect(code(f), f).not.toMatch(/\bnight/i)
    })
  })

  it('index.html: the title, the loading line and the page itself', () => {
    const html = readFileSync(new URL('../../../index.html', import.meta.url), 'utf8')
    // The builder's own name for a part that has not come has a word of the list in it.
    expect(spoilersIn(html.replace('vite:preloadError', ''))).toEqual([])
    expect(html).toMatch(/<title>[^<]+<\/title>/)
  })

  it('the list catches what it is for', () => {
    expect(spoilersIn("Click 'Walk into the demo pen' to see your animal up close.")).toEqual(['walk into'])
    expect(spoilersIn('W A S D to walk, the mouse to look')).toEqual(['w a s d', 'mouse to look'])
    expect(spoilersIn('Opening day is still yours to attend.')).toEqual(['to attend'])
    expect(spoilersIn('You cannot lay the guest walk in the seed round.')).toEqual([])
    expect(spoilersIn('Your hands are shaking.')).toEqual(['your hands'])
    expect(NAMED.test('Escort duty takes Dana off the rota.')).toBe(true)
    expect(NAMED.test('Investors pay for seeing your most dangerous animal up close.')).toBe(false)
  })
})
