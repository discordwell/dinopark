// Night views whose scenery includes the former pen, service or entrance
// tiles. Run this same file in each tree. Compare only the night half of pairs.
import { mkdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { driveBuild, root } from '../../../tools/drive.ts'
import { playShape } from '../../../tools/shapes/play.ts'
import { LINEAR_SHAPE } from '../../../tools/shapes/plans.ts'
import { seedOf } from '../../core/ids.ts'
import { nightViews } from '../arrival/views.ts'
import { views as doors } from '../doors/views.ts'
import { views as world } from '../world/views.ts'
import { views as fx } from '../fx/views.ts'
import { views as buildings } from '../buildings/views.ts'

const breach = (list: string[]) => list.filter((v) => v.endsWith('breach') || v.endsWith('pair'))
const groups: Record<string, string[]> = {
  brochure: ['breach-gate', 'breach-center', 'breach-center&rows=270', 'breach-path', 'pair'],
  pens: [
    ...[
      'fence.wire',
      'fence.heavy',
      'ground.moat',
      'fence.broken',
      'fence.light',
      'tunnel.glass',
      'tunnel.keeper.hatch',
      'relay.box',
      'prop.sign.exhibit',
      'prop.sign.regulation',
    ].map((v) => v + '-breach'),
    'set-pair',
    'relay.box-20m',
  ],
  buildings: breach(buildings),
  world: breach(world),
  fx: [...breach(fx), 'fx-night'],
  pack: [
    'animal.velociraptor-breach',
    'animal.dilophosaurus-breach',
    'animal.compy-breach',
    'person.detail-breach',
    'person.keeper-breach',
    'detail-six',
    'pack-truce',
    'set-pair',
  ],
  herd: [
    'animal.gallimimus-breach',
    'animal.stegosaurus-breach',
    'animal.diplodocus-breach',
    'animal.triceratops-breach',
    'set-pair',
    'triceratops-charge',
  ],
  crowd: ['night', 'late', 'stand-night', 'table-night'],
  arrival: [...nightViews],
}
const out = join(root, 'shots/exhibit-negatives')
await mkdir(out, { recursive: true })
await driveBuild(1200, async (page, url) => {
  async function go(name: string) {
    await page.goto(url('look-' + name))
    await page.waitForFunction(() => window.__viewerReady)
  }
  if (process.argv.includes('--gallery')) {
    await go('exhibits.html')
    await page.keyboard.press('b')
    await page.keyboard.press('ArrowLeft')
    await page.waitForFunction(
      () => location.search === '?view=night-command' && document.querySelector('input')?.value === '100',
    )
    await page.keyboard.press('ArrowRight')
    await page.waitForFunction(() => location.search === '?view=middle')
    await page.evaluate(async () => {
      const select = document.querySelector('select')!
      for (let i = 0; i < select.length; i++) {
        select.selectedIndex = i
        select.dispatchEvent(new Event('change'))
        for (const img of document.images) {
          await img.decode()
          if (img.naturalWidth !== 1440 || img.naturalHeight !== 900) throw Error(img.alt)
        }
      }
    })
    console.log('Gallery controls and pairs checked')
  }
  const save = (name: string, data: string) =>
    writeFile(join(out, name + '.png'), Buffer.from(data.split(',')[1]!, 'base64'))
  const requested = process.argv.slice(2).filter((a) => !a.startsWith('--'))
  const wanted = (group: string) => !requested.length || requested.includes(group)
  if (wanted('doors')) {
    await go('doors.html')
    for (const [i, v] of doors.entries())
      if (v.group === 'gate') await save('doors-' + v.name, await page.evaluate((i) => window.doorShot(i), i))
  }
  if (wanted('night')) {
    await go('night.html')
    for (const d of [120, 40, 10]) {
      const v = 'visitor-' + d
      await save('night-' + v, await page.evaluate((v) => window.nightShot(v), v))
    }
  }
  for (const [group, views] of Object.entries(groups)) {
    if (!wanted(group)) continue
    if (group === 'arrival') {
      const s = playShape(LINEAR_SHAPE, seedOf(1))
      await page.addInitScript((data) => Object.assign(window, { arrivalPark: data }), {
        built: s.built,
        door: s.beats.door,
      })
    }
    await page.setViewportSize(group === 'crowd' ? { width: 1440, height: 900 } : { width: 960, height: 540 })
    for (const view of views) {
      await go(
        group +
          '.html?view=' +
          view +
          (['brochure', 'pens', 'buildings', 'world'].includes(group) ? '&t=1.14' : ''),
      )
      const clip = view.endsWith('pair')
        ? { x: 480, y: 0, width: 480, height: 540 }
        : view === 'detail-six'
          ? { x: 0, y: 270, width: 960, height: 270 }
          : undefined
      await page.screenshot({ path: join(out, group + '-' + view + '.png'), clip })
    }
    console.log(group, views.length)
  }
})
