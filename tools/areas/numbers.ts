/** Other numbers for one run of a tool, of the island's, the zoo's, its clock's or the move's: `--set=DEARER.areaM=20,WEIGHT.hard.months=6`. Imported before anything reads them. */
import * as areas from '../../src/core/data/areas.ts'
import * as breaks from '../../src/core/data/breaks.ts'
import * as breeding from '../../src/core/data/breeding.ts'
import * as control from '../../src/core/data/control.ts'
import * as frontBack from '../../src/core/data/frontBack.ts'
import * as running from '../../src/core/data/running.ts'
import * as theMove from '../../src/core/data/theMove.ts'

const TABLES = [areas, breaks, breeding, control, running, frontBack, theMove] as unknown as readonly Readonly<Record<string, unknown>>[]
for (const one of process.argv.find((x) => x.startsWith('--set='))?.slice(6).split(',') ?? []) {
  const [path, value] = one.split('=') as [string, string], [table, ...keys] = path.split('.') as [string, ...string[]]
  let at = TABLES.find((t) => table in t)?.[table] as Record<string, unknown> | undefined
  for (const k of keys.slice(0, -1)) at = at?.[k] as Record<string, unknown> | undefined
  if (!at || !(keys.at(-1)! in at)) throw new Error(`no ${path} in the data`)
  at[keys.at(-1)!] = Number(value)
}
