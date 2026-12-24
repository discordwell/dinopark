// What trueShot.ts measures, from the shell: node tools/actors/true-shot.ts [--kinds=] [--poses=] [--metres=] [--from=] [--above=] [--each] [--picture]
import { createServer } from 'vite'
import { root } from '../drive.ts'

const server = await createServer({ root, logLevel: 'error', server: { middlewareMode: true, hmr: false }, appType: 'custom' })
try {
  const { table } = (await server.ssrLoadModule('/tools/actors/trueShot.ts')) as typeof import('./trueShot.ts')
  table(process.argv.slice(2))
} finally {
  await server.close()
}
