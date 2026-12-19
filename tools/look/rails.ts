// Usage: node tools/look/rails.ts <out dir> [--parks compact,exposed,sprawling,cut,cut2] [--per 30] [--minutes 8] [--turn 0] [--no-frames]
// Look round twenty-six, step 1 (stranger U: "Fences at night are invisible walls"): of the metres a blind walker spends
// within 1 m of something that blocks, the share where the blocker is drawn brighter than the ground behind it.
//
// The walker is tools/look/follow.ts's: it follows only what the frame shows of the lead (the V, the edge arrow), which
// aims through solids within 15 m of the place, so it walks into what it cannot see as a person does. Its walk is cut
// into metres; each metre whose walker stands within RAIL.within of a collider that blocks (level.geometry.colliders,
// blocksMove) is one, and `--per` of them, evenly along the walk's near metres, are drawn in the built game: the eye
// RAIL.backMetres back from the nearest point of the blocker on the walker's side (the step before it was met), turned
// to that point and looking level (RAIL.pitch), as a person walks, without the hands and marks (with `--turn d`, turned d
// degrees to the right of it, so it stands toward the frame's left edge, out of the light the eye carries in the middle); then again with every mesh within RAIL.hideMetres of that point taken out but the ground
// (window.__fpHideNear). The pixels that change are the blocker's (scored twice: with the rails' caps, and with only
// the caps taken out, the night as it was before them); it is drawn brighter than the ground behind it when
// at least RAIL.brighterPixels of them (frame pixels, 3 x 3 on the page) are RAIL.brighterGrey grey levels or more above
// the same pixel without it. Prints per park and per blocker kind (the collider's id to its first ':') the metres near,
// the samples drawn and the share brighter, and writes every frame pair and rails-<park>.json to the out dir.
// `cut` and `cut2` are the nights of the parks the scripted first-timer (the follower) builds with seeds 1 and 2.
import { mkdir, writeFile } from 'node:fs/promises'
import { isAbsolute, join } from 'node:path'
import type { BreachAct } from '../../src/contract/game.ts'
import { PLAYER } from '../../src/core/data/breach.ts'
import { signedDistance } from '../../src/core/geom/shapes.ts'
import { driveBuild, root } from '../drive.ts'
import { follow } from './follow.ts'

const args = process.argv.slice(2)
const flag = (name: string, or: string): string => {
  const i = args.indexOf(name)
  return i >= 0 ? (args[i + 1] ?? or) : or
}
const outArg = args.find((a, i) => !a.startsWith('--') && !args[i - 1]?.startsWith('--'))
if (!outArg) throw new Error('usage: node tools/look/rails.ts <out dir> [--parks ...] [--per 30]')
const out = isAbsolute(outArg) ? outArg : join(root, outArg)
const parks = flag('--parks', 'compact,exposed,sprawling,cut,cut2').split(',')
const per = Number(flag('--per', '30'))
const frames = !args.includes('--no-frames')
const turn = (Number(flag('--turn', '0')) * Math.PI) / 180

/** The measure's own numbers (a tool's, not the game's). */
const RAIL = { within: 1, backMetres: 2, stepMetres: 1, pitch: 0, hideMetres: 1.5, brighterGrey: 16, brighterPixels: 9, eyeHeight: PLAYER.eyeHeight } as const

interface Sample {
  readonly park: string
  readonly i: number
  readonly kind: string
  readonly id: string
  readonly eye: { x: number; z: number }
  readonly at: { x: number; z: number }
  readonly gap: number
  /** The blocker's outward normal at `at`, toward the walker. */
  readonly out: { x: number; z: number }
  readonly act: BreachAct
}

const kindOf = (id: string) => id.split(':')[0]!

async function walk(park: string): Promise<{ near: Map<string, number>; samples: Sample[]; walked: number }> {
  const metres: Omit<Sample, 'i'>[] = []
  const near = new Map<string, number>()
  let last: { x: number; z: number } | null = null
  let carried = 0
  let walked = 0
  await follow(park, { straight: true, onTick: (act) => {
    const p = act.breach.player.at
    if (last === null) last = p
    const step = Math.hypot(p.x - last.x, p.z - last.z)
    last = p
    if (act.breach.player.inside !== null) return
    walked += step
    carried += step
    if (carried < RAIL.stepMetres) return
    carried -= RAIL.stepMetres
    let best: { id: string; d: number; nx: number; nz: number } | null = null
    for (const c of act.level.geometry.colliders) {
      if (!c.blocksMove) continue
      const s = signedDistance(c.shape, p)
      if (!best || s.distance < best.d) best = { id: c.id, d: s.distance, nx: s.normal.x, nz: s.normal.z }
    }
    if (!best || best.d > RAIL.within) return
    const kind = kindOf(best.id)
    near.set(kind, (near.get(kind) ?? 0) + RAIL.stepMetres)
    metres.push({ park, kind, id: best.id, eye: { x: p.x, z: p.z }, at: { x: p.x - best.nx * best.d, z: p.z - best.nz * best.d }, gap: best.d, out: { x: best.nx, z: best.nz }, act: { ...act, breach: { ...act.breach, actors: [] } } })
  } })
  const n = Math.min(per, metres.length)
  const samples = Array.from({ length: n }, (_, i) => ({ ...metres[Math.floor(((i + 0.5) * metres.length) / n)]!, i }))
  return { near, samples, walked }
}

await mkdir(out, { recursive: true })
const all: Sample[] = []
const nearBy = new Map<string, Map<string, number>>()
for (const park of parks) {
  const { near, samples, walked } = await walk(park)
  nearBy.set(park, near)
  all.push(...samples)
  const total = [...near.values()].reduce((a, b) => a + b, 0)
  console.log(`${park}: walked ${walked.toFixed(0)} m, ${total} m within ${RAIL.within} m of a blocker (${[...near].map(([k, v]) => `${k} ${v}`).join(', ')}), ${samples.length} drawn`)
}

interface Score { readonly blocker: number; readonly brighter: number; readonly darker: number; readonly seen: boolean }
interface Scored { readonly park: string; readonly i: number; readonly kind: string; readonly id: string; readonly gap: number; readonly capped: Score; readonly bare: Score }
const scored: Scored[] = []
if (frames) {
  await driveBuild(7200, async (page, url) => {
    const served = join(root, 'dist', 'look-states')
    await mkdir(served, { recursive: true })
    for (const s of all) {
      const name = `rail-${s.park}-${String(s.i).padStart(2, '0')}`
      await writeFile(join(served, `${name}.json`), JSON.stringify(s.act))
      await page.goto(url(`index.html?headless=1&seed=1&state=look-states/${name}.json`))
      await page.waitForFunction(() => window.__dino?.ready === true, undefined, { timeout: 0 })
      for (let k = 0; k < 4; k++) await page.evaluate(() => window.__dino!.step(0.1))
      const [ux, uz] = [s.out.x, s.out.z]
      const probe = { x: s.at.x + ux * RAIL.backMetres, z: s.at.z + uz * RAIL.backMetres, y: RAIL.eyeHeight, yaw: Math.atan2(ux, uz) - turn, pitch: RAIL.pitch }
      // `near`: every mesh by the blocker but the ground; `caps`: only the rails' caps, the frame as it was before them.
      const shot = async (hide: 'near' | 'caps' | null): Promise<Buffer> => {
        await page.evaluate(([p, at, r, hide]) => {
          const w = window as unknown as Record<string, unknown>
          w.__fpEye = p
          w.__fpNoHeld = true
          w.__fpNoMarks = true
          w.__fpNoRain = true
          const near = hide === 'near' ? { x: at.x, z: at.z, r, owners: '^(?!ground\\.|sky)' } : hide === 'caps' ? { x: at.x, z: at.z, r: 1e6, owners: '^look\\.railCap$' } : null
          ;(w.__fpHideNear as (n: unknown) => number)(near)
          window.__dino!.step(0)
        }, [probe, s.at, RAIL.hideMetres, hide] as const)
        return page.screenshot()
      }
      const a = await shot(null)
      const bare = await shot('caps')
      const b = await shot('near')
      await shot(null)
      await writeFile(join(out, `${name}.png`), a)
      await writeFile(join(out, `${name}-bare.png`), bare)
      await writeFile(join(out, `${name}-without.png`), b)
      const score = async (with_: Buffer): Promise<Score> => {
        const [blocker, brighter, darker] = await page.evaluate(async ([pa, pb, grey]) => {
          const pixels = async (data: string) => {
            const image = new Image()
            image.src = data
            await image.decode()
            const canvas = new OffscreenCanvas(image.width, image.height)
            const ctx = canvas.getContext('2d')!
            ctx.drawImage(image, 0, 0)
            return ctx.getImageData(0, 0, image.width, image.height).data
          }
          const [x, y] = [await pixels(pa), await pixels(pb)]
          let n = 0, up = 0, down = 0
          for (let i = 0; i < x.length; i += 4) {
            const g = (p: Uint8ClampedArray) => 0.299 * p[i]! + 0.587 * p[i + 1]! + 0.114 * p[i + 2]!
            const diff = g(x) - g(y)
            if (Math.abs(diff) < 4) continue
            n++
            if (diff >= grey) up++
            if (diff <= -grey) down++
          }
          return [n / 9, up / 9, down / 9]
        }, [`data:image/png;base64,${with_.toString('base64')}`, `data:image/png;base64,${b.toString('base64')}`, RAIL.brighterGrey] as const)
        return { blocker: Math.round(blocker), brighter: Math.round(brighter), darker: Math.round(darker), seen: brighter >= RAIL.brighterPixels }
      }
      const one: Scored = { park: s.park, i: s.i, kind: s.kind, id: s.id, gap: Math.round(s.gap * 100) / 100, capped: await score(a), bare: await score(bare) }
      scored.push(one)
      const line = (x: Score) => `blocker ${x.blocker} px, brighter ${x.brighter}, darker ${x.darker} ${x.seen ? 'SEEN' : 'unseen'}`
      console.log(`  ${name} ${s.id} ${s.gap.toFixed(2)} m: capped ${line(one.capped)}; bare ${line(one.bare)}`)
    }
  })
  const share = (xs: readonly Scored[]) => {
    const of = (k: 'capped' | 'bare') => `${xs.filter((x) => x[k].seen).length}/${xs.length} (${Math.round((100 * xs.filter((x) => x[k].seen).length) / xs.length)}%)`
    return xs.length ? `${of('bare')} -> ${of('capped')}` : '-'
  }
  for (const park of parks) {
    const own = scored.filter((s) => s.park === park)
    const kinds = [...new Set(own.map((s) => s.kind))].sort()
    console.log(`${park}: brighter without caps -> with: ${share(own)}; ${kinds.map((k) => `${k} ${share(own.filter((s) => s.kind === k))}`).join(', ')}`)
    await writeFile(join(out, `rails-${park}.json`), JSON.stringify({ near: Object.fromEntries(nearBy.get(park)!), scored: own }, null, 1))
  }
  const kinds = [...new Set(scored.map((s) => s.kind))].sort()
  console.log(`all: brighter without caps -> with: ${share(scored)}; ${kinds.map((k) => `${k} ${share(scored.filter((s) => s.kind === k))}`).join(', ')}`)
}
