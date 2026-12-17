/**
 * Unit `shell`. The app: one GameState, the fixed-step loop (src/game/tech/loop.ts), the act flow
 * that mounts the right screen for `viewOf`, and window.__dino (src/contract/hooks.ts,
 * docs/dev/headless.md).
 */
import type { DinoHooks } from '../../contract/hooks.ts'
import type { Seed } from '../../contract/ids.ts'
import { todo } from '../../core/todo.ts'
import type { Stage } from '../../gfx/stage.ts'

export interface App {
  readonly hooks: DinoHooks
}

/** `headless` stops the frame loop: the clock moves only through hooks.step. */
export function createApp(stage: Stage, seed: Seed, options: { readonly headless: boolean }): App {
  return todo('shell: createApp')
}
