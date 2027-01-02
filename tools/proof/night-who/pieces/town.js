// Fault 1, on the kept night `town-nobody` (STATE: as it was kept, or as the game opens it now): he walks down into the town, stands with them, and on to the card.
await e.open('seed=1&state=look-states/STATE.json')
await page.mouse.move(640, 360); await page.mouse.down(); await e.run(2); await page.mouse.up(); await e.run(3)
const at = () => page.evaluate(() => { const s = window.__dino.state().game; if (s.act !== 'breach') return { over: true }; const b = s.breach, t = s.level.road.town, l = b.leaving, p = b.player, w = t.way.at.map(([x, z]) => ({ x, z }))
  let best = 0, bd = 1e9; w.forEach((q, i) => { const d = Math.hypot(q.x - p.at.x, q.z - p.at.z); if (d < bd) { bd = d; best = i } })
  const ahead = w[Math.min(w.length - 1, best + 1)], lamp = t.lamp, aim = Math.hypot(lamp.x - p.at.x, lamp.z - p.at.z) < 14 || l?.calls === undefined && best < w.length - 2 ? (Math.hypot(ahead.x - p.at.x, ahead.z - p.at.z) < 2 ? lamp : ahead) : lamp
  const turn = (q) => { const to = Math.atan2(-(q.x - p.at.x), -(q.z - p.at.z)), d = Math.atan2(Math.sin(to - p.yaw), Math.cos(to - p.yaw)); return -d * 180 / Math.PI }
  return { tick: b.tick, t: l && (b.tick - l.since) / 30, wakes: l?.wakes !== undefined, calls: l?.calls !== undefined ? (b.tick - l.calls) / 30 : -1, among: l?.among !== undefined, goes: l?.goes !== undefined, off: Math.hypot(lamp.x - p.at.x, lamp.z - p.at.z), turn: turn(aim), lamp: turn(lamp), men: b.withYou.length } })
const out = []; let shots = 0
await e.keys('w')
for (let i = 0; i < 90; i++) {
  const s = await at(); if (s.over) break
  out.push([s.t?.toFixed(1), s.off.toFixed(0), s.men, s.calls.toFixed(1), s.among ? 'among' : '', s.goes ? 'dark' : ''].join(' '))
  await e.look(s.calls >= 0 ? s.lamp : s.turn, 0, 3)
  if (s.off < 7 && s.calls >= 0 && s.calls < 7) await e.keys(); else await e.keys('w')
  if (s.calls >= 1.5 && shots === 0) { shots = 1; await e.shot('1') }
  if (s.calls >= 5 && shots === 1) { shots = 2; await e.shot('1-5s') }
  await e.run(12)
}
await e.keys(); await e.run(150); await e.shot('1-card')
return JSON.stringify([out, (await e.text()).slice(0, 400)])
