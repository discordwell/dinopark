// Fault 19, on the kept night `crossing-comes-back`: he drives on, and every second where the one that has crossed is, metres off the road's middle and from him.
await e.open('seed=1&state=look-states/crossing-comes-back.json')
await page.mouse.move(640, 360); await page.mouse.down(); await e.run(2); await page.mouse.up(); await e.run(3)
const is = () => page.evaluate(() => { const g = window.__dino.state().game, b = g.breach, n = b.jeeps?.[0], line = g.level.road.lines[n?.road?.arm ?? 0], a = b.actors.filter((x) => x.pack === null && x.mode !== 'dead').map((x) => { let d = 1e9; for (let i = 1; i < line.length; i++) { const p = line[i - 1], q = line[i], ux = q.x - p.x, uz = q.z - p.z, t = Math.max(0, Math.min(1, ((x.at.x - p.x) * ux + (x.at.z - p.z) * uz) / (ux * ux + uz * uz || 1))); d = Math.min(d, Math.hypot(x.at.x - p.x - ux * t, x.at.z - p.z - uz * t)) } return [x.kind, x.mode, 'off the road ' + d.toFixed(1), 'from him ' + Math.hypot(x.at.x - b.player.at.x, x.at.z - b.player.at.z).toFixed(0)] }); return { tick: b.tick, met: n?.met?.gone, before: n?.before !== undefined, pace: n?.road?.pace, jeep: b.player.jeep !== undefined, a } })
const out = [await is()]
await e.keys('w')
for (let s = 1; s <= 14; s++) { await e.run(30); out.push(await is()); if (s === 6) await e.shot('19') }
return JSON.stringify(out)
