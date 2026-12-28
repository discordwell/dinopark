// The net over the cliffs (R275): hung from the heads of its masts, sagging between them, its sides let down to the
// ground, and the shade it lays on what is under it. Its shape is worked out from where the masts stand, by letting a
// web of small knots settle; it sways in the shader, so a still picture of it costs one call and a moving one no more.
import { BufferGeometry, Color, DoubleSide, LinearSRGBColorSpace, Float32BufferAttribute, Group, Mesh, ShaderMaterial, ShapeGeometry, Shape, Vector4 } from 'three'
import { DOOR, sideWalls, type NetDoor } from './doors.ts'
import type { NetInk } from './seam.ts'

/** The most ways in its shader knows of. */
const DOORS = 12

export interface Pin { readonly x: number; readonly z: number; readonly y: number }

/** Metres between two knots of the web that settles. */
const KNOT = 11
/** How far a rope's middle falls below a straight line, for its length: never so far that they have no room to fly under it. */
const sagOf = (l: number): number => Math.min(16, 0.085 * l)
/** How far, about, the web's middle hangs below the ropes round it, however wide it is. */
const BELLY = 9
const HOOP = 17

export interface NetShape {
  /** The ground it covers: the outline of its outer masts, counter-clockwise from above. */
  readonly outline: readonly Pin[]
  /** Its height over a point; the ground's own (0) where it does not cover it. */
  readonly over: (x: number, z: number) => number
  readonly knots: readonly { readonly x: number; readonly y: number; readonly z: number; readonly free: number }[]
  readonly mesh: readonly number[]
}

const cross = (o: Pin, a: Pin, b: Pin): number => (a.x - o.x) * (b.z - o.z) - (a.z - o.z) * (b.x - o.x)

/** The smallest outline round the pins (the rules' own, in metres: core/areas/net.ts holds the cells). */
export function outlineOf(pins: readonly Pin[]): Pin[] {
  const s = [...pins].sort((a, b) => a.x - b.x || a.z - b.z)
  const half = (list: readonly Pin[]): Pin[] => {
    const out: Pin[] = []
    for (const p of list) { while (out.length > 1 && cross(out[out.length - 2]!, out[out.length - 1]!, p) <= 0) out.pop(); out.push(p) }
    return out.slice(0, -1)
  }
  return [...half(s), ...half([...s].reverse())]
}

const inside = (o: readonly Pin[], x: number, z: number, by = 0): boolean => o.every((a, i) => { const b = o[(i + 1) % o.length]!; return (b.x - a.x) * (z - a.z) - (b.z - a.z) * (x - a.x) >= -by * Math.hypot(b.x - a.x, b.z - a.z) })

/** The triangles between the masts, no mast inside the circle through another three: so none of them is a sliver where it need not be. */
function between(pins: readonly Pin[]): (readonly [Pin, Pin, Pin])[] {
  // Masts on one circle (the heart's four are) are told apart by a hair, so that they part into two triangles and not four.
  const at = pins.map((p, i) => ({ x: p.x + 0.02 * Math.sin(i * 12.9), z: p.z + 0.02 * Math.cos(i * 7.3) }))
  const out: (readonly [Pin, Pin, Pin])[] = []
  for (let i = 0; i < pins.length; i++) for (let j = i + 1; j < pins.length; j++) for (let k = j + 1; k < pins.length; k++) {
    const [a, b, c] = [at[i]!, at[j]!, at[k]!], turn = (b.x - a.x) * (c.z - a.z) - (b.z - a.z) * (c.x - a.x)
    if (Math.abs(turn) < 40) continue
    const lone = at.every((p, q) => {
      if (q === i || q === j || q === k) return true
      const [ax, az, bx, bz, cx, cz] = [a.x - p.x, a.z - p.z, b.x - p.x, b.z - p.z, c.x - p.x, c.z - p.z]
      const [A, B, C] = [ax * ax + az * az, bx * bx + bz * bz, cx * cx + cz * cz]
      return (ax * (bz * C - B * cz) - az * (bx * C - B * cx) + A * (bx * cz - bz * cx)) * Math.sign(turn) <= 0
    })
    if (lone) out.push(turn > 0 ? [pins[i]!, pins[j]!, pins[k]!] : [pins[i]!, pins[k]!, pins[j]!])
  }
  return out
}

/** The net as it hangs from `pins`: null for fewer than three, or three in a row. */
export function hang(pins: readonly Pin[]): NetShape | null {
  const outline = outlineOf(pins)
  if (outline.length < 3) return null
  const tris = between(pins)
  const id = new Map<string, number>()
  const knots: { x: number; y: number; z: number; free: number; near: Set<number>; held: boolean }[] = []
  const knot = (x: number, y: number, z: number): number => {
    const k = `${Math.round(x * 4)},${Math.round(z * 4)}`
    let i = id.get(k)
    if (i === undefined) { i = knots.length; id.set(k, i); knots.push({ x, y, z, free: 1, near: new Set(), held: false }) }
    return i
  }
  const mesh: number[] = []
  // One count for every side, so that two triangles meet knot to knot along the side they share.
  const longest = Math.max(...tris.flatMap(([a, b, c]) => [Math.hypot(a.x - b.x, a.z - b.z), Math.hypot(b.x - c.x, b.z - c.z), Math.hypot(c.x - a.x, c.z - a.z)]))
  const n = Math.max(4, Math.min(22, Math.round(longest / KNOT)))
  for (const [a, b, c] of tris) {
    const at = (i: number, j: number): number => { const u = i / n, v = j / n, w = 1 - u - v; return knot(a.x * w + b.x * u + c.x * v, a.y * w + b.y * u + c.y * v, a.z * w + b.z * u + c.z * v) }
    for (let i = 0; i < n; i++) for (let j = 0; j < n - i; j++) {
      mesh.push(at(i, j), at(i + 1, j), at(i, j + 1))
      if (j < n - i - 1) mesh.push(at(i + 1, j), at(i + 1, j + 1), at(i, j + 1))
    }
  }
  for (let i = 0; i < mesh.length; i += 3) for (const [a, b] of [[0, 1], [1, 2], [2, 0]] as const) { knots[mesh[i + a]!]!.near.add(mesh[i + b]!); knots[mesh[i + b]!]!.near.add(mesh[i + a]!) }
  // The ropes along its sides hang between two masts by themselves; the web hangs from them and from the masts within.
  for (const k of knots) {
    const pin = pins.find((p) => Math.hypot(p.x - k.x, p.z - k.z) < 1)
    if (pin) { k.y = pin.y; k.held = true; k.free = 0; continue }
    // A hoop holds it open round the head of a mast that stands within it.
    const hoop = pins.find((p) => !outline.includes(p) && Math.hypot(p.x - k.x, p.z - k.z) < HOOP)
    if (hoop) { k.y = hoop.y - 0.35 * Math.hypot(hoop.x - k.x, hoop.z - k.z); k.held = true; k.free = 0.1; continue }
    outline.forEach((a, i) => {
      const b = outline[(i + 1) % outline.length]!, l = Math.hypot(b.x - a.x, b.z - a.z)
      const t = ((k.x - a.x) * (b.x - a.x) + (k.z - a.z) * (b.z - a.z)) / (l * l), off = Math.abs((b.x - a.x) * (k.z - a.z) - (b.z - a.z) * (k.x - a.x)) / l
      if (off < 0.5 && t > 0 && t < 1) { k.y = a.y + (b.y - a.y) * t - 4 * sagOf(l) * t * (1 - t); k.held = true; k.free = 0.45 * 4 * t * (1 - t) }
    })
  }
  // A web n knots across, each a little under the mean of those round it, hangs about 0.3 n n times that little.
  const under = BELLY / (0.3 * n * n)
  for (let r = 0; r < 260; r++) for (const k of knots) if (!k.held) { let sum = 0; for (const j of k.near) sum += knots[j]!.y; k.y += (sum / k.near.size - under - k.y) * 1.6 }
  const over = (x: number, z: number): number => {
    if (!inside(outline, x, z, 2)) return 0
    let sum = 0, all = 0
    for (const k of knots) { const d = (k.x - x) ** 2 + (k.z - z) ** 2; if (d < 900) { const w = 1 / (d + 9); sum += k.y * w; all += w } }
    return all ? sum / all : outline[0]!.y
  }
  return { outline, over, knots: knots.map(({ x, y, z, free }) => ({ x, y, z, free })), mesh }
}

/** An ink as the screen shows it: the look's inks are never linear light (ink.ts). */
const shown = (ink: string): Color => new Color().setHex(parseInt(ink.slice(1), 16), LinearSRGBColorSpace)

const shader = (ink: NetInk): ShaderMaterial => new ShaderMaterial({
  uniforms: { time: { value: 0 }, rope: { value: shown(ink.rope) }, edge: { value: shown(ink.edge) }, gap: { value: ink.gap }, strand: { value: ink.strand }, ghost: { value: 0 }, doors: { value: Array.from({ length: DOORS }, () => new Vector4()) }, doorCount: { value: 0 }, veil: { value: ink.veil }, sides: { value: ink.sides } },
  // `kind.x`: 0 the web, 1 a side let down, 2 a rope; `kind.y`: how freely it moves; `at`: where on the web a point lies.
  vertexShader: `
    attribute vec2 at; attribute vec2 kind; varying vec2 v; varying vec3 eye, on; varying float k; varying float light; uniform float time;
    void main() {
      vec3 p = position;
      float wave = sin(p.x * .034 + time * .9) * .6 + sin(p.z * .051 - time * 1.27 + 1.7) * .4;
      p.y += kind.y * wave * 1.9;
      if (kind.x == 1.) { p.x += kind.y * sin(time * .8 + at.x * .06) * 1.3; p.z += kind.y * cos(time * .7 + at.x * .05) * 1.3; }
      on = position; v = at; k = kind.x; light = .5 + .5 * wave * step(.01, kind.y);
      eye = (modelViewMatrix * vec4(p, 1.)).xyz;
      gl_Position = projectionMatrix * vec4(eye, 1.);
    }`,
  fragmentShader: `
    varying vec2 v; varying vec3 eye, on; varying float k; varying float light; uniform vec4 doors[${DOORS}]; uniform int doorCount; uniform vec3 rope, edge; uniform float gap, strand, ghost, veil, sides;
    float lines(vec2 q, float width) {
      vec2 w = fwidth(q);
      float px = gap / max(max(w.x, w.y), 1e-4);
      vec2 d = abs(fract(q / gap) - .5) * gap;
      vec2 near = 1. - smoothstep(vec2(width * .5), vec2(width * .5) + w, .5 * gap - d);
      // Too far off to tell one strand from the next it is one thin veil.
      return mix(2. * width / gap * .8, max(near.x, near.y), smoothstep(3., 7., px));
    }
    void main() {
      vec3 c = rope;
      float a;
      if (k > .5 && k < 1.5 && on.y < ${DOOR.high.toFixed(1)}) for (int i = 0; i < ${DOORS}; i++) { if (i >= doorCount) break; vec2 off = on.xz - doors[i].xy; if (abs(dot(off, doors[i].zw)) < ${DOOR.half.toFixed(1)} && dot(off, off) < 90.) discard; }
      if (k > 1.5) { c = edge; a = 1.; }
      else if (k > .5) a = lines(vec2(v.x + v.y, v.x - v.y) * .7071, strand * .8) * sides;
      else a = lines(v, strand) * veil * (.84 + .32 * light);
      // Where the net turns its edge to the eye its strands would crowd into a tangle: there it thins away.
      if (k < 1.5) a *= smoothstep(.04, .34, abs(normalize(cross(dFdx(eye), dFdy(eye))).z));
      if (ghost > 0.) { c = mix(c, vec3(.35, .85, 1.), .55); a = min(1., a * 1.2) ; }
      if (a < .02) discard;
      gl_FragColor = vec4(c, a);
    }`,
  transparent: true, depthWrite: false, side: DoubleSide,
})

export interface NetDrawn { readonly root: Group; readonly shape: NetShape; time(seconds: number): void; /** The shade it lays on the ground, for the view from above. */ shades(on: boolean): void; dispose(): void }

/** The net, its ropes, its sides and its shade, in the metres its pins are given in. `ghost`: as it would hang, before the click; `doors`: where its sides are cut open for a walk (doors.ts). */
export function drawNet(pins: readonly Pin[], ink: NetInk, ghost = false, doors: readonly NetDoor[] = []): NetDrawn | null {
  const shape = hang(pins)
  if (!shape) return null
  const pos: number[] = [], at: number[] = [], kind: number[] = []
  const point = (x: number, y: number, z: number, u: number, v: number, k: number, free: number): void => { pos.push(x, y, z); at.push(u, v); kind.push(k, free) }
  for (const i of shape.mesh) { const p = shape.knots[i]!; point(p.x, p.y, p.z, p.x, p.z, 0, p.free) }
  // The ropes round it, and from its inner masts to nothing: the web itself holds those.
  const rope = (a: readonly number[], b: readonly number[], fa: number, fb: number, w: number): void => {
    for (const [dx, dy, dz] of [[w * 0.7, 0, -w * 0.7], [0, w, 0]] as const) {
      const q = (p: readonly number[], s: number, f: number): void => point(p[0]! + dx * s, p[1]! + dy * s, p[2]! + dz * s, 0, 0, 2, f)
      q(a, -1, fa); q(a, 1, fa); q(b, 1, fb); q(a, -1, fa); q(b, 1, fb); q(b, -1, fb)
    }
  }
  shape.outline.forEach((a, i) => {
    const b = shape.outline[(i + 1) % shape.outline.length]!, l = Math.hypot(b.x - a.x, b.z - a.z), n = Math.max(3, Math.round(l / 9))
    const free = (t: number): number => 0.45 * 4 * t * (1 - t)
    const p = (t: number): readonly number[] => [a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t - 4 * sagOf(l) * t * (1 - t), a.z + (b.z - a.z) * t]
    for (let j = 0; j < n; j++) {
      const t0 = j / n, t1 = (j + 1) / n, p0 = p(t0), p1 = p(t1)
      rope(p0, p1, free(t0), free(t1), 0.75)
      if (ghost) continue
      // Its side, let down to the ground a little way out.
      const out = [(b.z - a.z) / l, -(b.x - a.x) / l] as const, foot = 3
      const g0 = [p0[0]! + out[0] * foot, 0.3, p0[2]! + out[1] * foot], g1 = [p1[0]! + out[0] * foot, 0.3, p1[2]! + out[1] * foot]
      const s0 = l * t0, s1 = l * t1
      point(p0[0]!, p0[1]!, p0[2]!, s0, p0[1]!, 1, free(t0)); point(p1[0]!, p1[1]!, p1[2]!, s1, p1[1]!, 1, free(t1)); point(g1[0]!, 0.3, g1[2]!, s1, 0, 1, 0)
      point(p0[0]!, p0[1]!, p0[2]!, s0, p0[1]!, 1, free(t0)); point(g1[0]!, 0.3, g1[2]!, s1, 0, 1, 0); point(g0[0]!, 0.3, g0[2]!, s0, 0, 1, 0)
    }
  })
  const g = new BufferGeometry()
  g.setAttribute('position', new Float32BufferAttribute(pos, 3))
  g.setAttribute('at', new Float32BufferAttribute(at, 2))
  g.setAttribute('kind', new Float32BufferAttribute(kind, 2))
  const material = shader(ink)
  material.uniforms.ghost!.value = ghost ? 1 : 0
  const cuts = doors.slice(0, DOORS)
  material.uniforms.doorCount!.value = cuts.length
  cuts.forEach((d, i) => (material.uniforms.doors!.value as Vector4[])[i]!.set(d.x, d.z, d.along[0], d.along[1]))
  const web = new Mesh(g, material)
  web.name = 'the net'
  // Its web hangs over whoever walks there; its sides stop him, but where they are cut open (game/areas/footing.ts).
  web.userData.stops = ghost ? new Float32Array() : sideWalls(pins, cuts)
  web.frustumCulled = false
  web.renderOrder = 5
  const root = new Group()
  root.add(web)
  let shade: Mesh<ShapeGeometry, ShaderMaterial> | null = null
  if (!ghost) {
    const s = new Shape()
    shape.outline.forEach((p, i) => (i ? s.lineTo(p.x, -p.z) : s.moveTo(p.x, -p.z)))
    const flat = new ShapeGeometry(s)
    shade = new Mesh(flat, new ShaderMaterial({
      uniforms: { ink: { value: shown(ink.shade) }, dark: { value: ink.dark }, gap: { value: ink.gap } },
      vertexShader: 'varying vec2 v; void main() { v = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: `varying vec2 v; uniform vec3 ink; uniform float dark, gap;
        void main() {
          vec2 q = v / gap, w = fwidth(q);
          vec2 d = abs(fract(q) - .5);
          float strand = max(smoothstep(.5 - .07 - w.x, .5 - .07, d.x), smoothstep(.5 - .07 - w.y, .5 - .07, d.y));
          gl_FragColor = vec4(ink, dark + .13 * strand * (1. - smoothstep(.1, .3, max(w.x, w.y))));
        }`,
      transparent: true, depthWrite: false, side: DoubleSide,
    }))
    shade.rotation.x = -Math.PI / 2
    shade.position.y = 1.35
    shade.renderOrder = 2.5
    root.add(shade)
  }
  return {
    root, shape,
    time(t) { material.uniforms.time!.value = t },
    // It is a sheet laid over the banks, at a man's chest: from above it is shade, and from under the net it was a pane of glass (2026-12-27).
    shades(on) { if (shade) shade.visible = on },
    dispose() { root.removeFromParent(); g.dispose(); material.dispose(); shade?.geometry.dispose(); shade?.material.dispose() },
  }
}
