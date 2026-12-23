/** Other numbers of data/areas.ts for one run of a tool: `--set=DEARER.areaM=20,BIG_ONE.areas=3`. Imported before anything reads them. */
import * as data from '../../src/core/data/areas.ts'

for (const one of process.argv.find((x) => x.startsWith('--set='))?.slice(6).split(',') ?? []) {
  const [path, value] = one.split('=') as [string, string], keys = path.split('.')
  let at = data as unknown as Record<string, unknown>
  for (const k of keys.slice(0, -1)) at = at[k] as Record<string, unknown>
  if (!(keys.at(-1)! in at)) throw new Error(`no ${path} in data/areas.ts`)
  at[keys.at(-1)!] = Number(value)
}
