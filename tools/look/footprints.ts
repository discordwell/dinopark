// Writes src/core/data/footprints.ts: how each thing the night draws, and the rules had no body for, stands on the ground between a knee and a head.
//
//   node tools/look/footprints.ts          writes the table
//   node tools/look/footprints.ts --check  says whether it is as the art is
//
// Each asset is built as the night draws it and cut to the band; what a body 0.6 m wide cannot get into from outside is filled; the rest is covered by rectangles
// of its own frame, the largest first. src/core/breach/heights.ts lays them where nothing solid stands yet.
import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { createServer } from 'vite'

const file = join(import.meta.dirname, '../../src/core/data/footprints.ts')
const server = await createServer({ configFile: false, root: join(import.meta.dirname, '../..'), logLevel: 'error', server: { middlewareMode: true, hmr: false, watch: null }, appType: 'custom', optimizeDeps: { noDiscovery: true } })
const { footprints } = (await server.ssrLoadModule('/tools/look/footprintsOf.ts')) as typeof import('./footprintsOf.ts')
const text = footprints()
await server.close()
if (process.argv.includes('--check')) {
  const same = readFileSync(file, 'utf8') === text
  console.log(same ? 'the table is as the art is' : 'the art has changed: node tools/look/footprints.ts')
  process.exit(same ? 0 : 1)
}
writeFileSync(file, text)
console.log(text.split('\n').filter((l) => l.startsWith("  '")).map((l) => `${l.slice(0, 60)}... ${(l.match(/\[/g)?.length ?? 1) - 1} rectangles`).join('\n'))
process.exit(0)
