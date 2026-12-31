// What of a film moves: node tools/look/eye/moves.ts <film.mp4> <out.png> [name=x,y,w,h ...]     the first picture darkened, over it in pink how often each pixel changes from one picture to the next;
// for the whole picture and each named part of it the share of pixels that change at all, and in more than one picture of ten.
import { spawnSync } from 'node:child_process'
import { writeFileSync } from 'node:fs'
const [film, out, ...parts] = process.argv.slice(2) as [string, string, ...string[]], W = 1280, H = 720
const raw = (args: string[]): Buffer => spawnSync('ffmpeg', ['-loglevel', 'error', '-i', film, ...args, '-f', 'rawvideo', '-'], { maxBuffer: 2 ** 31 - 1 }).stdout
const g = raw(['-pix_fmt', 'gray']), n = Math.floor(g.length / (W * H)), moves = new Float32Array(W * H)
for (let k = 1; k < n; k++) for (let i = 0; i < W * H; i++) if (Math.abs(g[k * W * H + i]! - g[(k - 1) * W * H + i]!) > 12) moves[i]! += 1 / (n - 1)
const share = (name: string, x: number, y: number, w: number, h: number): void => {
  let any = 0, often = 0
  for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) { const m = moves[j * W + i]!; if (m > 0) any++; if (m > 0.1) often++ }
  console.log(`${name}: ${((100 * any) / (w * h)).toFixed(1)} % of it changes at all, ${((100 * often) / (w * h)).toFixed(1)} % in more than one picture of ten`)
}
console.log(`${film.split('/').pop()}: ${n} pictures`)
share('all but the bar', 0, 0, W, 676)
for (const p of parts) { const [name, box] = p.split('=') as [string, string]; share(name, ...(box.split(',').map(Number) as [number, number, number, number])) }
const c = raw(['-frames:v', '1', '-pix_fmt', 'rgb24']), p = Buffer.alloc(W * H * 3)
for (let i = 0; i < W * H; i++) { const m = Math.min(1, moves[i]! * 4); for (const [k, ink] of [255, 40, 200].entries()) p[i * 3 + k] = c[i * 3 + k]! * 0.55 * (1 - m) + ink * m }
writeFileSync('/tmp/moves.ppm', Buffer.concat([Buffer.from(`P6\n${W} ${H}\n255\n`), p]))
spawnSync('convert', ['/tmp/moves.ppm', out])
