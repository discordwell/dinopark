// A script that needs the art, through Vite: node .audit/run.mjs .audit/noses.ts
import { createServer } from 'vite'
const file = process.argv[2]
const server = await createServer({ server: { middlewareMode: true, hmr: false, ws: false }, appType: 'custom', logLevel: 'error' })
try { await server.ssrLoadModule(`/${file}`) } catch (e) { console.log(e.stack ?? e) }
await server.close()
process.exit(0)
