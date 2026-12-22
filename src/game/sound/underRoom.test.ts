/** Branch home/room-art: what the sound of the night is told of you under a keeper room (scene.ts). */
import { expect, it } from 'vitest'
import type { BreachAct } from '../../contract/game.ts'
import { fromCheckpoint } from '../../core/scripted/roomBot.ts'
import { oneNight } from '../../core/testing/oneNight.ts'
import { IDLE_UI, viewOf } from '../../core/view/screen.ts'
import { sceneOf } from './scene.ts'

const heard = (act: BreachAct) => {
  const scene = sceneOf(act, viewOf(act, IDLE_UI, []))
  if (scene.kind !== 'night') throw new Error(scene.kind)
  return scene
}

it('a tunnel sounds of steel underfoot and the room of concrete, and both know the hatches overhead', () => {
  const { act } = fromCheckpoint(oneNight('compact'))
  for (const room of act.level.rooms!) {
    const h = room.hatches[0]!
    const at = (p: { x: number; z: number }, below: boolean): BreachAct => ({ ...act, breach: { ...act.breach, player: { ...act.breach.player, at: { x: p.x, z: p.z }, inside: null, underground: below ? h.pen : null } } })
    expect(heard(at(h.at, false)).below).toBeUndefined()
    expect(heard(at(h.at, true)).surface).toBe('grille')
    expect(heard(at(h.at, true)).below).toEqual({ inRoom: false, hatches: room.hatches.map((x) => ({ x: x.at.x, z: x.at.z })) })
    expect(heard(at(room.lever.at, true)).surface).toBe('paving')
    expect(heard(at(room.lever.at, true)).below?.inRoom).toBe(true)
  }
})
