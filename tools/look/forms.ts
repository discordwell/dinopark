// Usage: node tools/look/forms.ts [ASSET,ASSET...] [--dots=0.02,0.05,0.12,0.25,0.5]     what a simpler form leaves of an asset's triangles (formsOf.ts), without a browser.
import { createServer } from 'vite'

const args = process.argv.slice(2), dots = args.find((a) => a.startsWith('--dots='))?.slice(7) ?? '0.02,0.05,0.12,0.25,0.5'
const names = args.find((a) => !a.startsWith('--')) ?? 'fence.wire,prop.lamp,plant.rosette,plant.meadow,plant.areca,plant.sea-almond,platform.viewing,ground.exhibit,person.guest,building.yard,prop.left,prop.bench,prop.flowerbed,fence.heavy'
const server = await createServer({ server: { middlewareMode: true }, appType: 'custom', logLevel: 'error' })
try {
  const { formsOf } = (await server.ssrLoadModule('/tools/look/formsOf.ts')) as typeof import('./formsOf.ts')
  for (const row of formsOf(names.split(','), dots.split(',').map(Number))) console.log(row)
} finally { await server.close() }
process.exit(0)
