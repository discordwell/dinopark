import { mkdir, writeFile, readFile } from 'node:fs/promises'
const V = JSON.parse(process.argv[2]!)
for (const [park, name, base, across, out, yawOff, pitch] of V) {
  const s = JSON.parse(await readFile(`dist/look-states/${base}.json`, 'utf8'))
  const g = s.level.way.town.gate
  const c = Math.cos(g.yaw), n = Math.sin(g.yaw)
  s.breach.player.at = { x: g.at.x + across * c - out * n, z: g.at.z - across * n - out * c }
  s.breach.player.yaw = g.yaw + yawOff
  s.breach.player.pitch = pitch
  await writeFile(`dist/look-states/${name}.json`, JSON.stringify(s))
  console.log(name, s.breach.player.at, s.breach.player.yaw, s.breach.headline)
}
