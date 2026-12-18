// node tools/actors/feed-probe.ts <state>: advance 1 s idle, print nearby actors' attention, mode and view clip/glints.
import { readFileSync } from 'node:fs'
import type { GameState } from '../../src/contract/game.ts'
import { advanceGame } from '../../src/core/game.ts'
import { breachView } from '../../src/core/view/firstPersonView.ts'
let state = JSON.parse(readFileSync(process.argv[2]!, 'utf8')) as GameState
const idle = { yawDelta: 0, pitchDelta: 0, moveX: 0, moveZ: 0, sprint: false, crouch: false }
for (let t = 0; t <= 30; t++) {
  if (t % 8 === 0 && state.act === 'breach') {
    const b = state.breach
    const v = breachView(state as never, [])
    const near = b.actors.filter((a) => Math.hypot(a.at.x - b.player.at.x, a.at.z - b.player.at.z) < 20 && a.mode !== 'dead')
    console.log(t, near.map((a) => { const e = v.entities.find((e) => e.key === `actor:${a.id}`); const g = v.glints.find((g) => g.key === `actor:${a.id}`); return `${a.kind[0]}${a.id} ${a.mode} ${b.attention[a.id]?.state} ${e?.clip} ${g?.kind ?? '-'}` }).join(' | '))
  }
  const next = advanceGame(state, { act: 'breach', input: idle } as never)
  if (!next.ok) throw new Error('refused')
  state = next.state
}
