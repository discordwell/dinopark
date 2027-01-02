/** Every leg of some islands' nights, several at once: what openShut.ts and saysTrue.ts go over the islands with. Each leg is laid in a process of its own kind (`serve`), and no night is played. */
import { fork, type ChildProcess } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { gunzipSync } from 'node:zlib'
import type { BreachAct } from '../../src/contract/game.ts'

export interface Task { readonly isle: string; readonly n: number; readonly leg: string }
export interface Done<R> { readonly task: Task; readonly result: R; readonly seconds: number }

/** The kept night of a file; with `lay`, on its leg as it is laid today. */
export async function nightOf(file: string, lay: boolean, builder = 'sensible'): Promise<BreachAct> {
  const raw = readFileSync(file), act = JSON.parse((file.endsWith('.gz') ? gunzipSync(raw) : raw).toString()) as BreachAct
  if (!lay || act.journey === undefined) return act
  const { keptIsle } = await import('./tunnelDoors.ts'), { layLeg } = await import('../../src/core/journey/legs.ts')
  return { ...act, level: layLeg(await keptIsle(act.seed as number, builder), act.journey).level }
}

/** The art gathers its assets with `import.meta.glob`, so what reads it is loaded as Vite loads it. */
export async function throughVite<M>(path: string): Promise<M> {
  const { createServer } = await import('vite')
  const server = await createServer({ configFile: false, root: join(import.meta.dirname, '..', '..'), logLevel: 'silent', server: { middlewareMode: true, hmr: false, ws: false, watch: null }, appType: 'custom', optimizeDeps: { noDiscovery: true } })
  return (await server.ssrLoadModule(path)) as M
}

/** `sensible:6,rich:1241-1243` as one name an island. */
export const islesAsked = (text: string): readonly string[] => text.split(',').flatMap((t) => { const [who, which] = t.split(':') as [string, string], [a, z] = which.split('-').map(Number) as [number, number?]; return Array.from({ length: (z ?? a) - a + 1 }, (_, i) => `${who}:${a + i}`) })

/** In the process of its own: each leg it is given, laid and asked. */
export function serve<R>(asks: (act: BreachAct) => R): void {
  process.on('message', (task: Task) => {
    void (async () => {
      const { keptIsle } = await import('./tunnelDoors.ts'), { legsOfIsle } = await import('./islandLegs.ts'), from = performance.now(), [builder, seed] = task.isle.split(':') as [string, string]
      let n = 0
      for (const [, lay] of legsOfIsle(await keptIsle(Number(seed), builder))) if (n++ === task.n) { process.send!({ task, result: asks(lay()), seconds: (performance.now() - from) / 1000 } satisfies Done<R>); break }
    })()
  })
  process.send!('ready')
}

/** All of them that are wanted, by so many processes of `main` at once (which calls `serve` with `--work`, and is given `flags` beside it); how many there were. The landings first: they are the largest, and the last to end is waited for. */
export async function eachLeg<R>(main: string, isles: readonly string[], wanted: (leg: string) => boolean, jobs: number, done: (d: Done<R>, nth: number, of: number) => void, flags: readonly string[] = []): Promise<number> {
  const { keptIsle } = await import('./tunnelDoors.ts'), { legsOfIsle } = await import('./islandLegs.ts'), tasks: Task[] = []
  for (const isle of isles) { const [who, seed] = isle.split(':') as [string, string]; let n = 0; for (const [leg] of legsOfIsle(await keptIsle(Number(seed), who))) { if (wanted(leg)) tasks.push({ isle, n, leg }); n++ } }
  tasks.sort((a, b) => Number(b.leg === 'landing') - Number(a.leg === 'landing'))
  const left = [...tasks]
  let nth = 0
  await Promise.all(Array.from({ length: Math.min(jobs, tasks.length) }, () => new Promise<void>((end, fail) => {
    const child: ChildProcess = fork(main, ['--work', ...flags], { execArgv: ['--max-old-space-size=4096'] })
    const next = (): void => { const t = left.shift(); if (t === undefined) { child.kill(); end() } else child.send(t) }
    child.on('message', (m: 'ready' | Done<R>) => { if (m !== 'ready') done(m, ++nth, tasks.length); next() })
    child.on('exit', (code) => { if (code !== null && code !== 0) fail(new Error(`a worker ended with ${code}`)) })
  })))
  return tasks.length
}
