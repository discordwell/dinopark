// node tools/play/seatSeen.ts [--only=zoo-1,island-7 | --kept=FILE] [--near=0.75]   R438: what of all the night DRAWS comes within an arm's length of his eyes in the front seat, anywhere along his track. tools/play/seatWays.ts asks what is solid there;
// braces between two legs, a crown, a fanlight are drawn and stop nobody. On every free coaster of the forty kept parks, or of a game a playtester kept. A row: what drew it, how near, how many metres along, how high over the rails, and at how many places.
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { createServer } from 'vite'

const flag = (k: string): string | undefined => process.argv.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3)
// The art gathers its assets with `import.meta.glob`, so it is loaded as Vite loads it.
const server = await createServer({ configFile: false, root: join(import.meta.dirname, '../..'), logLevel: 'error', server: { middlewareMode: true, hmr: false, watch: null }, appType: 'custom', optimizeDeps: { noDiscovery: true } })
const { seenFromSeat } = (await server.ssrLoadModule('/tools/play/seatSeenOf.ts')) as typeof import('./seatSeenOf.ts')
const { keptParks, nightsOf } = (await server.ssrLoadModule('/tools/play/seatWays.ts')) as typeof import('./seatWays.ts')
const near = Number(flag('near') ?? 0.75), sum = new Map<string, number>()
let rides = 0, clear = 0
const tell = (where: string, act: Parameters<typeof seenFromSeat>[0]): void => {
  for (const { coaster, rows } of seenFromSeat(act, near)) {
    rides++
    if (rows.length === 0) clear++
    for (const r of rows) { sum.set(r.what, (sum.get(r.what) ?? 0) + 1); console.log(`${where}: ${coaster}: ${r.what} ${r.off.toFixed(2)} m from his eyes at ${r.m} m, ${r.up.toFixed(1)} over the rails (${r.at}), at ${r.places} places`) }
  }
}
const file = flag('kept')
if (file !== undefined) {
  const { layLeg } = (await server.ssrLoadModule('/src/core/journey/legs.ts')) as typeof import('../../src/core/journey/legs.ts')
  const { openIsle } = (await server.ssrLoadModule('/src/core/keep/isleKeep.ts')) as typeof import('../../src/core/keep/isleKeep.ts')
  const { journeyIn, openNight } = (await server.ssrLoadModule('/src/core/keep/nightKeep.ts')) as typeof import('../../src/core/keep/nightKeep.ts')
  const text = readFileSync(file, 'utf8'), all = JSON.parse(text.slice(text.indexOf('{'), text.lastIndexOf('}') + 1)) as Record<string, string>, { stands } = JSON.parse(all['dinopark.game']!) as { stands: { isle: string; night: string } }
  const { isle } = openIsle(stands.isle)!.run
  tell(file.split('/').at(-1)!, openNight(stands.night, layLeg(isle, journeyIn(stands.night, isle)!))!)
} else {
  const only = flag('only')?.split(',')
  for (const [name, made] of Object.entries(keptParks())) {
    if (only !== undefined && !only.includes(name)) continue
    try { for (const { where, act } of nightsOf(name, made)) tell(where, act) } catch (e) { console.log(`${name}: no night: ${String(e).slice(0, 200)}`) }
  }
}
console.log(`${rides} free coasters, ${clear} with nothing drawn within ${near} m of his eyes; ${[...sum].sort((a, b) => b[1] - a[1]).map(([k, n]) => `${k} ${n}`).join('; ')}`)
await server.close()
process.exit(0)
