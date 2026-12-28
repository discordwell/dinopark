// What stands by night higher than a man and has a side with nothing drawn on it, that one stands before at a few paces (614; playtest day-6, 2026-12-27: "a huge flat dark-green wall without any drawing on it in the
// river beside the road, which I walked into; could not tell what it was"). Every leg of the night across an island, each thing as the night really draws it (blankOf.ts).
//
//   node tools/play/blank.ts [--islands=1-4] [--legs=roads,areas] [--most=3] [--all (also where nobody comes before it)]
//
// By what it is and by which of its eight sides (0: its front, 4: its back): how many, and where one stands before the first of them.
import { createServer } from 'vite'

const arg = (name: string, or: string): string => process.argv.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3) ?? or
const server = await createServer({ configFile: false, root: process.cwd(), logLevel: 'error', server: { middlewareMode: true, hmr: false, watch: null }, appType: 'custom', optimizeDeps: { noDiscovery: true } })
const { blanksOf } = (await server.ssrLoadModule('/tools/play/blankOf.ts')) as typeof import('./blankOf.ts')
const { legsOfIsland } = (await server.ssrLoadModule('/tools/play/islandLegs.ts')) as typeof import('./islandLegs.ts')
const [a, b] = arg('islands', '1').split('-').map(Number) as [number, number?], by = new Map<string, { n: number; at: string[] }>()
let legs = 0
for (let island = a; island <= (b ?? a); island++) for (const [leg, lay] of legsOfIsland(island)) {
  if (!arg('legs', 'roads').includes(leg.startsWith('road') ? 'roads' : 'areas')) continue
  legs++
  for (const q of blanksOf(lay())) {
    if (q.from === null && !process.argv.includes('--all')) continue
    const key = `${q.what} side ${q.side}`, s = by.get(key) ?? { n: 0, at: [] }
    s.n++
    s.at.push(`${island}/${leg} ${q.id} at ${q.x},${q.z}${q.from === null ? '' : ` from ${q.from.x},${q.from.z}`}`)
    by.set(key, s)
  }
}
console.log(`${legs} legs`)
for (const [what, s] of [...by].sort((p, q) => q[1].n - p[1].n)) console.log(`${String(s.n).padStart(5)} ${what}   ${s.at.slice(0, Number(arg('most', '2'))).join(' | ')}`)
await server.close()
process.exit(0)
