import { playRunning, type Builder } from '../../src/core/running/play.ts'
import { act } from '../../src/core/frontback/actions.ts'
import { reading } from '../../src/core/frontback/hand.ts'
import { animalView } from '../../src/core/view/runView.ts'
const frame = { signs: [], mends: [], need: { kind: 'open' } } as const
for (const player of ['optimiser', 'follower', 'careful'] as Builder[]) for (let seed = 1; seed <= 8; seed++) {
  const { run } = playRunning(seed, player, { leaves: true })
  run.park = { ...run.park, cashM: 1000 }
  let said = ''
  for (const p of run.park.pens) {
    const card = animalView(run, p.id, null, frame)!
    const out = card.tower.offer ? act(run.park, { type: 'tower', id: p.id }) : null
    if (!out?.ok) continue
    said += ` ${p.name}+${card.towerBrings}${card.towerShares ? `<${card.towerShares}>` : ''}`
    run.park = out.park
  }
  console.log(player, seed, run.park.pens.length, said, reading(run.park).towers.map((t) => `${t.pen}:${t.tag}:${t.shared}`).join(' '))
}
