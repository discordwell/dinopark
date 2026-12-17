// Usage: pnpm shots [asset ...]
// Four studio angles, every clip midpoint, the builder plan and the storm approach.
// Use --lineup for a common-scale profile of all seven species.
import { mkdir, rm, writeFile } from 'node:fs/promises'
import { join, relative } from 'node:path'
import { assets as grounds } from '../src/assets/grounds/index.ts'
import { driveBuild, isFlat, root } from './drive.ts'

const ANGLE_NAMES = ['front', 'side', 'back', 'eye', 'top', 'night']
await driveBuild(process.argv.length > 2 ? 180 : 900, async (page, url) => {
  const show = async (query: Record<string, string>) => {
    await page.goto(url(`viewer.html?${new URLSearchParams(query)}`))
    await page.waitForFunction(() => window.__viewerReady === true)
    const info = await page.evaluate(() => window.__viewer)
    if (!info) throw new Error('viewer did not report what it shows')
    return info
  }
  const shoot = async (file: string) => {
    const png = await page.screenshot()
    const shown = relative(root, file)
    if (await isFlat(page, png)) throw new Error(`${shown} is one flat colour`)
    await writeFile(file, png)
    console.log(shown)
  }

  if (process.argv[2] === '--lineup') {
    await page.goto(url('viewer.html?lineup=1&t=0'))
    await page.waitForFunction(() => window.__viewerReady)
    await mkdir(join(root, 'shots'), { recursive: true })
    await shoot(join(root, 'shots', 'lineup.png'))
    return
  }
  const { assets } = await show({ t: '0' })
  const names = process.argv.slice(2)
  const unknown = names.filter((name) => !assets.includes(name))
  if (unknown.length) throw new Error(`not registered: ${unknown.join(', ')}. Registered: ${assets.join(', ')}`)

  for (const asset of names.length ? names : assets) {
    const dir = join(root, 'shots', asset)
    await rm(dir, { recursive: true, force: true })
    await mkdir(dir, { recursive: true })
    // The grounds batch turns on the pen it was photographed on, every other batch in the studio.
    const bg = grounds.some((def) => def.name === asset) ? 'pen' : 'studio'
    const { clips, lengths, cost } = await show({ asset, bg, t: '0' })
    console.log(asset, cost)
    const studio = async (angle: number, clip?: string, t = 0) =>
      page.evaluate(([angle, name, seconds]) => window.__studioFrame!(angle, name, seconds), [angle, clip, t] as const)
    const inspectionTime = asset.startsWith('fx.') && clips[0] ? lengths[clips[0]]! / 2 : 0
    for (const [angle, name] of ANGLE_NAMES.slice(0, 4).entries()) {
      if (angle || inspectionTime) await studio(angle, undefined, inspectionTime)
      await shoot(join(dir, `${angle}-${name}.png`))
    }
    if (asset.startsWith('fp.')) await show({ asset, fp: '1', bg: 'studio', t: '0' })
    for (const clip of clips) {
      const rearWall = asset === 'building.bunker' && clip === 'breached'
      const side = asset.startsWith('animal.') || clip === 'walk' || clip === 'run' || clip === 'tackle'
      await studio(rearWall ? 2 : side ? 1 : 0, clip, lengths[clip]! / 2)
      await shoot(join(dir, `${clip}.png`))
    }
    for (const angle of [4, 5]) {
      await show({
        asset,
        angle: String(angle),
        t: String(inspectionTime),
        ...(angle === 5 && (asset === 'prop.lamp' || asset === 'marker.relay') ? { clip: 'on' } : {}),
        ...(angle === 5 && asset === 'prop.jeep' ? { clip: 'wreck' } : {}),
        ...(angle === 5 && clips.includes('breached') ? { clip: 'breached' } : {}),
      })
      await shoot(join(dir, `${angle}-${ANGLE_NAMES[angle]}.png`))
    }
    if (asset === 'prop.lamp' || asset === 'marker.relay') {
      // 5-night is the powered 20 m frame. Keep the lens and weather identical within each pair.
      await show({ asset, angle: '5', clip: 'dead', t: '0' })
      await shoot(join(dir, '5-night-dead.png'))
      for (const clip of ['dead', 'on']) {
        await show({ asset, angle: '5', range: '60', clip, t: '0' })
        await shoot(join(dir, `6-sixty-metres-${clip}.png`))
      }
    }
    const cell = grounds.find(def => def.name === asset && def.name.startsWith('ground.') && def.name !== 'ground.moat')
    if (cell) {
      for (const [angle, label] of [[4, '6-grid-top'], [5, '7-grid-night']] as const) {
        await show({ asset, angle: String(angle), grid: 'block', t: '0' })
        await shoot(join(dir, label + '.png'))
      }
      if (asset === 'ground.path') {
        await show({ asset, angle: '4', grid: 'walk', t: '0' })
        await shoot(join(dir, '8-walk-top.png'))
      }
    }
    if (asset === 'fence.electric') {
      for (const clip of clips) {
        await show({ asset, angle: '5', clip, t: '.5' })
        await shoot(join(dir, 'night-' + clip + '.png'))
      }
    }
    if (asset === 'platform.deck') {
      await show({ asset, angle: '4', inside: '1', t: '0' })
      await shoot(join(dir, '6-on-deck.png'))
    }
    if (asset === 'bunker.interior') {
      await show({ asset, angle: '5', inside: '1', clip: 'breached', t: '1' })
      await shoot(join(dir, '6-inside-breach.png'))
    }
    if (asset === 'tunnel.keeper' || asset === 'tunnel.glass') {
      await show({ asset, angle: '5', inside: '1', t: '1' })
      await shoot(join(dir, '6-inside-breach.png'))
    }
    if (asset === 'relay.box') {
      for (const clip of clips) {
        await show({ asset, angle: '5', range: '30', clip, t: '1' })
        await shoot(join(dir, `6-thirty-metres-${clip}.png`))
      }
    }
    if (asset === 'animal.gallimimus') {
      await page.goto(url('viewer.html?flock=1&t=0'))
      await page.waitForFunction(() => window.__viewerReady)
      await shoot(join(dir, 'flock.png'))
    }
  }
})
