// What posing his two hands costs the page's thread, a picture: node tools/look/hands-cost.ts [--rounds 40]     microseconds, the median of so many rounds of 200 pictures each; and how many triangles and meshes are drawn.
import { createServer } from 'vite'

const server = await createServer({ configFile: false, root: process.cwd(), logLevel: 'error', server: { middlewareMode: true, hmr: false, ws: false, watch: null }, appType: 'custom', optimizeDeps: { noDiscovery: true } })
try {
  const { createHands } = (await server.ssrLoadModule('/src/assets/looks/brochure/ownhands/rig.ts')) as typeof import('../../src/assets/looks/brochure/ownhands/rig.ts')
  const { REST, STATES } = (await server.ssrLoadModule('/src/lookspage/own-hands/states.ts')) as typeof import('../../src/lookspage/own-hands/states.ts')
  const rounds = Number(process.argv[process.argv.indexOf('--rounds') + 1] ?? 40) || 40, press = { night: true, stock: undefined } as never
  for (const name of ['hip', 'walk', 'eye', 'round1', 'rifle', 'mag12', 'lever1']) {
    const rig = createHands(press), took: number[] = []
    let k = 0
    const pose = (): void => { k++; rig.pose({ ...REST, ...STATES[name]!, seconds: 3 + k / 60, walk: { metres: k / 40, pace: name === 'walk' ? 'walk' : 'still' } }, 1 / 60) }
    for (let i = 0; i < 3000; i++) pose()
    for (let r = 0; r < rounds; r++) { const from = performance.now(); for (let i = 0; i < 200; i++) pose(); took.push(((performance.now() - from) * 1000) / 200) }
    let triangles = 0, meshes = 0
    rig.root.traverseVisible((o) => { const g = (o as { geometry?: { getAttribute(n: string): { count: number } } }).geometry; if (g !== undefined) { meshes++; triangles += g.getAttribute('position').count / 3 } })
    console.log(`${name.padEnd(8)} ${took.sort((a, b) => a - b)[Math.floor(rounds / 2)]!.toFixed(0).padStart(5)} us   ${meshes} meshes, ${triangles} triangles`)
  }
} finally {
  await server.close()
}
