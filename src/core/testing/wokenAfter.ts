/** An island on the morning after its big night, with these men come home, for whoever looks at or tests that morning (`?areas=1&days=9&morning=Reyes,Dana`). The others were lost: the first of them in the control room, the second before anybody saw it, the rest later. */
import { bigComes, morningAfterBig } from '../areas/bigOne.ts'
import { startIsle, type IsleRun } from '../areas/run.ts'
import type { Isle } from '../areas/state.ts'
import { ROSTER } from '../data/risk.ts'
import type { NightReport } from '../frontback/morning.ts'

export function wokenAfter(isle: Isle, men: readonly string[]): { readonly run: IsleRun; readonly night: NightReport } {
  const run = startIsle({ ...isle, big: { on: isle.day, came: null } }), lost = ROSTER.filter((n) => !men.includes(n)).map((name, i) => ({ name, how: (['room', 'first'] as const)[i] ?? ('fell' as const) })), site = isle.areas[0]!.site
  bigComes(run)
  run.cut = true
  const hall = site.buildings.find((b) => b.kind === 'visitorCenter')!.id, night: NightReport = { ending: 'escape', broken: site.pens.slice(0, 2).map((p) => p.id), fallen: lost.map((l) => ({ name: l.name, building: l.how === 'fell' ? hall : -1, ...(l.how === 'first' ? { cut: true as const } : {}) })) }
  if (!morningAfterBig(run, night, [], [], { men, lost })) throw new Error('no night was ahead')
  return { run, night }
}
