// Usage: pnpm proof:shapes [seed]
// Builds a linear park and a sprawling one (tools/shapes/plans.ts: the same three animals, fences,
// platforms, errand and seed act) on the same seed, plays each with scripted inputs from the seed
// act to the ending in Node (tools/shapes/play.ts), then opens the built game at the saved states of
// each run (`?state=`) and photographs the same frames of both at 960x540 into
// docs/proof/shapes/<linear|sprawling>/: the park in the builder as built, the generated level from
// above, the breach map, and first-person frames stepping out of the bunker, at the first relay,
// mid-route and on the approach to the strongpoint. Writes docs/proof/shapes/README.md with the
// level's numbers side by side. Fails on a page or console error or a flat frame, and before any
// frame when a park's walk ends a spur at no viewing point or the loop walks no less again (R85).
import { mkdir, rm, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import type { Page } from 'playwright'
import type { BreachAct, GameState } from '../src/contract/game.ts'
import { seedOf } from '../src/core/ids.ts'
import { driveBuild, isFlat, root } from './drive.ts'
import { levelMap, levelNumbers, walkFaults, walkNumbers, type LevelNumbers, type WalkNumbers } from './shapes/numbers.ts'
import { LINEAR_SHAPE, SPRAWLING_SHAPE } from './shapes/plans.ts'
import { playShape, type Beat, type ShapeRun } from './shapes/play.ts'

const seedArg = Number(process.argv.slice(2).find((a) => /^\d+$/.test(a)) ?? 1)
const seed = seedOf(seedArg)
const out = join(root, 'docs', 'proof', 'shapes')
const SHAPES = [
  { key: 'linear', plan: LINEAR_SHAPE },
  { key: 'sprawling', plan: SPRAWLING_SHAPE },
] as const

/** The frames of each set, in order: file name, caption, and the state it shows. */
const FRAMES: readonly { readonly file: string; readonly caption: string; readonly of: (run: ShapeRun) => GameState | 'level'; readonly map?: true; readonly clear?: true }[] = [
  { file: '01-builder', caption: 'The park in the builder as built, as the player sees it', of: (r) => r.built },
  { file: '02-builder-clear', caption: 'The same, zoomed out with the wheel and the panels hidden for this frame', of: (r) => r.built, clear: true },
  { file: '03-level', caption: 'The generated level from above (drawn by this tool from the level data)', of: () => 'level' },
  { file: '04-map', caption: 'The breach map (hold M), stepping out of the bunker', of: (r) => r.beats.door, map: true },
  { file: '05-door', caption: 'Stepping out of the bunker', of: (r) => r.beats.door },
  { file: '06-first-relay', caption: 'Walking up to the first relay, four seconds out', of: (r) => r.beats.firstRelay },
  { file: '07-mid-route', caption: 'Mid-route (three seconds past the relay that turns on half of them), looking along the way ahead', of: (r) => r.beats.midRoute },
  { file: '08-strongpoint', caption: 'The approach to the strongpoint, two cells out, the camera turned to face it', of: (r) => r.beats.strongpoint },
]

/**
 * What a person reading the frames concludes. Written by the proof lane after looking at every frame
 * of the run on 2026-12-17; update it when the frames change what it says.
 */
const VERDICT = `Read on 2026-12-17 at main 4d0917d (the graphics lane's night scene, R28). The builder frames, the level plate and the breach map tell the two parks apart at a glance: a short corridor with every relay within a few cells of the bunker, against a loop round the whole map with relays and stations at its far corners. The eye-level frames 05 to 08 now show a dark dressed park with a railed walk and red relay beacons over the trees, and there is one cue: in the linear park several beacons stand close together ahead (linear/07-mid-route.png), in the sprawling park one at a time, far apart (sprawling/07-mid-route.png). It is not enough: shown frames 05 to 08 without names, a person could not say which park is the corridor and which the loop, since nothing at eye level shows a corner, a branch or how far the route runs, and the breach map, which could, draws no walk and no pens and prints labels over each other (asks to the graphics and browser lanes).`

const started = performance.now()
const runs = SHAPES.map(({ key, plan }) => ({ key, run: playShape(plan, seed) }))
for (const { key, run } of runs) console.log(`${key}: played to ${run.final.act} in ${run.inputs} inputs`)
const walks = runs.map((r) => walkNumbers(r.run.built.park)) as [WalkNumbers, WalkNumbers]
const faults = walkFaults(...walks)
if (faults.length > 0) throw new Error(`the parks are not the shapes they are meant to be on seed ${seedArg}: ${faults.join('; ')}`)

/** The level as cells: the site, the park, the tour and its relays, drawn in the page as a picture. */
async function drawLevel(page: Page, act: BreachAct, title: string): Promise<void> {
  const rows = levelMap(act).slice(1).map((r) => r.slice(4))
  await page.setContent(`<!doctype html><body style="margin:0;background:#10181c"><canvas width="960" height="540"></canvas></body>`)
  await page.evaluate(
    ({ rows, title }) => {
      const canvas = document.querySelector('canvas') as HTMLCanvasElement
      const ctx = canvas.getContext('2d') as CanvasRenderingContext2D
      const size = 22
      const left = (960 - rows[0]!.length * size) / 2
      const top = 40
      const colour: Record<string, string> = {
        '.': '#6f8f4e', f: '#2f5a2c', '^': '#8a8170', '~': '#2b5d86', '#': '#e0cf9a', ':': '#a89c86', '+': '#f2a541',
        v: '#ffffff', $: '#3fa7d6', K: '#d64545', X: '#f5e663', L: '#9a7fd1', V: '#c9c9c9',
      }
      ctx.fillStyle = '#10181c'
      ctx.fillRect(0, 0, 960, 540)
      ctx.font = 'bold 18px sans-serif'
      ctx.fillStyle = '#eee'
      ctx.fillText(title, left, 26)
      rows.forEach((row, y) => {
        ;[...row].forEach((ch, x) => {
          const pen = /[A-Za-z]/.test(ch) && !'KXLVvf'.includes(ch)
          ctx.fillStyle = /\d/.test(ch) ? '#ff5a1f' : pen ? (ch === ch.toLowerCase() ? '#b5523b' : '#7a4b2a') : (colour[ch] ?? '#555')
          ctx.fillRect(left + x * size, top + y * size, size - 1, size - 1)
          if (/\d/.test(ch) || pen) {
            ctx.fillStyle = '#fff'
            ctx.font = 'bold 14px sans-serif'
            ctx.fillText(ch, left + x * size + 7, top + y * size + 17)
          }
        })
      })
      ctx.font = '13px sans-serif'
      ctx.fillStyle = '#ccc'
      ctx.fillText('walk #   tour off the walk +   relays 1..n in tour order   station $   bunker K   strongpoint X   pens by letter (lower case: loose)', left, top + rows.length * size + 18)
    },
    { rows, title },
  )
}

await driveBuild(3 * 3600, async (page, url) => {
  const states = join(root, 'dist', 'shapes')
  await mkdir(states, { recursive: true })
  for (const { key, run } of runs) {
    const dir = join(out, key)
    await rm(dir, { recursive: true, force: true })
    await mkdir(dir, { recursive: true })
    for (const frame of FRAMES) {
      const what = frame.of(run)
      const file = join(dir, `${frame.file}.png`)
      if (what === 'level') await drawLevel(page, run.start, `${key}: the generated level, seed ${seedArg}`)
      else {
        const name = `${key}-${frame.file}.json`
        await writeFile(join(states, name), JSON.stringify(what))
        await page.goto(url(`index.html?headless=1&seed=${seedArg}&state=shapes/${name}`))
        await page.waitForFunction(() => window.__dino?.ready === true, undefined, { timeout: 0 })
        if (frame.map) await page.keyboard.down('KeyM')
        if (frame.clear) {
          await page.addStyleTag({ content: '.overlay, .help { display: none !important; }' })
          await page.mouse.move(480, 270)
          await page.mouse.wheel(0, 250)
          // Off the site, so no cell is highlighted under the pointer.
          await page.mouse.move(4, 4)
        }
        // The map is up in the hands once the rules have seen M held; 4.2 s shows its circle closing on you (R56).
        await page.evaluate((s) => window.__dino!.step(s), frame.map ? 4.2 : 0)
      }
      const png = await page.screenshot({ path: file, timeout: 300_000 })
      if (frame.map) await page.keyboard.up('KeyM')
      if (await isFlat(page, png)) throw new Error(`${file} is one flat colour`)
      console.log(`docs/proof/shapes/${key}/${frame.file}.png at ${Math.round((performance.now() - started) / 1000)} s`)
    }
  }
})

await writeFile(join(out, 'README.md'), readme())
console.log(`docs/proof/shapes/README.md; ${Math.round((performance.now() - started) / 1000)} s in all`)

function readme(): string {
  const [linear, sprawling] = runs.map((r) => ({ ...r, numbers: levelNumbers(r.run.start.level) })) as [Numbered, Numbered]
  const pct = (x: number): string => `${Math.round(x * 100)}%`
  const rows: readonly [string, (n: LevelNumbers) => string][] = [
    ['Tour, walking distance in cells (section 4, step 9)', (n) => String(n.tourCells)],
    ['Tour, cells stepped through', (n) => String(n.tourSteps)],
    ['Turns along the tour', (n) => String(n.turns)],
    ['Relays', (n) => String(n.relays)],
    ['Stations', (n) => String(n.stations)],
    ['Fodder packs', (n) => String(n.packs)],
    ['Distinct cells the tour crosses', (n) => String(n.distinctTourCells)],
    ['Tour bounding box, cells', (n) => `${n.spanCells.w} x ${n.spanCells.h}`],
    ['Share of the site inside that box', (n) => pct(n.spanShare)],
    ['Share of the site on the tour or beside it', (n) => pct(n.groundShare)],
    ['Farthest relay from the bunker door, cells', (n) => String(n.farthestRelayCells)],
    ['Public cells (walk, viewing points)', (n) => String(n.publicCells)],
    ['Public cells on the tour or beside it (R20)', (n) => `${n.touredPublicCells} (${pct(n.coverageShare)})`],
    ['Generator estimate, minutes', (n) => String(n.estimateMinutes)],
  ]
  const walkRows: readonly [string, (w: WalkNumbers) => string][] = [
    ['Guest walk, cells', (w) => String(w.walkCells)],
    ['Walk cells walked again (r27b)', (w) => String(w.walkedAgain)],
    ['Dead ends of the walk (R85), at no viewing point', (w) => `${w.deadEnds}, ${w.blindEnds}`],
  ]
  const played = (r: ShapeRun): string => (r.final.act === 'ending' ? `${(r.final.card.breachSeconds / 60).toFixed(1)} min, ${r.final.card.ending}` : `stopped in ${r.final.act}`)
  // One decimal: Series B pays a year of each park's own takings, which is no round sum (economy, 19:25Z).
  const money = (r: ShapeRun): string => r.built.park.rounds.map((x) => `$${Number(x.amountM.toFixed(1))}M ${x.kind}`).join(', ')
  const beats: readonly Beat[] = ['door', 'firstRelay', 'midRoute', 'strongpoint']
  const at = (r: ShapeRun, b: Beat): string => `${(r.beats[b].breach.tick / 30).toFixed(0)} s`
  return `# A linear park and a sprawling park as levels

Made by \`pnpm proof:shapes ${seedArg}\` (tools/proof-shapes.ts). Both parks are built on seed ${seedArg} by the scripted builder from tools/shapes/plans.ts, then played with scripted inputs from the seed act through demo day, Series A, six days of operations and the IPO into the breach and on to the ending (the careful first-timer's standing orders and the breach bot of src/core/scripted). Each frame below is the built game (\`dist/\`, software WebGL in headless Chromium) opened at the saved state of that moment with \`?state=\`.

Both parks hold the same animals behind the same fences (a stegosaurus behind wire, a dilophosaurus behind the electric fence, a triceratops behind wire), five viewing platforms (two, two and one), the same errand and the same seed act, so both raised the same money: ${money(linear.run)} (linear) and ${money(sprawling.run)} (sprawling). The linear park is section 4's linear park from docs/design/01-mechanics.md: one walk up from the gate and back with every exhibit beside it. The sprawling park spreads the same three pens to the north, the far south-west and the far east, joined by one loop round the map with a spoke to each platform and three stations.

## What differs, read from the generated level

| | Linear | Sprawling |
|---|---|---|
${rows.map(([label, f]) => `| ${label} | ${f(linear.numbers)} | ${f(sprawling.numbers)} |`).join('\n')}
${walkRows.map(([label, f]) => `| ${label} | ${f(walks[0])} | ${f(walks[1])} |`).join('\n')}
| The scripted breach, game clock | ${played(linear.run)} | ${played(sprawling.run)} |
${beats.map((b) => `| Beat \`${b}\` reached at | ${at(linear.run, b)} | ${at(sprawling.run, b)} |`).join('\n')}

The numbers come from \`levelNumbers\` in tools/shapes/numbers.ts; tools/shapes/shapes.test.ts fails if the two levels stop differing in them.

## Read by eye

${VERDICT}

## The two sets side by side

| | Linear | Sprawling |
|---|---|---|
${FRAMES.map((f) => `| ${f.caption} | ![linear ${f.file}](linear/${f.file}.png) | ![sprawling ${f.file}](sprawling/${f.file}.png) |`).join('\n')}

## The levels in characters

Pens by species letter (S stegosaurus, D dilophosaurus, C triceratops; lower case when loose), \`#\` walk, \`:\` service road, \`+\` tour cells off the walk, digits the relays in tour order, \`$\` station, \`K\` bunker, \`X\` strongpoint, \`L\` lab, \`V\` visitor center.

Linear:

\`\`\`
${levelMap(linear.run.start).join('\n')}
\`\`\`

Sprawling:

\`\`\`
${levelMap(sprawling.run.start).join('\n')}
\`\`\`
`
}

type Numbered = { key: string; run: ShapeRun; numbers: LevelNumbers }
