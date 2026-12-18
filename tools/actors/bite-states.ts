// Usage: node tools/actors/bite-states.ts <out dir>
// The opening's staged moments on the three reference parks, as states to photograph (tools/actors/seen-frames.ts
// --shots): the grab in the dome, the bite at contact and its look-up, played by the skilled opening runner.
import { mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import type { BreachAct } from '../../src/contract/game.ts'
import { advanceBreach } from '../../src/core/acts/breach.ts'
import { GRAB_AT } from '../../src/core/breach/opening.ts'
import { OPENING } from '../../src/core/data/opening.ts'
import { TICK_HZ } from '../../src/core/data/scale.ts'
import { nextOpeningInput } from '../../src/core/scripted/breachBot.ts'
import { cutAt } from '../../src/core/testing/cut.ts'
import { REFERENCE_PARK_NAMES } from '../../src/core/testing/referenceParks.ts'
import { buildReferencePark } from '../test-door/parks.ts'

const out = process.argv[2]
if (!out) throw new Error('usage: node tools/actors/bite-states.ts <out dir>')
mkdirSync(out, { recursive: true })
// Seconds on the scene's clock (the view's turn, then the map beat) at which to keep a state: contact, mid look, the look's end.
const SCENE = [3.75, 4.9, 5.9]
for (const name of REFERENCE_PARK_NAMES) {
  let s: BreachAct = cutAt(buildReferencePark(name)).act
  const kept = new Set<string>()
  for (let i = 0; i < 90 * TICK_HZ && s.breach.opening; i++) {
    const o = s.breach.opening
    const scene = o.beat === 'outside' ? o.beatSeconds : o.beat === 'map' ? OPENING.viewTurnSeconds + o.beatSeconds : -1
    const keep = (label: string) => {
      if (kept.has(label)) return
      kept.add(label)
      writeFileSync(join(out, `${name}-${label}.json`), JSON.stringify(s))
    }
    if (o.beat === 'dome' && o.sinceCut >= GRAB_AT + 0.2) keep('grab')
    for (const at of SCENE) if (scene >= at) keep(`bite-${at}`)
    const next = advanceBreach(s, o.beat === 'map' ? { ...nextOpeningInput(s), use: false } : nextOpeningInput(s))
    if (!next.ok || next.state.act !== 'breach') break
    s = next.state
    if (kept.size === SCENE.length + 1) break
  }
  console.log(`${name}: ${[...kept].join(', ')}`)
}
