// Other ways to light the dark between the lamps (R416), tried on frames tools/look/see.ts kept: the night's own last pass with another `dark` in it (src/game/horror/dark.ts), on the same
// points, with no game running; and how each reads, in numbers. Seconds, on any machine.
//   node tools/look/see-ways.ts KEPT.json.gz OUT [--ways=was,now,game,NAME] [--was=KEPT.json.gz] [--from=FOLDER] [--only=NAME,NAME] [--scale=2] [--clock=SECONDS] [--rows] [--watch]
// `now`: the pass as it was kept; `game`: with this checkout's `dark`; `was`: the same places as another checkout kept them (--was); any other: with FOLDER/NAME.glsl, which holds `vec3 dark(vec3 c, Here h)`,
// or with FOLDER/NAME.ts, another src/game/horror/underfoot.ts: its `painted` and its `underfootGLSL`, and this checkout's `dark`.
// Writes OUT/NAME-WAY.png and OUT/NAME.png, all ways of a place on one sheet; --rows: OUT/sheet-WAY.png, all places of a way on one.
// --hangs: also what hangs in the air: all that is seen before the sky and touches neither the ground nor anything that does, six points and more of it and plainly told from what is behind it.
// --watch: stays, and draws a way again whenever its file changes; what it says goes to OUT/told-WAY.txt too, the last line `done` and the hour.
// --cost=N: how long the pass takes, each way N times over a place without a graphics card: the middle one, milliseconds. It tells one way from another and says nothing of a card.
// The numbers (lightness is CIE L*, 0 black to 100 white; five apart is plainly seen):
//   mean     of all points, 0 to 255, and how many of a hundred are under 32
//   edges    how far what stands within 25 m is from what is behind it, the middle one of all edges; how many of a hundred are five or more; of those, how many are dark before light
//   ground   the same where one kind of ground meets another (a way, its verge, a bank, water), from 3 to 20 m
//   way      the farthest it is told from what is beside it (three apart), metres
//   animal   how far its outline is from what is behind it
//   letters  how far the names over the gates are from what is behind them
import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { gunzipSync } from 'node:zlib'
import { chromium } from 'playwright'
import { darkGLSL } from '../../src/game/horror/dark.ts'
import { painted, underfootGLSL } from '../../src/game/horror/underfoot.ts'
import { png } from './cut-view.ts'

interface Texture { readonly texture: string; readonly kind: 'half' | 'byte' | 'float'; readonly width: number; readonly height: number; readonly linear: boolean; readonly repeat: boolean; readonly mips: boolean }
interface Kept { readonly width: number; readonly height: number; readonly frame: string; readonly depth: string; readonly uniforms: Record<string, unknown>; readonly shader: string; /** Its corners' code, where the frame was kept with it. */ readonly corner?: string }
interface View { readonly name: string; readonly leg: number; readonly animal: readonly [number, number] | null; readonly picture: string; readonly kept: Kept }

const flags = new Map(process.argv.slice(2).filter((a) => a.startsWith('--')).map((a) => { const k = a.indexOf('='); return [a.slice(2, k < 0 ? undefined : k), k < 0 ? '' : a.slice(k + 1)] }))
const [file, out] = process.argv.slice(2).filter((a) => !a.startsWith('--')) as [string, string]
interface File { readonly views: readonly View[]; readonly maps: Record<string, Texture> }
const read = (f: string): File => JSON.parse(gunzipSync(readFileSync(f)).toString()) as File
const { views, maps } = read(file), before = flags.has('was') ? read(flags.get('was')!) : { views: [], maps: {} }
const ways = (flags.get('ways') ?? (flags.has('was') ? 'was,now' : 'now')).split(','), only = flags.get('only')?.split(','), scale = Number(flags.get('scale') ?? 2)
const shown = views.filter((v) => only === undefined || only.includes(v.name))
mkdirSync(out, { recursive: true })

const between = (s: string, from: string, to: string, put: string): string => {
  const [a, b] = [s.indexOf(from), s.indexOf(to)]
  if (a < 0 || b < 0) throw new Error(`the kept pass has no ${from}`)
  return s.slice(0, a) + put + s.slice(b + to.length)
}
const folder = resolve(flags.get('from') ?? '.'), fileOf = (way: string): string => existsSync(join(folder, `${way}.ts`)) ? join(folder, `${way}.ts`) : join(folder, `${way}.glsl`), own = (way: string): boolean => way === 'was' || way === 'now' || way === 'game'
/** The ground a way draws: this checkout's, or that of its own file, read again each time it is drawn. */
interface Floor { readonly painted: typeof painted; readonly underfootGLSL: string }
const floors = new Map<string, Floor>([['game', { painted, underfootGLSL }]])
const passOf = (v: View, way: string): string => {
  if (way === 'was') return before.views.find((q) => q.name === v.name)!.kept.shader
  if (way === 'now') return v.kept.shader
  const floor = floors.get(way)
  if (floor === undefined) return between(v.kept.shader, '/*dark:*/', '/*:dark*/', readFileSync(fileOf(way), 'utf8'))
  return between(between(v.kept.shader, '/*dark:*/', '/*:dark*/', darkGLSL), '/*under:*/', '/*:under*/', floor.underfootGLSL)
}

/** In the page: one frame through one pass; its points, the lowest row first. */
function drawIt({ name, shader, clock, floor, times = 0 }: { name: string; shader: string; clock: number | null; floor: string | null; times?: number }): string {
  const held = window as unknown as { maps: Record<string, Texture>; views: Record<string, View>; gl?: WebGL2RenderingContext; laid?: Map<string, WebGLTexture>; made?: { shader: string; program: WebGLProgram } }
  const { maps, views } = held, { kept } = views[name]!
  const gl = held.gl ??= document.createElement('canvas').getContext('webgl2', { preserveDrawingBuffer: true, antialias: false })!, textures = held.laid ??= new Map()
  gl.canvas.width = kept.width; gl.canvas.height = kept.height
  const bytes = (s: string): Uint8Array => Uint8Array.from(atob(s), (c) => c.charCodeAt(0))
  const made = (type: number, code: string): WebGLShader => {
    const s = gl.createShader(type)!
    gl.shaderSource(s, code); gl.compileShader(s)
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(`${gl.getShaderInfoLog(s)}`)
    return s
  }
  const compiled = (): WebGLProgram => {
  const program = gl.createProgram()!
  gl.attachShader(program, made(gl.VERTEX_SHADER, `#version 300 es\nprecision highp float; precision highp int; precision highp sampler2D;\n#define texture2D texture\n#define varying out\n#define position vec3[3](vec3(-1.,-1.,0.),vec3(3.,-1.,0.),vec3(-1.,3.,0.))[gl_VertexID]\n${kept.corner ?? 'void main(){ gl_Position=vec4(position.xy,0.,1.); }'}`))
  gl.attachShader(program, made(gl.FRAGMENT_SHADER, `#version 300 es\nprecision highp float; precision highp int; precision highp sampler2D;\nlayout(location=0) out highp vec4 pc_fragColor;\n#define gl_FragColor pc_fragColor\n#define texture2D texture\n#define varying in\n#line 1\n${shader}`))
  gl.linkProgram(program)
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(`${gl.getProgramInfoLog(program)}`)
  return program
  }
  if (held.made?.shader !== shader) { if (held.made) gl.deleteProgram(held.made.program); held.made = { shader, program: compiled() } }
  const { program } = held.made
  gl.useProgram(program)
  let unit = 0
  const given = new Set<string>()
  const lay = (name: string, key: string, of: () => Omit<Texture, 'texture'> & { readonly data: ArrayBufferView; readonly one?: boolean }): void => {
    const at = gl.getUniformLocation(program, name)
    if (at === null) return
    given.add(name)
    gl.activeTexture(gl.TEXTURE0 + unit)
    gl.uniform1i(at, unit++)
    const had = textures.get(key), texture = had ?? gl.createTexture()!
    gl.bindTexture(gl.TEXTURE_2D, texture)
    if (had !== undefined) return
    textures.set(key, texture)
    const t = of()
    const [inside, format, type] = t.one ? [gl.R32F, gl.RED, gl.FLOAT] : t.kind === 'half' ? [gl.RGBA16F, gl.RGBA, gl.HALF_FLOAT] : t.kind === 'float' ? [gl.RGBA32F, gl.RGBA, gl.FLOAT] : [gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE]
    gl.texImage2D(gl.TEXTURE_2D, 0, inside!, t.width, t.height, 0, format!, type!, t.data)
    if (t.mips) { gl.generateMipmap(gl.TEXTURE_2D); if (name.endsWith('Map') && gl.getExtension('EXT_texture_filter_anisotropic')) gl.texParameterf(gl.TEXTURE_2D, 0x84fe, 8) }
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, t.linear ? gl.LINEAR : gl.NEAREST)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, t.mips ? gl.LINEAR_MIPMAP_LINEAR : t.linear ? gl.LINEAR : gl.NEAREST)
    for (const side of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, side, t.repeat ? gl.REPEAT : gl.CLAMP_TO_EDGE)
  }
  const sized = { width: kept.width, height: kept.height, repeat: false, mips: false }
  lay('frame', `${name} frame`, () => ({ ...sized, kind: 'half', linear: true, data: new Uint16Array(bytes(kept.frame).buffer) }))
  lay('depth', `${name} depth`, () => ({ ...sized, kind: 'float', linear: false, one: true, data: new Float32Array(bytes(kept.depth).buffer) }))
  const uniforms: Record<string, unknown> = { ...kept.uniforms, ...(clock === null ? {} : { clock }), ...(floor === null ? {} : { wayMap: { map: `${floor} ways` }, wildMap: { map: `${floor} wild` } }) }
  for (const [name, v] of Object.entries(uniforms)) {
    if (v !== null && typeof v === 'object' && !Array.isArray(v) && 'map' in v) {
      const key = (v as { map: string }).map
      lay(name, key, () => { const t = maps[key]!, raw = bytes(t.texture); return { ...t, data: t.kind === 'half' ? new Uint16Array(raw.buffer) : t.kind === 'float' ? new Float32Array(raw.buffer) : raw } })
    }
  }
  for (let i = 0; i < gl.getProgramParameter(program, gl.ACTIVE_UNIFORMS); i++) {
    const u = gl.getActiveUniform(program, i)!, name = u.name.replace('[0]', ''), at = gl.getUniformLocation(program, u.name), v = uniforms[name]
    // A picture that was not kept would be read as another one, and nothing would say so.
    if (u.type === gl.SAMPLER_2D) {
      if (given.has(name)) continue
      // Where no grate is by, nothing reads what stands over one.
      if (name !== 'grateSeen' || uniforms.grateCount !== 0) throw new Error(`the picture ${name} was not kept`)
      lay(name, 'none', () => ({ ...sized, width: 1, height: 1, kind: 'byte', linear: false, data: new Uint8Array(4) }))
      continue
    }
    if (v === undefined || v === null) throw new Error(`nothing kept for ${name}`)
    const flat = (Array.isArray(v) ? v.flat() : [Number(v)]) as number[]
    if (u.type === gl.FLOAT) gl.uniform1fv(at, flat)
    else if (u.type === gl.FLOAT_VEC2) gl.uniform2fv(at, flat)
    else if (u.type === gl.FLOAT_VEC3) gl.uniform3fv(at, flat)
    else if (u.type === gl.FLOAT_VEC4) gl.uniform4fv(at, flat)
    else if (u.type === gl.FLOAT_MAT3) gl.uniformMatrix3fv(at, false, flat)
    else gl.uniform1iv(at, flat)
  }
  gl.viewport(0, 0, kept.width, kept.height)
  gl.drawArrays(gl.TRIANGLES, 0, 3)
  if (times > 0) {
    const took: number[] = [], one = new Uint8Array(4)
    for (let i = 0; i < times; i++) { const t = performance.now(); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, one); took.push(performance.now() - t) }
    return String(took.sort((a, b) => a - b)[times >> 1])
  }
  const seen = new Uint8Array(kept.width * kept.height * 4)
  gl.readPixels(0, 0, kept.width, kept.height, gl.RGBA, gl.UNSIGNED_BYTE, seen)
  const slips = gl.getError()
  if (slips !== 0) throw new Error(`the card says ${slips}`)
  let s = ''
  for (let i = 0; i < seen.length; i += 32768) s += String.fromCharCode(...seen.subarray(i, i + 32768))
  return btoa(s)
}

// ---------------------------------------------------------------- the numbers

const halfOf = (h: number): number => { const e = (h >> 10) & 31, m = h & 1023, s = h & 32768 ? -1 : 1; return e === 0 ? s * m * 2 ** -24 : s * (1 + m / 1024) * 2 ** (e - 15) }
/** The land's picture at a place, its four numbers. */
function reader(t: Texture, frame: readonly number[]): (x: number, z: number) => readonly number[] {
  const raw = Buffer.from(t.texture, 'base64'), data = new Uint16Array(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength))
  return (x, z) => {
    const u = Math.min(t.width - 1, Math.max(0, (x - frame[0]!) * frame[2]! * t.width - 0.5)), v = Math.min(t.height - 1, Math.max(0, (z - frame[1]!) * frame[3]! * t.height - 0.5))
    const [i, j] = [Math.min(t.width - 2, Math.floor(u)), Math.min(t.height - 2, Math.floor(v))], [s, q] = [u - i, v - j]
    return [0, 1, 2, 3].map((c) => { const at = (di: number, dj: number): number => halfOf(data[((j + dj) * t.width + i + di) * 4 + c]!); return (at(0, 0) * (1 - s) + at(1, 0) * s) * (1 - q) + (at(0, 1) * (1 - s) + at(1, 1) * s) * q })
  }
}
const lightness = (r: number, g: number, b: number): number => {
  const lin = (c: number): number => (c / 255 <= 0.04045 ? c / 255 / 12.92 : ((c / 255 + 0.055) / 1.055) ** 2.4), y = 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b)
  return y > 0.008856 ? 116 * Math.cbrt(y) - 16 : 903.3 * y
}
const middle = (xs: readonly number[]): number => (xs.length === 0 ? NaN : [...xs].sort((a, b) => a - b)[xs.length >> 1]!)
const PLAIN = 5

/** What lies at each point of a kept frame: how far, and of what kind of ground (0 none, 1 a way, 2 its verge or a meadow, 3 a bank, 4 water), and whether it is the animal. */
function placesOf(v: View): { readonly far: Float32Array; readonly kind: Uint8Array; readonly body: Uint8Array; readonly burns: Uint8Array } {
  const k = v.kept, u = k.uniforms as Record<string, number & number[] & { map: string }>, W = k.width, H = k.height, raw = Buffer.from(k.depth, 'base64'), depth = new Float32Array(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength))
  const earth = reader(maps[u.earthMap!.map]!, u.earthFrame!), lay = reader(maps[u.layMap!.map]!, u.earthFrame!), B = u.basis! as number[], O = u.origin! as number[], near = Number(u.near), farther = Number(u.far)
  const far = new Float32Array(W * H), kind = new Uint8Array(W * H), body = new Uint8Array(W * H)
  // What burns of itself says so in the frame's fourth number (skyNames.ts).
  const lit = Buffer.from(k.frame, 'base64'), burns = Uint8Array.from({ length: W * H }, (_, i) => Number(halfOf(lit.readUInt16LE(i * 8 + 6)) < 0.8))
  for (let j = 0, i = 0; j < H; j++) for (let x = 0; x < W; x++, i++) {
    const m = (near * farther) / (farther - depth[i]! * (farther - near)), a = Number(u.span) * ((x + 0.5 - W / 2) / H), b = Number(u.span) * ((j + 0.5 - H / 2) / H)
    const ray = [0, 1, 2].map((c) => B[c]! * a + B[3 + c]! * b - B[6 + c]!), at = ray.map((q, c) => O[c]! + q * m), r = Math.hypot(...ray) * m
    if (m > farther * 0.985) { far[i] = 999; continue }
    far[i] = r
    const [h] = earth(at[0]!, at[2]!), over = at[1]! - h!
    if (v.animal !== null && Math.hypot(at[0]! - v.animal[0], at[2]! - v.animal[1]) < 2.4 && over > 0.25) body[i] = 1
    if (Math.abs(over) > 0.2 + 0.012 * r) continue
    const [way, water] = lay(at[0]!, at[2]!), dx = earth(at[0]! + 0.8, at[2]!)[0]! - earth(at[0]! - 0.8, at[2]!)[0]!, dz = earth(at[0]!, at[2]! + 0.8)[0]! - earth(at[0]!, at[2]! - 0.8)[0]!
    kind[i] = water! < 0 ? 4 : way! < 0 ? 1 : Math.hypot(dx, dz) / 1.6 > 0.2 ? 3 : 2
  }
  return { far, kind, body, burns }
}

const placed = new Map<string, ReturnType<typeof placesOf>>()
/** What is drawn before the sky with nothing under it: its box in the picture, how many points, how far, how plain. */
function hangs(v: View, seen: Uint8Array): string[] {
  if (!placed.has(v.name)) placed.set(v.name, placesOf(v))
  const { width: W, height: H } = v.kept, { far, kind, burns } = placed.get(v.name)!, of = new Int32Array(W * H).fill(-1), out: string[] = []
  const light = (i: number): number => lightness(seen[i * 4]!, seen[i * 4 + 1]!, seen[i * 4 + 2]!)
  for (let s = 0; s < W * H; s++) {
    if (of[s] !== -1 || far[s] === 999 || burns[s] === 1) continue
    const all = [s], sky: number[] = []
    let stands = false
    of[s] = s
    for (let n = 0; n < all.length; n++) {
      const i = all[n]!, x = i % W, j = Math.floor(i / W)
      // The lowest rows are his own ground; at the sides a thing may stand on what is out of the picture.
      if (kind[i]! > 0 || j < 3 || x === 0 || x === W - 1) stands = true
      for (const [dx, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]] as const) {
        const q = (j + dj) * W + x + dx
        if (x + dx < 0 || x + dx >= W || j + dj < 0 || j + dj >= H || of[q] !== -1) continue
        if (far[q] === 999) { sky.push(q); continue }
        if (burns[q] === 1) { stands = true; continue }
        of[q] = s; all.push(q)
      }
    }
    if (stands || all.length < 6 || sky.length === 0) continue
    const told = middle(sky.map(light)) - middle(all.map(light)), xs = all.map((i) => i % W), js = all.map((i) => H - 1 - Math.floor(i / W))
    if (Math.abs(told) >= PLAIN) out.push(`${v.name}: ${all.length} points at ${Math.min(...xs)}-${Math.max(...xs)},${Math.min(...js)}-${Math.max(...js)}, ${middle(all.map((i) => far[i]!)).toFixed(0)} m, ${told.toFixed(0)} ${told > 0 ? 'darker' : 'lighter'}`)
  }
  return out
}
function told(v: View, seen: Uint8Array): Record<string, number> {
  if (!placed.has(v.name)) placed.set(v.name, placesOf(v))
  const { width: W, height: H } = v.kept, { far, kind, body, burns } = placed.get(v.name)!, light = new Float32Array(W * H)
  let sum = 0, dark = 0
  for (let i = 0; i < W * H; i++) {
    const [r, g, b] = [seen[i * 4]!, seen[i * 4 + 1]!, seen[i * 4 + 2]!], y = 0.299 * r + 0.587 * g + 0.114 * b
    sum += y; if (y < 32) dark++
    light[i] = lightness(r, g, b)
  }
  /** The mean of up to `n` points from `i` on, `step` apart, that are of one piece with it. */
  const side = (i: number, step: number, n: number, one: (a: number, b: number) => boolean): number => { let s = 0, c = 0; for (let k = 0, q = i; k < n && q >= 0 && q < W * H && one(i, q); k++, q += step) { s += light[q]!; c++ } return s / Math.max(1, c) }
  const edges: number[] = [], before: number[] = [], meets: number[] = [], outline: number[] = [], bins = Array.from({ length: 7 }, (): number[] => [])
  const near = (a: number, b: number): boolean => Math.abs(far[a]! - far[b]!) < 0.35 + 0.08 * far[a]!, same = (a: number, b: number): boolean => kind[a] === kind[b]
  for (let j = 3; j < H - 3; j++) for (let x = 3; x < W - 3; x++) for (const step of [1, W]) {
    const a = j * W + x, b = a + step, [n, f, s] = far[a]! < far[b]! ? [a, b, step] : [b, a, -step]
    if (far[n]! > 2.2 && far[n]! < 25 && far[f]! > far[n]! * 1.2 + 0.8) {
      const mine = side(n, -s, 3, near), its = side(f, s, 3, near)
      if (Math.max(mine, its) < 45) { edges.push(Math.abs(its - mine)); if (Math.abs(its - mine) >= PLAIN) before.push(its > mine ? 1 : 0) }
      if (body[n] === 1 && body[f] === 0) outline.push(its - mine)
    }
    if (kind[a]! > 0 && kind[b]! > 0 && kind[a] !== kind[b] && far[a]! > 3 && far[a]! < 26) {
      const d = Math.abs(side(a, -step, 4, same) - side(b, step, 4, same))
      if (far[a]! < 20) meets.push(d)
      if (kind[a] === 1 || kind[b] === 1) bins[Math.floor((far[a]! - 3) / 3.3)]?.push(d)
    }
  }
  const names: number[] = [], behind: number[] = []
  for (let j = 4; j < H - 4; j++) for (let x = 4; x < W - 4; x++) {
    const i = j * W + x
    if (burns[i] === 1) names.push(light[i]!)
    else if ([-3, -2, 2, 3].some((d) => burns[i + d] === 1 || burns[i + d * W] === 1)) behind.push(light[i]!)
  }
  let reach = 3
  for (const [i, b] of bins.entries()) { if (b.length >= 4 && middle(b) >= 3) reach = 3 + (i + 1) * 3.3 }
  return { mean: sum / (W * H), 'under 32': (100 * dark) / (W * H), edges: middle(edges), 'plain %': (100 * edges.filter((e) => e >= PLAIN).length) / Math.max(1, edges.length), 'dark first %': (100 * before.reduce((p, q) => p + q, 0)) / Math.max(1, before.length), ground: middle(meets), way: reach, animal: v.animal === null ? NaN : middle(outline), letters: names.length < 12 ? NaN : middle(names) - middle(behind) }
}

// ---------------------------------------------------------------- the pictures

const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), page = await browser.newPage()
const rows: { way: string; name: string; told: Record<string, number> }[] = []
/** The kept picture has what is drawn over the finished print too (far lights, eyes): what it has and `now` has not is laid over every way. */
async function pictureOf(v: View): Promise<Uint8Array> {
  const s = await page.evaluate(async (u) => { const i = new Image(); i.src = u; await i.decode(); const c = new OffscreenCanvas(i.width, i.height), g = c.getContext('2d')!; g.drawImage(i, 0, 0); return Array.from(g.getImageData(0, 0, i.width, i.height).data) }, v.picture)
  return Uint8Array.from(s)
}
// Only the land's pictures these places read, one at a time: those of a whole night are more than the page takes at once.
await page.evaluate(() => { Object.assign(window, { maps: {}, views: {} }) })
const read_ = new Set([...shown, ...before.views].flatMap((v) => Object.values(v.kept.uniforms).flatMap((u) => (u !== null && typeof u === 'object' && 'map' in u ? [(u as { map: string }).map] : []))))
for (const [key, map] of Object.entries({ ...maps, ...before.maps })) if (read_.has(key)) await page.evaluate(([k, m]) => { (window as unknown as { maps: Record<string, unknown> }).maps[k] = m }, [key, map] as const)
for (const v of [...shown, ...before.views.map((q) => ({ ...q, name: `${q.name} was` }))]) await page.evaluate((q) => { (window as unknown as { views: Record<string, unknown> }).views[q.name] = q }, { ...v, leg: 0 } as unknown as { name: string })
/** A way's own ground, painted and given to the page under a new name each time. */
const laidBy = new Map<string, string>()
async function lays(way: string): Promise<void> {
  if (way !== 'game' && !(fileOf(way).endsWith('.ts') && existsSync(fileOf(way)))) return
  if (way !== 'game') floors.set(way, (await import(`${pathToFileURL(fileOf(way)).href}?${statSync(fileOf(way)).mtimeMs}`)) as Floor)
  const { size, ways: made, wild } = floors.get(way)!.painted(), name = `${way} ${laidBy.size} ${Date.now()}`
  const as = (data: Uint8Array): Texture => ({ texture: Buffer.from(data).toString('base64'), kind: 'byte', width: size, height: size, linear: true, repeat: true, mips: true })
  await page.evaluate(([n, a, b]) => { Object.assign((window as unknown as { maps: object }).maps, { [`${n} ways`]: a, [`${n} wild`]: b }) }, [name, as(made), as(wild)] as const)
  laidBy.set(way, name)
}
const drawn = async (v: View, way: string): Promise<Uint8Array> => new Uint8Array(Buffer.from(await page.evaluate(drawIt, { name: way === 'was' ? `${v.name} was` : v.name, shader: passOf(v, way), floor: laidBy.get(way) ?? null, clock: flags.has('clock') ? Number(flags.get('clock')) : null }), 'base64'))
const under = new Map<string, { readonly whole: Uint8Array; readonly plain: Uint8Array; readonly over: Uint8Array }>()
for (const v of shown) {
  const { width: W, height: H } = v.kept, whole = await pictureOf(v), plain = await drawn(v, 'now'), over = new Uint8Array(W * H)
  for (let j = 0; j < H; j++) for (let x = 0; x < W; x++) { const [i, k] = [(H - 1 - j) * W + x, j * W + x]; if ([0, 1, 2].some((c) => Math.abs(whole[k * 4 + c]! - plain[i * 4 + c]!) > 10)) over[i] = 1 }
  under.set(v.name, { whole, plain, over })
  console.log(`${v.name}: the pass run here gives the page's own picture but for ${over.reduce((a, b) => a + b, 0)} of ${W * H} points (far lights, letters, eyes)`)
}
async function draw(way: string): Promise<void> {
  for (const v of shown) {
    const { width: W, height: H } = v.kept, { whole, plain, over } = under.get(v.name)!, seen = way === 'now' ? plain.slice() : await drawn(v, way), rgb = new Uint8Array(W * H * 3 * scale * scale)
    for (let j = 0; j < H; j++) for (let x = 0; x < W; x++) { const [i, k] = [(H - 1 - j) * W + x, j * W + x]; if (over[i] === 1) for (let c = 0; c < 3; c++) seen[i * 4 + c] = whole[k * 4 + c]! }
    for (let j = 0; j < H * scale; j++) for (let x = 0; x < W * scale; x++) for (let c = 0; c < 3; c++) rgb[(j * W * scale + x) * 3 + c] = seen[((H - 1 - Math.floor(j / scale)) * W + Math.floor(x / scale)) * 4 + c]!
    writeFileSync(join(out, `${v.name}-${way}.png`), png(rgb, W * scale, H * scale))
    const at = rows.findIndex((r) => r.way === way && r.name === v.name)
    if (at >= 0) rows.splice(at, 1)
    rows.push({ way, name: v.name, told: told(v, seen) })
    if (flags.has('hangs')) for (const line of hangs(v, seen)) console.log(`${way} hangs in the air, ${line}`)
  }
  if (flags.has('rows')) execFileSync('magick', ['montage', ...shown.map((v) => join(out, `${v.name}-${way}.png`)), '-tile', '3x', '-filter', 'point', '-geometry', `${shown[0]!.kept.width}x${shown[0]!.kept.height}+3+3`, '-background', '#303030', join(out, `sheet-${way}.png`)], { stdio: 'ignore' })
}
const pad = (s: string, n = 13): string => s.padStart(n)
function say(of: readonly string[]): string {
  const names = Object.keys(rows[0]!.told), num = (x: number): string => pad(Number.isNaN(x) ? '-' : x.toFixed(1)), lines = [pad('', 18) + names.map((n) => pad(n)).join('')]
  for (const v of shown) for (const way of of) { const r = rows.find((q) => q.way === way && q.name === v.name)!; lines.push(`${v.name.padEnd(13)}${way.padEnd(5)}${names.map((n) => num(r.told[n]!)).join('')}`) }
  for (const way of of) { const all = rows.filter((q) => q.way === way && /^\d\d-/.test(q.name)); lines.push(`${'TWELVE'.padEnd(13)}${way.padEnd(5)}${names.map((n) => { const xs = all.map((q) => q.told[n]!).filter((x) => !Number.isNaN(x)); return num(xs.reduce((p, q) => p + q, 0) / xs.length) }).join('')}`) }
  return lines.join('\n')
}
for (const way of ways) if (own(way) || existsSync(fileOf(way))) { await lays(way); await draw(way) }
console.log(say(ways.filter((w) => rows.some((r) => r.way === w))))
if (flags.has('cost')) for (const v of shown) console.log(`${v.name}: ${(await Promise.all(ways.map(async (w) => `${w} ${Number(await page.evaluate(drawIt, { name: w === 'was' ? `${v.name} was` : v.name, shader: passOf(v, w), floor: laidBy.get(w) ?? null, clock: null, times: Number(flags.get('cost')) })).toFixed(1)} ms`))).join(', ')}`)
if (!flags.has('rows')) for (const v of shown) execFileSync('magick', ['montage', ...ways.map((w) => join(out, `${v.name}-${w}.png`)).filter((f) => existsSync(f)), '-tile', '2x', '-geometry', '+4+4', '-background', '#303030', join(out, `${v.name}.png`)], { stdio: 'ignore' })
if (flags.has('watch')) {
  const was = new Map(ways.map((w) => [w, existsSync(fileOf(w)) ? statSync(fileOf(w)).mtimeMs : 0]))
  for (;;) {
    await new Promise((done) => setTimeout(done, 700))
    for (const way of ways) {
      if (own(way) || !existsSync(fileOf(way)) || statSync(fileOf(way)).mtimeMs === was.get(way)) continue
      was.set(way, statSync(fileOf(way)).mtimeMs)
      let words: string
      try { await lays(way); await draw(way); words = say(['now', way].filter((w) => rows.some((r) => r.way === w))) } catch (e) { words = `NOT DRAWN: ${e instanceof Error ? e.message : String(e)}` }
      writeFileSync(join(out, `told-${way}.txt`), `${words}\ndone ${new Date().toISOString()}\n`)
    }
  }
}
await browser.close()
