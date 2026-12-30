// Usage: node tools/look/even-build.ts OUT [CHECKOUT]
// The game's own page alone, every function by its name, for tools/look/even.ts: a checkout with some of its documents' pictures left out builds as well, and a profile can be read.
import { resolve } from 'node:path'
import { build } from 'vite'

const [out = '.audit/even', from = '.'] = process.argv.slice(2), root = resolve(from)
await build({ root, configFile: false, base: './', logLevel: 'warn', worker: { rolldownOptions: { output: { entryFileNames: 'assets/w-[hash].js' } } }, build: { outDir: resolve(out), emptyOutDir: true, minify: false, rolldownOptions: { input: { game: resolve(root, 'index.html') } } } })
