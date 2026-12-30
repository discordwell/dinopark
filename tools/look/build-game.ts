// The game's own page alone, built into a folder, for a checkout that has not the pictures the proof pages show: node tools/look/build-game.ts FOLDER
import { build } from 'vite'
import { root } from '../drive.ts'

await build({ root, configFile: false, base: './', logLevel: 'warn', worker: { rolldownOptions: { output: { entryFileNames: 'assets/w-[hash].js' } } }, build: { outDir: process.argv[2]!, emptyOutDir: true, rolldownOptions: { input: { game: `${root}/index.html` } } } })
