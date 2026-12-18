// Usage: node tools/core-names.ts [seed]
// 05 step 4's proof on the built page: a pen renamed by day carries its name into the hand-over and
// back into the morning's park. The page (index.html?seed=N, the builder on the new core) places the
// advisor's first pen and renames it through window.__fb; the park the page holds is then read back
// and cut here by the core (`cutOf`, the band's job names, `morningAfter`).
import { cutOf } from '../src/core/frontback/cut.ts'
import { bandOf, siteOf } from '../src/core/frontback/band.ts'
import { morningAfter } from '../src/core/frontback/morning.ts'
import type { FbPark } from '../src/core/frontback/park.ts'
import { advice } from '../src/core/frontback/players.ts'
import { driveBuild } from './drive.ts'

const SEED = Number(process.argv[2] ?? 1)
const NAME = 'Clever'

/** The page's park, its typed arrays as plain arrays across the page's boundary, made a park again. */
const parkFrom = (raw: Record<string, unknown>): FbPark => ({
  ...(raw as unknown as FbPark),
  kind: Uint8Array.from(raw.kind as number[]),
  owner: Int16Array.from(raw.owner as number[]),
  pathParent: Int16Array.from(raw.pathParent as number[]),
  laneParent: Int16Array.from(raw.laneParent as number[]),
})
const readPark = async (page: import('playwright').Page): Promise<FbPark> =>
  parkFrom(await page.evaluate(() => {
    const p = window.__fb!.park()
    return { ...p, kind: [...p.kind], owner: [...p.owner], pathParent: [...p.pathParent], laneParent: [...p.laneParent] } as unknown as Record<string, unknown>
  }))

await driveBuild(600, async (page, url) => {
  await page.goto(url(`index.html?seed=${SEED}`))
  await page.waitForFunction(() => window.__fb !== undefined)
  // The founders' letter put away, the build is open.
  for (let i = 0; i < 3 && (await page.evaluate(() => window.__fb!.phase())) !== 'build'; i++) await page.evaluate(() => window.__fb!.read())
  const before = await readPark(page)
  const click = advice(before).click
  if (!click || click.type !== 'pen') throw new Error(`the advisor's first click is not a pen: ${JSON.stringify(click)}`)
  if (!(await page.evaluate((a) => window.__fb!.act(a as never), click))) throw new Error('the page refused the advisor\'s pen')
  const placed = await readPark(page)
  const pen = placed.pens.at(-1)!
  const was = pen.name
  if (!(await page.evaluate(({ id, name }) => window.__fb!.act({ type: 'rename', id, name }), { id: pen.id, name: NAME }))) throw new Error('the page refused the rename')
  const renamed = await readPark(page)
  const cut = cutOf(renamed)
  const cutPen = cut.pens.find((p) => p.id === pen.id)!
  const jobs = bandOf(siteOf(cut), SEED).jobs.filter((j) => j.pen === pen.id).map((j) => j.name)
  // The morning reads the park the cut came on; the page's park is given the cut's mark to stand in for it.
  const morning = morningAfter({ ...renamed, attack: { by: 'part', round: renamed.round, day: renamed.day, parts: 0, wait: 0, security: [], pens: renamed.pens.length, ending: null } }, { ending: 'escape', broken: [pen.id], fallen: [] })
  const after = cutOf(morning).pens.find((p) => p.id === pen.id)!
  console.log(`seed ${SEED}: the page placed ${pen.species} pen ${pen.id} named "${was}"; renamed on the page to "${NAME}"`)
  console.log(`  the page's park: "${renamed.pens.find((p) => p.id === pen.id)!.name}", named ${renamed.pens.find((p) => p.id === pen.id)!.named === true}`)
  console.log(`  cutOf: "${cutPen.name}", named ${cutPen.named}; the band's jobs at it: ${jobs.length ? jobs.join(', ') : 'none (no job at this pen on this park)'}`)
  console.log(`  the morning's park, cut again: "${after.name}", named ${after.named}, broken ${after.broken}`)
  if (cutPen.name !== NAME || !cutPen.named || after.name !== NAME || !after.named) throw new Error('the name did not carry')
  console.log('carried')
})
