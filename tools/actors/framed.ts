// Usage: node tools/actors/framed.ts [--parks compact,sprawling,exposed] [--players backTurner,firstTimer,frightened] [--minutes 15] [--each 3] [--sides rules,near,far] [--states dir] [--verbose]
// Round thirteen, step 2 (R154; the owner's "the guard runs in. The dinosaur turns and jumps on him instead. Both die"): the
// share of each man's scene in which he and the animal are on the print, 12 rows or more and clear of the hands and the HUD,
// and whether his fall is seen, on the scripted players' own saves over the three parks, with the look still from the hit
// and turned 30 degrees either way after his shot (framed-run.ts says how). --sides: whose side he comes from: the rules'
// event's (`rules`), the side of your look the striker stood on (`near`), or the other (`far`).
// --states <dir>: also writes, for each save that lands with nobody at the keys, its state 1.5 s before (framed-<park>-<n>.json),
// for tools/actors/scene-frames.ts to draw on the page.
// Target (the brief): his fall seen in every save, and he is on the print two thirds of the scene or more.
import { mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { createServer } from 'vite'
import { root } from '../drive.ts'
import type { BreachProfile } from '../../src/core/data/bot.ts'
import { REFERENCE_PARK_NAMES, type ReferenceParkName } from '../../src/core/testing/referenceParks.ts'

const args = process.argv.slice(2)
const flag = (name: string): string | null => {
  const i = args.indexOf(name)
  return i >= 0 ? (args[i + 1] ?? null) : null
}
const parks = (flag('--parks')?.split(',') ?? REFERENCE_PARK_NAMES) as ReferenceParkName[]
const players = (flag('--players')?.split(',') ?? ['backTurner', 'firstTimer', 'frightened']) as BreachProfile[]
const minutes = Number(flag('--minutes') ?? 15)
const each = Number(flag('--each') ?? 3)
const sides = (flag('--sides')?.split(',') ?? ['rules', 'near']) as ('rules' | 'near' | 'far')[]
const verbose = args.includes('--verbose')
const statesDir = flag('--states')
const TARGET = 2 / 3

const server = await createServer({ root, logLevel: 'error', server: { middlewareMode: true, hmr: false }, appType: 'custom' })
try {
  const run = (await server.ssrLoadModule('/tools/actors/framed-run.ts')) as typeof import('./framed-run.ts')
  const rows: NonNullable<ReturnType<typeof run.play>>[] = []
  for (const park of parks) {
    const found = run.findSaves(park, players, minutes, each)
    console.log(`${park}: ${found.length} saves (${found.map((f) => `${f.profile} ${(f.before.breach.tick / 20).toFixed(0)} s ${f.asset.slice(7)} at ${f.bearing.toFixed(0)} deg ${f.metres.toFixed(1)} m, rules' side ${f.save.from}`).join('; ')})`)
    if (statesDir) {
      mkdirSync(statesDir, { recursive: true })
      found.forEach((f, n) => {
        const lands = run.idleSave(f)
        if (lands === null) return console.log(`  ${park} ${n}: with nobody at the keys the save does not land; no state written`)
        writeFileSync(join(statesDir, `framed-${park}-${n}.json`), JSON.stringify(f.earlier))
        console.log(`  ${join(statesDir, `framed-${park}-${n}.json`)}: the save lands ${lands.toFixed(2)} s in`)
      })
    }
    for (const f of found) for (const side of sides) for (const look of ['still', 'left', 'right'] as const) {
      const r = run.play(f, side, look)
      if (!r) continue
      rows.push(r)
      const pc = (x: number) => `${Math.round((100 * x) / r.seconds)}%`
      console.log(`  ${r.park.padEnd(9)} ${r.asset.slice(7).padEnd(13)} ${r.bearing.toFixed(0).padStart(4)} deg ${r.side.padEnd(5)} ${r.scene.padEnd(18)} look ${r.look.padEnd(5)} man ${pc(r.man['16:9']!)}/${pc(r.man['16:10']!)} animal ${pc(r.animal['16:9']!)}/${pc(r.animal['16:10']!)} fall ${r.fall['16:9'] ? 'seen' : 'NOT'}/${r.fall['16:10'] ? 'seen' : 'NOT'} (lies at ${r.lies ? `${r.lies.u.toFixed(2)},${r.lies.v.toFixed(2)}, ${r.lies.pixels} px shown` : 'off the print'}) without round 13 it jumped ${r.jump.toFixed(2)} m; to the sight's line ${r.sight.toFixed(2)} m, to the line on it ${r.onIt.toFixed(2)} m; at the cut the man ${r.cut.man.toFixed(2)} m, the animal ${r.cut.animal.toFixed(2)} m (16:9/16:10, of ${r.seconds.toFixed(2)} s)`)
      if (verbose) for (const [t, h, a, d] of r.trace) console.log(`    ${t.toFixed(2)} s man ${h ? h.join('-') : '-'} animal ${a ? a.join('-') : '-'} sight ${d}`)
    }
  }
  for (const side of sides) {
    const of = rows.filter((r) => r.side === side)
    const cuts = of.filter((r) => r.look === 'still')
    console.log(`${side}: at the cut (the rules' place against the scene's, look still) the man ${cuts.map((r) => r.cut.man.toFixed(2)).join(', ')} m; the animal ${cuts.map((r) => r.cut.animal.toFixed(2)).join(', ')} m`)
    console.log(`${side}: before the animal turns, the man's least metres to the sight's line ${Math.min(...of.map((r) => r.sight)).toFixed(2)}, to the line from your eye to the animal ${Math.min(...of.map((r) => r.onIt)).toFixed(2)} (over ${of.length})`)
  }
  for (const side of sides)
    for (const w of ['16:9', '16:10']) {
      const of = rows.filter((r) => r.side === side)
      const share = (r: (typeof rows)[number], k: 'man' | 'animal') => r[k][w]! / r.seconds
      const median = (xs: number[]) => [...xs].sort((a, b) => a - b)[Math.floor(xs.length / 2)] ?? 0
      console.log(
        `${side} ${w}: fall seen ${of.filter((r) => r.fall[w]).length} of ${of.length}; man on the print two thirds or more ${of.filter((r) => share(r, 'man') >= TARGET).length} of ${of.length} (median ${Math.round(100 * median(of.map((r) => share(r, 'man'))))}%, least ${Math.round(100 * Math.min(...of.map((r) => share(r, 'man'))))}%); animal median ${Math.round(100 * median(of.map((r) => share(r, 'animal'))))}%, least ${Math.round(100 * Math.min(...of.map((r) => share(r, 'animal'))))}%`,
      )
    }
} finally {
  await server.close()
}
