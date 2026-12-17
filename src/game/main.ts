// The app shell (unit `shell`): boots the stage and the app, and installs window.__dino.
// `?headless=1` moves the clock only through window.__dino.step (docs/dev/headless.md).
// `?seed=N` picks the run's seed. `?fixture=breach|ending` opens a hand-built state (src/testing)
// for checking the screens before the acts that lead there exist. `?state=<file>` opens a GameState
// saved as JSON beside the page (a dev and proof tool: open any moment of a run without replaying it).
import type { GameState } from '../contract/game.ts'
import { seedOf, tickOf } from '../core/ids.ts'
import { isNotImplemented } from '../core/todo.ts'
import { createStage } from '../gfx/stage.ts'
import { createApp } from './app/hooks.ts'

const params = new URLSearchParams(location.search)
const headless = params.get('headless') === '1'
const seed = seedOf(Number(params.get('seed') ?? 1))

async function fixture(name: string | null): Promise<GameState | undefined> {
  if (name === null) return undefined
  const [{ buildPark, PLANS, riskOf }, { corridorLevel, corridorBreachState }] = await Promise.all([
    import('../testing/parks.ts'),
    import('../testing/levels.ts'),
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

async function saved(file: string | null): Promise<GameState | undefined> {
  if (file === null) return undefined
  const response = await fetch(new URL(file, location.href))
  if (!response.ok) throw new Error(`cannot load the state ${file}: ${response.status}`)
  return (await response.json()) as GameState
}

const status = document.getElementById('status')
const stage = createStage()
try {
  const app = createApp(stage, seed, { headless, start: (await saved(params.get('state'))) ?? (await fixture(params.get('fixture'))) })
  window.__dino = app.hooks
  status?.remove()
  app.hooks.step(0)
  app.hooks.ready = true
} catch (error) {
  if (!isNotImplemented(error)) throw error
  // The run cannot start until the act it starts in exists.
  if (status) status.textContent = `Dinopark cannot start yet. Not built: ${error.what}.`
}
