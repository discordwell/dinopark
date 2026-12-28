// Usage: node tools/look/day-unasked.ts OUT [--seed=9] [--seconds=14]
// R389, 332: the morning after a night in which he did something for an animal in every area he owns, on the built page: whoever knows him by its fence, the young one's bed and lamp in the hatchery's yard,
// the small ones about the oldest house. ISLES: the folder ways.ts keeps islands in (SEED-16.v8); one that is not there is played.
import { existsSync } from 'node:fs'
import { mkdir, readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { deserialize } from 'node:v8'
import type { Page } from 'playwright'
import type { EndingCard } from '../../src/contract/game.ts'
import type { Deed, Journey } from '../../src/contract/journey.ts'
import { morningAfterBig } from '../../src/core/areas/bigOne.ts'
import { playIsle } from '../../src/core/areas/play.ts'
import { startIsle } from '../../src/core/areas/run.ts'
import type { Isle } from '../../src/core/areas/state.ts'
import { landingZoo } from '../../src/core/areas/zoo.ts'
import { areaSpec, kindOf, type Kind } from '../../src/core/data/areas.ts'
import { FB_SPECIES } from '../../src/core/data/frontBack.ts'
import { CELL_WORLD_METRES as M } from '../../src/core/data/scale.ts'
import { buildingsOf, cellOf, doorOf, xOf, yOf } from '../../src/core/frontback/park.ts'
import { encodeIsle } from '../../src/core/keep/isleKeep.ts'
import { morningsOf } from '../../src/core/journey/morning.ts'
import type { AreasHooks } from '../../src/game/areas/areasGame.ts'
import { driveBuild, root } from '../drive.ts'

type Win = Window & { __areas?: AreasHooks }
const flags = new Map(process.argv.slice(2).filter((a) => a.startsWith('--')).map((a) => { const k = a.indexOf('='); return [a.slice(2, k), a.slice(k + 1)] as const }))
const out = process.argv.slice(2).find((a) => !a.startsWith('--')) ?? join(root, '.audit', 'day-unasked'), seed = Number(flags.get('seed') ?? 9), seconds = Number(flags.get('seconds') ?? 14)
const DID: Partial<Record<Kind, Deed>> = { landing: 'sling', hatchery: 'lamp', aviary: 'net', woods: 'hollow', townroad: 'coat' }

const file = `${process.env.ISLES ?? '.audit/isles'}/${seed}-16.v8`, isle = existsSync(file) ? deserialize(await readFile(file)) as Isle : playIsle(seed, landingZoo(seed), 'squares', 16, { desk: 'good' }).isle, r = startIsle(isle)
r.cut = true
const past = isle.areas.map((a) => ({ area: a.id, broken: [], dead: [], fallen: [], knows: a.site.pens.slice(0, 2).map((p) => p.id) }))
const did = isle.areas.flatMap((a) => { const what = DID[kindOf(a.id)]; return what === undefined ? [] : [{ area: a.id, what }] })
const [first, ...others] = morningsOf(isle, { past, did: [...did, { area: isle.areas[1]!.id, what: 'crate' }] } as unknown as Journey, { ending: 'escape', there: [], hits: [], reloads: 0, fates: [] } as unknown as EndingCard)
console.log('the morning:', morningAfterBig(r, first!.report, others), r.isle.areas.map((a) => `${a.id}: ${a.site.pens.filter((p) => p.knows).length} know him, small ${(a.small ?? []).join(' ') || 'none'}`).join('; '))
const shots = r.isle.areas.flatMap((a) => {
  const at = areaSpec(a.id), place = (c: number) => ({ x: at.x + (xOf(c) + 0.5) * M, z: at.z + (yOf(c) + 0.5) * M }), house = buildingsOf(a.site, 'control')[0] ?? a.site.buildings[0], knows = a.site.pens.find((p) => p.knows), lab = a.brood === undefined ? undefined : a.site.buildings.find((b) => b.kind === 'lab')
  return [
    ...(house === undefined || a.small === undefined ? [] : [{ name: `${a.id}-small`, ...place(doorOf(house)), half: 34 }]),
    ...(knows === undefined ? [] : [{ name: `${a.id}-knows`, ...place(cellOf(xOf(knows.corner) + (FB_SPECIES[knows.species].side >> 1), yOf(knows.corner) + (FB_SPECIES[knows.species].side >> 1))), half: 48 }]),
    ...(lab === undefined ? [] : [{ name: `${a.id}-yard`, ...place(doorOf(lab)), half: 34 }]),
  ]
})
await mkdir(out, { recursive: true })
const kept = encodeIsle({ run: r }, 0)
await driveBuild(1800, async (page: Page, url) => {
  await page.setViewportSize({ width: 1100, height: 700 })
  page.on('pageerror', (e) => console.log(`PAGE ERROR ${e.message}`))
  await page.addInitScript((text) => { try { window.localStorage.setItem('dinopark.areas', text) } catch { /* the picture says so */ } }, kept)
  await page.goto(url('index.html?areas=1'))
  await page.getByText('Continue', { exact: true }).first().click({ timeout: 60_000 })
  await page.waitForFunction(() => (window as Win).__areas !== undefined, undefined, { timeout: 120_000 })
  for (const [i, s] of shots.entries()) {
    await page.evaluate(({ v, secs }) => { const a = (window as Win).__areas!; a.look(v); for (let k = 0; k < secs * 10; k++) a.step(0.1); a.look(v); a.step(0) }, { v: { x: s.x, z: s.z, half: s.half }, secs: seconds })
    await page.waitForTimeout(700)
    await page.screenshot({ path: join(out, `7${String(i).padStart(2, '0')}-${s.name}.jpg`), type: 'jpeg', quality: 86, timeout: 300_000 })
  }
})
