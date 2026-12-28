// Many short walks in a visit by night, by the rules alone, all over an area: SAVE=d7 AREAS=landing,hatchery KIND=calm WALKS=40 SECS=30 node .audit/run.mjs .audit/night-roam.ts
// Says how often he came down into somebody's pen, was held where he stood whichever way he turned, was hurt, met a hunter, or the rules refused.
import { advanceGame } from '../src/core/game.ts'
import { IDLE_INPUT } from '../src/contract/breach.ts'
import { layVisit, visitFrom } from '../src/core/visit/lay.ts'
import { groundAt } from '../src/core/ground/world.ts'
import { signedDistance } from '../src/core/geom/shapes.ts'
import { isleOf } from './isles.ts'

const { isle } = isleOf((process.env.SAVE ?? 'd7') as never).run, kind = (process.env.KIND ?? 'calm') as 'calm', areas = (process.env.AREAS ?? isle.areas.map((a: any) => a.id).join('|')).split('|')
const walks = Number(process.env.WALKS ?? 40), secs = Number(process.env.SECS ?? 30)
let seed = 7
const rnd = (): number => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648 }
for (const area of areas) {
  const t0 = performance.now()
  let night: any
  try { night = layVisit(isle as never, area as never, kind) } catch (e) { console.log(area, 'NOT LAID', (e as Error).message); continue }
  const laid = (performance.now() - t0) / 1000, level = night.level, m = level.cellWorldMetres, W = Math.round(720 / m)
  const pens = new Set<number>(level.animals.flatMap((a: any) => [...a.cells])), kinds = new Map<string, number>()
  for (const a of night.breach.actors) kinds.set(`${a.kind}:${a.mode}${a.penned ? `:${a.penned}` : ''}`, (kinds.get(`${a.kind}:${a.mode}${a.penned ? `:${a.penned}` : ''}`) ?? 0) + 1)
  console.log(`\n${area}: laid in ${laid.toFixed(1)} s; actors ${[...kinds].map(([k, n]) => `${k} x${n}`).join(', ') || 'none'}; packs ${level.packs.map((p: any) => `${p.species}x${p.count}`).join(' ')}; big ${level.bigOne ? 'yes' : 'no'}`)
  let ticks = 0, inPens = 0, stuck = 0, hurt = 0, dead = 0, refused = 0, metres = 0, moved = 0, spent = 0
  const said: string[] = []
  for (let w = 0; w < walks; w++) {
    // Somewhere that is in nobody's pen.
    let x = 0, z = 0
    do { x = 30 + rnd() * 660; z = 30 + rnd() * 420 } while (pens.has(Math.floor(z / m) * W + Math.floor(x / m)))
    let g: any = visitFrom(night, { x, z, yaw: rnd() * 6.28 }), low = false, was = g.breach.player.at, checked = 0
    if (Math.hypot(was.x - x, was.z - z) > 0.01) moved++
    for (let i = 0; i < secs * 30; i++) {
      const turn = i % 45 === 44 ? (rnd() - 0.5) * 2.6 : 0
      const t = performance.now(), o = advanceGame(g, { act: 'breach', input: { ...IDLE_INPUT, moveZ: 1, sprint: w % 3 === 0, yawDelta: turn, use: i % 60 < 2 } } as never)
      spent += performance.now() - t
      if (!o.ok) { refused++; if (said.length < 12) said.push(`refused ${JSON.stringify((o as any).refusal)}`); break }
      g = o.state; ticks++
      if (g.act !== 'breach') { said.push(`the night ended as ${g.act}`); break }
      const p = g.breach.player, c = Math.floor(p.at.z / m) * W + Math.floor(p.at.x / m)
      if ((o as any).events.some((e: any) => e.kind === 'reloaded')) { dead++; break }
      if (g.breach.hurt) { if (hurt++ === 0) said.push(`hurt at ${p.at.x.toFixed(0)},${p.at.z.toFixed(0)}`) }
      const y = groundAt(level, p.at)
      if (pens.has(c) && y < -1.2 && (p.feet ?? y) < y + 0.4 && !low) { low = true; inPens++; if (said.length < 12) said.push(`in a pen at ${p.at.x.toFixed(1)},${p.at.z.toFixed(1)} feet ${p.feet?.toFixed(2)} (from ${x.toFixed(0)},${z.toFixed(0)}, after ${(i / 30).toFixed(0)} s)`) }
      // Ten seconds and six ways to go, and still there.
      if (i - checked >= 300) {
        const gone = Math.hypot(p.at.x - was.x, p.at.z - was.z); metres += gone; checked = i
        if (gone < 0.6) { stuck++; if (said.length < 12) said.push(`held at ${p.at.x.toFixed(1)},${p.at.z.toFixed(1)} by ${level.geometry.colliders.filter((q: any) => signedDistance(q.shape, p.at).distance < 0.8).map((q: any) => q.id).slice(0, 4).join(' ')}`) }
        was = p.at
      }
    }
  }
  console.log(`  ${ticks} ticks, ${(spent / Math.max(1, ticks)).toFixed(1)} ms each; into a pen ${inPens}, held ${stuck}, hurt ${hurt}, dead ${dead}, refused ${refused}, set down a little aside ${moved} of ${walks}`)
  for (const s of said) console.log('  ', s)
}
