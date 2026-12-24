/**
 * Every model the player sees comes from the asset stream: no asset name a view model can emit
 * (src/core/view) falls through to the registry's labelled placeholder box. Two checks: every name
 * on the list is registered (a view model's `asset` is typed `AssetName`, so this bounds what it can
 * emit), and every name the view models actually emit over whole scripted runs of all three
 * personas, through every act, every builder tool with a ghost, the regulation overlay, the pen
 * walks and the breach's scenery, is registered.
 */
import { describe, expect, it } from 'vitest'
import { heartAssets } from './assets/looks/brochure/areas/nightHeart.ts'
import { listAssets } from './assets/registry.ts'
import { ASSETS } from './contract/asset-names.ts'
import type { GameState } from './contract/game.ts'
import type { ScreenUi } from './contract/view.ts'
import { advanceGame, newGame } from './core/game.ts'
import { seedOf } from './core/ids.ts'
import { PERSONAS } from './core/scripted/personas.ts'
import { scriptedInput } from './core/scripted/run.ts'
import { breachScenery } from './core/view/firstPersonView.ts'
import { IDLE_UI, viewOf } from './core/view/screen.ts'
import { nightHead } from './game/scene/coasterHead.ts'

// The areas' hearts are registered when the island of areas opens (startAreas.ts), the head on a coaster's front car, which is cut from the night's own skull, when the night does (fpScreen.ts), the rest with the look.
const registered = new Set<string>([...listAssets(), ...heartAssets, nightHead].map((def) => def.name))

/** Every `asset` field anywhere in a view, with where it was found. */
function assetsIn(value: unknown, where: string, out: Map<string, string>): void {
  if (Array.isArray(value)) for (const v of value) assetsIn(v, where, out)
  else if (value !== null && typeof value === 'object') {
    for (const [key, v] of Object.entries(value)) {
      if (key === 'asset' && typeof v === 'string') {
        if (!out.has(v)) out.set(v, where)
      } else assetsIn(v, where, out)
    }
  }
}

/** The screens' UI states worth drawing for `state`: at rest, the regulation overlay, and each builder tool over the site. */
function uis(state: GameState): ScreenUi[] {
  const out: ScreenUi[] = [IDLE_UI, { ...IDLE_UI, cursor: { ...IDLE_UI.cursor, showRegulation: true } }]
  if (state.act !== 'seed' && state.act !== 'build') return out
  const view = viewOf(state, IDLE_UI, [])
  if (view.screen !== 'builder') return out
  for (const entry of view.view.palette) for (const hover of [0, 245, 434]) out.push({ ...IDLE_UI, cursor: { ...IDLE_UI.cursor, tool: entry.tool, hover: hover as never } })
  return out
}

/** Every asset name the view models emit over one scripted run, sampled at every act change, every event and every 20th input. */
function emitted(persona: (typeof PERSONAS)[number]): Map<string, string> {
  const out = new Map<string, string>()
  let state: GameState = newGame(seedOf(1))
  let lastAct = ''
  for (let i = 0; state.act !== 'ending' && i < 400_000; i++) {
    const next = advanceGame(state, scriptedInput(state, persona))
    if (!next.ok) throw new Error(`${persona}: a scripted input was refused in ${state.act}`)
    state = next.state
    const where = `${persona} ${state.act} input ${i}`
    const events = next.events.filter((e) => e.kind !== 'footstep')
    if (state.act !== lastAct || events.length > 0 || i % 20 === 0) {
      for (const ui of state.act !== lastAct ? uis(state) : [IDLE_UI]) assetsIn(viewOf(state, ui, next.events), where, out)
    }
    if (state.act !== lastAct && state.act === 'breach') assetsIn(breachScenery(state.level, state.park), `${where} scenery`, out)
    lastAct = state.act
  }
  assetsIn(viewOf(state, IDLE_UI, []), `${persona} ending`, out)
  return out
}

describe('the models the player sees', () => {
  it('registers every name on the asset list', () => {
    expect(ASSETS.map((a) => a.name).filter((name) => !registered.has(name))).toEqual([])
  })

  it.each(PERSONAS)('registers every asset the view models emit in a whole %s run', (persona) => {
    const names = emitted(persona)
    expect(names.size).toBeGreaterThan(20)
    expect([...names].filter(([name]) => !registered.has(name)).map(([name, where]) => `${name} (first at ${where})`)).toEqual([])
  }, 1200_000)
})
