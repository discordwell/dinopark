// Fault 23, on the kept night `runs-through-fence`: he goes up to the gallimimus in its corner.
await e.open('seed=1&state=look-states/runs-through-fence.json')
await page.mouse.move(640, 360); await page.mouse.down(); await e.run(2); await page.mouse.up(); await e.run(3)
const turn = () => page.evaluate(() => { const b = window.__dino.state().game.breach, a = b.actors[0], p = b.player, to = Math.atan2(-(a.at.x - p.at.x), -(a.at.z - p.at.z)), d = Math.atan2(Math.sin(to - p.yaw), Math.cos(to - p.yaw)); return { deg: -d * 180 / Math.PI, m: Math.hypot(a.at.x - p.at.x, a.at.z - p.at.z), mode: a.mode, at: a.at, pitch: p.pitch } })
let t = await turn(); await e.look(t.deg, 0, 10); await e.keys('w')
for (let i = 0; i < 12 && (t = await turn()).m > 3.4; i++) { await e.look(t.deg, 0, 2); await e.run(6) }
await e.keys(); await e.run(4); t = await turn(); await e.look(t.deg, 0, 4); await e.run(6); await e.shot('23')
return JSON.stringify([await turn()])
