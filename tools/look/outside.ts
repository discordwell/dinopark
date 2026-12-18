// Usage: node tools/look/outside.ts <park|state.json>... : writes each night just outside the door with the
// map taken to .audit/look-states/outside-<park>.json, for tools/look/walk.ts to go on from.
import { readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import type { BreachAct, GameState } from '../../src/contract/game.ts'
import { advanceGame } from '../../src/core/game.ts'
import { nextOpeningInput } from '../../src/core/scripted/breachBot.ts'
import { atTheDoor, cutAt } from '../../src/core/testing/cut.ts'
import { isReferencePark } from '../../src/core/testing/referenceParks.ts'
import { buildReferencePark } from '../test-door/parks.ts'
import { root } from '../drive.ts'

/** The night as the test page opens it at `?park=<name>&attack=door`, with the map then taken. */
export async function outside(name: string): Promise<BreachAct> {
  // A name ending .json is a night already at the door, saved in .audit/look-states (a park cut early, say).
  const at = async (): Promise<BreachAct> => {
    if (name.endsWith('.json')) return JSON.parse(await readFile(join(root, '.audit', 'look-states', name), 'utf8')) as BreachAct
    if (!isReferencePark(name)) throw new Error(`${name}: not a reference park`)
    return atTheDoor(cutAt(buildReferencePark(name)).act)
  }
  let state: GameState = await at()
  for (let i = 0; state.act === 'breach' && state.breach.opening !== null; i++) {
    if (i > 600) throw new Error(`${name}: the map was not taken`)
    const next = advanceGame(state, { act: 'breach', input: nextOpeningInput(state) })
    if (!next.ok) throw new Error(`${name}: ${JSON.stringify(next.refusal)}`)
    state = next.state
  }
  if (state.act !== 'breach') throw new Error(`${name}: the night ended at the door`)
  return state
}


if (import.meta.url === `file://${process.argv[1]}`) {
  for (const name of process.argv.slice(2)) {
    const file = join(root, '.audit', 'look-states', `outside-${name.replace(/\.json$/, '')}.json`)
    await writeFile(file, JSON.stringify(await outside(name)))
    console.log(file)
  }
}
