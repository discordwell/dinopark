// node tools/look/hand-states.mjs <out.png> [--only hip,eye,...] [--columns 6] [--width 240]   (hand-states.ts)
import { createServer } from 'vite'

const server = await createServer({ configFile: false, root: process.cwd(), logLevel: 'error', server: { middlewareMode: true, hmr: false, watch: null }, appType: 'custom', optimizeDeps: { noDiscovery: true } })
try { await server.ssrLoadModule('/tools/look/hand-states.ts') } finally { await server.close() }
