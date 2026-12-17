// Usage: pnpm play:headless [seed] [--player proof|thrillSeeker|careful|twistAware] [--input [--state <file>]]
// Builds the game, boots it with ?headless=1 and plays a whole run through window.__dino with the
// proof's player (tools/proof/player.ts) or the scripted player of a persona: builder commands
// through act, pen walks, the console days and the breach as held input and step. With --input the
// run is played by mouse and keyboard events instead (tools/proof/byHand.ts), as a person would;
// it saves the GameState at each act it reaches (shots/hand/<act>.json), and `--state` starts it there.
// Saves shots/play/NN-<what>.png (shots/hand/ with --input) at each act change, at the regulation
// overlay, the roll call, the breach's first strike and the ending card. Fails on a page
// or console error, a refused input, or no ending within the budget. Then replays the transcript
// in Node through the shell's session and requires the same final GameState.
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import type { Page } from 'playwright'
import type { Advance, GameState } from '../src/contract/game.ts'
import type { DinoAct } from '../src/contract/hooks.ts'
import { seedOf } from '../src/core/ids.ts'
import { driveBuild, isFlat, root } from './drive.ts'
import type { Persona } from '../src/core/scripted/personas.ts'
import { playByHand } from './proof/byHand.ts'
import { proofPlayer, scriptedPlayer, type Player } from './proof/player.ts'
import { jsonDiff, playRun, replayTranscript, type Engine } from './proof/run.ts'

const args = process.argv.slice(2)
const flag = (name: string): string | null => {
  const i = args.indexOf(name)
  return i < 0 ? null : (args[i + 1] ?? null)
}
const seed = seedOf(Number(args.find((a) => /^\d+$/.test(a)) ?? 1))
const who = flag('--player') ?? 'proof'
const byHand = args.includes('--input')
const from = flag('--state')
// Read before the run clears shots/hand, where saved states live.
const fromJson = from !== null ? await readFile(from) : null
const PERSONAS: readonly Persona[] = ['careful', 'thrillSeeker', 'twistAware']
if (who !== 'proof' && !PERSONAS.includes(who as Persona)) throw new Error(`--player takes proof or one of ${PERSONAS.join(', ')}`)
const player = (): Player => (who === 'proof' ? proofPlayer() : scriptedPlayer(who as Persona))
const BUDGET = { moves: 20_000, clockSeconds: 2 * 3600 }
const dir = join(root, 'shots', byHand ? 'hand' : 'play')

function pageEngine(page: Page): Engine {
  return {
    state: () => page.evaluate(() => window.__dino!.state().game),
    act: (input: DinoAct) => page.evaluate((i) => window.__dino!.act(i) as Advance | null, input),
    step: (seconds: number) => page.evaluate((s) => window.__dino!.step(s), seconds),
  }
}

await driveBuild(byHand ? 3600 : 2700, async (page, url) => {
  await rm(dir, { recursive: true, force: true })
  await mkdir(dir, { recursive: true })
  let shot = 0
  const snap = async (what: string): Promise<void> => {
    const name = `${String(shot++).padStart(2, '0')}-${what}.png`
    const png = await page.screenshot({ path: join(dir, name), timeout: 300_000 })
    if (await isFlat(page, png)) throw new Error(`${name} is one flat colour`)
    console.log(`shots/${byHand ? "hand" : "play"}/${name}`)
  }

  // A saved state is served beside the page, which opens it with ?state= (src/game/main.ts).
  if (fromJson !== null) await writeFile(join(root, 'dist', 'start.json'), fromJson)
  await page.goto(url(`index.html?headless=1&seed=${seed}${from !== null ? '&state=start.json' : ''}`))
  await page.waitForFunction(() => window.__dino?.ready === true, undefined, { timeout: 0 })
  await snap(from !== null ? 'start' : 'seed')

  if (byHand) {
    const started = performance.now()
    const save = (what: string, game: GameState) => writeFile(join(dir, `${what}.json`), JSON.stringify(game))
    const final = await playByHand(page, (line) => console.log(line), snap, save)
    await page.evaluate(() => window.__dino!.step(0))
    await snap(final.act)
    console.log(`seed ${seed} by hand: reached ${final.act} in ${Math.round((performance.now() - started) / 1000)} s of wall clock`)
    if (final.act !== 'ending') throw new Error(`the hand-played run stopped in ${final.act}`)
    return
  }

  let struck = false
  let rollCall = false
  let regulation = false
  const started = performance.now()
  const outcome = await playRun(seed, pageEngine(page), player(), BUDGET, {
    async afterMove(before: GameState, after: GameState, move: number) {
      if (move % 200 === 0) console.log(`  move ${move}: ${after.act} at ${Math.round((performance.now() - started) / 1000)} s`)
      if (after.act !== before.act) {
        await page.evaluate(() => window.__dino!.step(0))
        await snap(after.act)
        console.log(`  ${before.act} -> ${after.act} at ${Math.round((performance.now() - started) / 1000)} s`)
      }
      // r36, R10: the regulation overlay, once the walk and both stations stand (the R key).
      if (!regulation && after.act === 'build' && after.park.stations.length === 2 && after.park.bunker !== null && !after.walk) {
        regulation = true
        await page.keyboard.press('r')
        await page.evaluate(() => window.__dino!.step(0))
        await snap('regulation')
        await page.keyboard.press('r')
      }
      if (after.act === 'operations' && before.act === 'operations' && after.walk && !before.walk) {
        await snap('test-ride')
      }
      if (after.act !== 'breach') return
      // r66, R5: the roll call at the bunker door.
      if (!rollCall && before.act === 'breach' && before.breach.phase === 'bunker' && after.breach.phase !== 'bunker') {
        rollCall = true
        await snap('roll-call')
      }
      // r89 to r91: the headline's first strike.
      if (!struck && after.breach.headline.phase === 'striking') {
        struck = true
        await snap('first-strike')
      }
    },
  })
  const final = outcome.final
  console.log(
    `seed ${seed}: ${outcome.ended ? 'ended' : `stopped in ${final.act}`} after ${outcome.moves} moves, ` +
      `${Math.round(outcome.clockSeconds)} s of game clock, ${Math.round((performance.now() - started) / 1000)} s of wall clock`,
  )
  console.log(`  acts: ${outcome.acts.map((a) => `${a.act}@${Math.round(a.clockSeconds)}s`).join(' ')}`)
  if (!outcome.ended) throw new Error(`no ending within ${BUDGET.moves} moves or ${BUDGET.clockSeconds} s of game clock`)
  if (!rollCall) throw new Error('the breach never left the bunker, so no roll call was shown')

  await writeFile(join(dir, 'transcript.json'), JSON.stringify(outcome.transcript))
  const node = JSON.parse(JSON.stringify(await replayTranscript(outcome.transcript, seed))) as unknown
  const diff = jsonDiff(final, node)
  if (diff) throw new Error(`the Node replay of the browser's transcript differs: ${diff}`)
  console.log(`  determinism: the Node replay of ${outcome.transcript.entries.length} calls ends in the same GameState`)
})
