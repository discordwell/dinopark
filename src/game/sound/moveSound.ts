/** Unit `shell`. The move's last card heard (src/game/move/moveScreen.ts): the letter's own sound as it comes, and the zoo's bed on under it. */
import type { FbPark } from '../../core/frontback/park.ts'
import { fbSceneOf } from './dayScene.ts'
import { mountMute, rememberedMute } from './mute.ts'
import { createSoundPlayer } from './sound.ts'

/** Until it is disposed; none headless. */
export function createMoveSound(headless: boolean, park: FbPark): { dispose(): void } | null {
  if (headless) return null
  const player = createSoundPlayer(rememberedMute())
  const mute = mountMute(player)
  const scene = fbSceneOf({ park, dayShare: null, card: true, morning: false, framed: null })
  let raf = 0
  // Fed every frame, so the bed keeps going.
  const frame = (first: boolean): void => {
    player.play(first ? [{ sound: 'ui.letter', at: null, volume: 1 }] : [], null, scene)
    raf = requestAnimationFrame(() => frame(false))
  }
  frame(true)
  return {
    dispose() {
      cancelAnimationFrame(raf)
      mute.remove()
      player.dispose()
    },
  }
}
