// Usage: node tools/look/walk.ts <state> "<moves>" [--out dir] [--every s]
// Plays the breach by eye with real keys and the mouse: opens the built game at a saved state
// (a file under .audit/look-states, as tools/look/frames.ts keeps them) and plays the moves in order,
// photographing the 960x540 page after each one into .audit/walk (or --out), so a person can judge
// from the frames alone where to go next. Moves, separated by spaces:
//   w2.5  hold W for 2.5 s of game clock (also a, s, d; W+shift as W2.5 sprints)
//   l30   turn left 30 degrees with a mouse drag (r30 right, u10 up, n10 down)
//   e5    hold E for 5 s
//   look  just photograph
//   kDigit2  press a key once (by KeyboardEvent.code); t5  let 5 s of game clock pass
//   C+ ... C-  hold a key (C, crouch) down across the moves between
//   c640,400  click the mouse at that point of the 960x540 page (the IPO card's button, say)
// With --every s, a frame is also saved every s seconds of a held key. The game clock moves only
// through window.__dino.step (?headless=1); input goes in as browser keyboard and mouse events.
// --blind prints only what a person has: the frame's name, the clock and the sounds heard (no
// position, no attention, no rules), and at the end the number of deaths. --save name writes the
// state at the end to .audit/look-states/name, so the next stretch goes on from it.
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { driveBuild, root } from '../drive.ts'

const args = process.argv.slice(2)
const flag = (name: string): string | null => {
  const i = args.indexOf(name)
  return i >= 0 ? (args[i + 1] ?? null) : null
}
const [stateFile, script = 'look'] = args.filter((a, i) => !a.startsWith('--') && !args[i - 1]?.startsWith('--'))
if (!stateFile) throw new Error('usage: node tools/look/walk.ts <state file> "<moves>"')
const out = join(root, flag('--out') ?? join('.audit', 'walk'))
const every = Number(flag('--every') ?? 0)
const blind = args.includes('--blind')
const save = flag('--save')
const RADIANS_PER_PIXEL = 0.0025
const TICK = 0.2

await mkdir(out, { recursive: true })
await driveBuild(3600, async (page, url) => {
  const served = join(root, 'dist', 'look-states')
  await mkdir(served, { recursive: true })
  await writeFile(join(served, 'walk.json'), await readFile(join(root, '.audit', 'look-states', stateFile), 'utf8'))
  page.on('pageerror', (e) => console.log(`page error: ${e.message}`))
  page.on('console', (m) => { if (m.type() === 'error') console.log(`console error: ${m.text()}`) })
  await page.goto(url('index.html?headless=1&seed=1&state=look-states/walk.json'))
  await page.waitForFunction(() => window.__dino?.ready === true, undefined, { timeout: 0 })
  await page.evaluate(() => window.__dino!.step(0))
  let n = 0
  let clock = 0
  const shot = async (label: string) => {
    const where = await page.evaluate(() => {
      const g = window.__dino!.state().game
      if (g.act !== 'breach') return null
      // The attention of every actor not ignoring you, so a frame can be read against the rules.
      const noticed = Object.entries(g.breach.attention).filter(([, a]) => a.state !== 'ignoring' || a.noticed > 0).map(([id, a]) => `${id}:${a.state}${a.by ? `/${a.by}` : ''}@${a.noticed.toFixed(1)}`)
      const c = g.breach.companion
      const p = g.breach.player.at
      // The companion clock and how far each member with you stands, for R55's scene.
      const close = g.breach.party.map((m) => Math.hypot(m.at.x - p.x, m.at.z - p.z).toFixed(1)).join('/')
      const clock = c.seconds > 0 || c.breaks > 0 ? `  clock ${c.seconds.toFixed(1)} ${c.stage} breaks ${c.breaks}` : ''
      return { x: p.x, z: p.z, yaw: g.breach.player.yaw, noticed: noticed.join(' ') + clock + (close ? `  party ${close} m` : '') }
    })
    // What the view asked to be heard since the last frame, footsteps aside.
    const heard = await page.evaluate(() => ((window as unknown as { __fpHeard?: () => { sound: string; volume: number }[] }).__fpHeard?.() ?? []).filter((s) => !s.sound.startsWith('step.')).map((s) => `${s.sound}@${s.volume.toFixed(2)}`))
    // The words on screen: a prompt a person reads (round twelve: does Hold E show where they stand).
    const said = await page.evaluate(() => document.querySelector('.help')?.textContent ?? '')
    const name = `${String(n++).padStart(3, '0')}-${label}.png`
    await page.screenshot({ path: join(out, name) })
    const cost = await page.evaluate(() => (window as unknown as { __fpCost?: () => { calls: number; meshes: Record<string, number> } }).__fpCost?.() ?? null)
    const compys = cost?.meshes['animal.compy'] ?? 0
    if (blind) {
      console.log(`${name}  t ${clock.toFixed(1)} s${said ? `  says "${said}"` : ''}${heard.length ? `\n    heard ${heard.join(' ')}` : ''}`)
      return
    }
    console.log(`${name}  t ${clock.toFixed(1)} s${said ? `  says "${said}"` : ''}${where ? `  at ${where.x.toFixed(1)}, ${where.z.toFixed(1)}  yaw ${((where.yaw * 180) / Math.PI).toFixed(0)}${where.noticed ? `  ${where.noticed}` : ''}` : ''}${cost ? `  calls ${cost.calls}  compy meshes ${compys}` : ''}${heard.length ? `\n    heard ${heard.join(' ')}` : ''}`)
  }
  const box = await page.locator('body > canvas').boundingBox()
  const cx = (box?.x ?? 0) + (box?.width ?? 960) / 2
  const cy = (box?.y ?? 0) + (box?.height ?? 540) / 2
  await shot('start')
  for (const move of script.split(/\s+/).filter(Boolean)) {
    // kDigit2 presses a key once, t5 lets 5 s of game clock pass.
    const press = /^k(\w+)$/.exec(move)
    if (press) {
      await page.keyboard.press(press[1]!)
      await page.evaluate(() => window.__dino!.step(0.2))
      clock += 0.2
      await shot(move)
      continue
    }
    // C+ holds a key down (C crouches) until C- lets it go, across the moves between.
    const toggle = /^([A-Z])([+-])$/.exec(move)
    if (toggle) {
      if (toggle[2] === '+') await page.keyboard.down(`Key${toggle[1]}`)
      else await page.keyboard.up(`Key${toggle[1]}`)
      continue
    }
    const click = /^c(\d+),(\d+)$/.exec(move)
    if (click) {
      await page.mouse.click(Number(click[1]), Number(click[2]))
      await page.evaluate(() => window.__dino!.step(0.2))
      clock += 0.2
      await shot('click')
      continue
    }
    // fire shoots once and photographs the shot as it plays: a tick, then 0.1 s and 0.3 s on.
    if (move === 'fire') {
      await page.evaluate(() => window.__dino!.act({ hold: { fire: true } }))
      for (const [s, label] of [[1 / 30, 'fire'], [0.1, 'fire+0.1'], [0.2, 'fire+0.3']] as const) {
        await page.evaluate((x) => window.__dino!.step(x), s)
        clock += s
        await shot(label)
      }
      continue
    }
    const wait = /^t([\d.]+)$/.exec(move)
    if (wait) {
      for (let left = Number(wait[1]); left > 1e-6; left -= TICK) await page.evaluate((s) => window.__dino!.step(s), Math.min(TICK, left))
      clock += Number(wait[1])
      await shot(move)
      continue
    }
    const m = /^([wasdWASDlrunelm]|look)([\d.]*)$/.exec(move)
    if (!m) throw new Error(`unknown move ${move}`)
    const [, what, amount = ''] = m
    const value = Number(amount || 0)
    if (what === 'look') {
      await shot('look')
      continue
    }
    if ('lrun'.includes(what!)) {
      const px = ((value * Math.PI) / 180) / RADIANS_PER_PIXEL
      const [dx, dy] = what === 'l' ? [-px, 0] : what === 'r' ? [px, 0] : what === 'u' ? [0, -px] : [0, px]
      // A drag looks only while the pointer is free; once locked, a press would fire instead.
      await page.evaluate(() => document.exitPointerLock())
      // A drag that leaves the page is lost past its edge (l150 from the centre turned about 110
      // degrees), so a long turn goes as several drags that each stay on the page.
      const drags = Math.max(1, Math.ceil(Math.max(Math.abs(dx), Math.abs(dy)) / (cy * 0.8)))
      for (let i = 0; i < drags; i++) {
        if (i > 0) await page.evaluate(() => document.exitPointerLock())
        await page.mouse.move(cx, cy)
        await page.mouse.down()
        await page.mouse.move(cx + dx / drags, cy + dy / drags, { steps: 8 })
        await page.mouse.up()
        // Each drag is taken by the tick after it.
        if (i < drags - 1) await page.evaluate(() => window.__dino!.step(1 / 30))
      }
      // The look is taken by the next tick.
      await page.evaluate(() => window.__dino!.step(1 / 30))
      await shot(move)
      continue
    }
    const code = `Key${what!.toUpperCase()}`
    const sprint = what !== what!.toLowerCase()
    if (sprint) await page.keyboard.down('ShiftLeft')
    await page.keyboard.down(code)
    let held = 0
    let since = 0
    while (held < value - 1e-6) {
      const dt = Math.min(TICK, value - held)
      await page.evaluate((s) => window.__dino!.step(s), dt)
      held += dt
      since += dt
      clock += dt
      if (every > 0 && since >= every - 1e-6 && held < value - 1e-6) {
        since = 0
        await shot(`${move}@${held.toFixed(1)}`)
      }
    }
    await page.keyboard.up(code)
    if (sprint) await page.keyboard.up('ShiftLeft')
    await shot(move)
  }
  // What happened to the player on the way: reloads and the hits that landed, for the log.
  const told = await page.evaluate(() => {
    const g = window.__dino!.state().game
    return g.act === 'breach' ? { reloads: g.breach.reloads, hits: g.breach.hits.map((h) => ({ tick: h.tick, cause: h.cause, takenBy: h.takenBy, died: h.died })) } : { act: g.act }
  })
  console.log(blind ? JSON.stringify({ deaths: 'reloads' in told ? told.reloads : null, act: 'act' in told ? told.act : 'breach' }) : JSON.stringify(told))
  if (save) await writeFile(join(root, '.audit', 'look-states', save), JSON.stringify(await page.evaluate(() => window.__dino!.state().game)))
})
