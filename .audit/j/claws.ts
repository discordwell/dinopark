// Where each claw mark hangs: on a wall, or over an opening. node .audit/j/claws.ts
import { PLANS } from '../../src/core/data/houses/plans.ts'
import { builtColliders } from '../../src/level/built.ts'
import { signedDistance } from '../../src/core/geom/shapes.ts'
for (const [name, plan] of Object.entries(PLANS)) {
  const solid = builtColliders([{ key: 'h', plan: name, at: { x: 0, z: 0 }, turn: 0 } as never])
  for (const p of plan.parts) if (p.k === 'dress' && p.what === 'claws') {
    const turn = p.turn, base = p.base ?? 0, across = { x: Math.cos(turn), z: -Math.sin(turn) }, out = { x: Math.sin(turn), z: Math.cos(turn) }
    const bad: string[] = []
    for (const [dx, dy] of [[0, 0], [0.7, -0.3]] as const) for (let k = 0; k < 3; k++) for (const [ex, ey] of [[0, 0.88], [0.15, 0.3]] as const) {
      const x = dx + (k - 1) * 0.12 + ex, y = base + dy + ey
      const near = [0.1, 0.25, 0.4].some((d) => { const q = { x: p.at.x + across.x * x - out.x * d, z: p.at.z + across.z * x - out.z * d }; return solid.some((c) => (c.band === undefined || (c.band.from <= y && c.band.to >= y)) && signedDistance(c.shape, q).distance <= 0) })
      if (!near) bad.push(`${x.toFixed(1)},${y.toFixed(1)}`)
    }
    console.log(name, p.at.x, p.at.z, 'base', base, bad.length === 0 ? 'on a wall' : `OFF at ${bad.length} of 12: ${bad.slice(0, 4).join(' ')}`)
  }
}
