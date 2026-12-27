/** An island on the morning after its big night, with these men come home, for whoever looks at or tests that morning (`?areas=1&days=9&morning=Reyes,Dana`). The others were lost: the first of them in the control room, the second before anybody saw it, the rest later. */
import { bigComes, morningAfterBig } from '../areas/bigOne.ts'
import { startIsle, type IsleRun } from '../areas/run.ts'
import type { Isle } from '../areas/state.ts'
import { areaSpec } from '../data/areas.ts'
import { ROSTER } from '../data/risk.ts'
import { CELL_WORLD_METRES as M } from '../data/scale.ts'
import { KIND, xOf, yOf } from '../frontback/park.ts'
import type { NightReport } from '../frontback/morning.ts'

export function wokenAfter(isle: Isle, men: readonly string[]): { readonly run: IsleRun; readonly night: NightReport } {
  const run = startIsle({ ...isle, big: { on: isle.day, came: null } }), lost = ROSTER.filter((n) => !men.includes(n)).map((name, i) => ({ name, how: (['room', 'first'] as const)[i] ?? ('fell' as const) })), site = isle.areas[0]!.site
  bigComes(run)
  run.cut = true
  const hall = site.buildings.find((b) => b.kind === 'visitorCenter')!.id, night: NightReport = { ending: 'escape', broken: site.pens.slice(0, 2).map((p) => p.id), fallen: lost.map((l) => ({ name: l.name, building: l.how === 'fell' ? hall : -1, ...(l.how === 'first' ? { cut: true as const } : {}) })) }
  // What lay on a road and on the airfield, near enough to where a night has it.
  const free = [...site.kind.keys()].filter((c) => site.kind[c] === KIND.free && yOf(c) < 5 && xOf(c) > 12)[4] ?? 0, at = areaSpec('landing')
  const litter = [{ what: 'helicopter' as const, x: at.x + (xOf(free) + 0.5) * M, z: at.z + (yOf(free) + 0.5) * M, turn: 0.7 }, { what: 'jeep' as const, x: 640, z: 505, turn: 2 }, { what: 'tree' as const, x: 700, z: 506, turn: 1.4 }]
  if (!morningAfterBig(run, night, [], [], { men, lost }, litter)) throw new Error('no night was ahead')
  return { run, night }
}
