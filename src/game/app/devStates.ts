/** Dev and proof tools: `?state=<file>`, a GameState saved as JSON beside the page, and `?fixture=breach|ending`, a hand-built one (src/testing). */
import type { GameState } from '../../contract/game.ts'
import { seedOf, tickOf } from '../../core/ids.ts'
import type { Stage } from '../../gfx/stage.ts'
import { createApp } from './hooks.ts'

async function fixture(name: string, seed: ReturnType<typeof seedOf>): Promise<GameState> {
  const [{ buildPark, PLANS, riskOf }, { corridorLevel, corridorBreachState }] = await Promise.all([
    import('../../testing/parks.ts'),
    import('../../testing/levels.ts'),
  ])
  const park = buildPark(PLANS.THRILL_SEEKER)
  const base = { version: 1, seed, park, risk: riskOf(PLANS.THRILL_SEEKER) } as const
  switch (name) {
    case 'breach': {
      const level = corridorLevel()
      return { ...base, act: 'breach', level, breach: corridorBreachState(level) }
    }
    case 'ending': {
      const [first] = park.detail
      return {
        ...base,
        act: 'ending',
        card: {
          ending: 'escape',
          valuationM: 900,
          sold: false,
          sharePercent: 25,
          fates: park.detail.map((m, i) => ({ member: m.id, name: m.name, fate: i === 0 ? 'died' : 'survived' })),
          hits: first ? [{ tick: tickOf(0), cause: { kind: 'headline' }, takenBy: first.id, died: true }] : [],
          reloads: 1,
          breachSeconds: 754,
          causedShare: 1,
        },
      }
    }
  }
  throw new Error(`no fixture named ${name}; try breach or ending`)
}

async function saved(file: string): Promise<GameState> {
  const response = await fetch(new URL(file, location.href))
  if (!response.ok) throw new Error(`cannot load the state ${file}: ${response.status}`)
  return (await response.json()) as GameState
}

export async function openDevState(stage: Stage, params: URLSearchParams, headless: boolean): Promise<void> {
  const file = params.get('state')
  const start = file !== null ? await saved(file) : await fixture(params.get('fixture')!, seedOf(Number(params.get('seed') ?? 1)))
  const app = createApp(stage, { headless, start })
  window.__dino = app.hooks
  app.hooks.step(0)
  app.hooks.ready = true
}
