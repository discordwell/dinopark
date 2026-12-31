// The figures the island has on it from high up (src/assets/looks/brochure/areas/high/figures.ts): the outline of each kind, from the side, traced off its own model by day.
//   node tools/look/high-figures.ts OUT.ts [SHEET.svg]
// The model stands as it stands in its pen; what of it is seen from the side is laid on a grid, the grid's edge is followed all round, and corners that say nothing are left out.
import { writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { createServer } from 'vite'

const server = await createServer({ configFile: false, root: join(import.meta.dirname, '../..'), logLevel: 'error', server: { middlewareMode: true, hmr: false, ws: false, watch: null }, appType: 'custom', optimizeDeps: { noDiscovery: true } })
const { figures } = await server.ssrLoadModule('/tools/look/highFiguresOf.ts') as typeof import('./highFiguresOf.ts')
const { text, svg } = figures()
writeFileSync(process.argv[2]!, text)
if (process.argv[3]) writeFileSync(process.argv[3], svg)
await server.close()
process.exit(0)
