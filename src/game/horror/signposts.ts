/**
 * The park's signposts on the night's land (src/core/view/signposts.ts, 2026-12-23): a post in a stone foot, and boards cut to a point,
 * each turned to the place it names, lettered on both sides in the printed map's own letters. The paint is pale and the letters are
 * dark, for your own light finds a pale thing first. Nothing lights them but that and the lamps.
 * The boards with the pens' names along their fences (src/core/view/penSigns.ts) are of the same paint and letters, hung square to the fence, so that they are read
 * by whoever comes along it. All of a park's are one mesh and one sheet of names: one more call to draw, however many stand.
 */
import * as T from 'three'
import { lookStock } from '../../assets/looks/brochure/index.ts'
import type { PenSignView, SignpostView } from '../../contract/view.ts'
import { wetGLSL } from './wetSkin.ts'

/** Metres: the letters' height, a board's own and the step from one to the next, the longest line of letters, the pale before and after it, the point; the post. */
const BOARD = { letters: 0.26, high: 0.44, step: 0.5, top: 2.62, longest: 2.1, margin: 0.13, point: 0.26, thick: 0.05 } as const
const POST = { half: 0.065, over: 0.2, foot: [0.62, 0.17, 0.3] } as const
/** A pen's board: its middle over the walk, or on the fence; its height, the name's letters and the kind's under it with the middle of each line, the longest line, the pale round them. */
const HUNG = { middle: 2.36, flat: 1.72, high: 0.6, name: { letters: 0.25, at: 0.095 }, kind: { letters: 0.135, at: -0.165 }, alone: 0, longest: 1.5, margin: 0.12, thick: 0.04, arm: 0.12 } as const
const INK = { board: [0.86, 0.8, 0.62], /** Hung square to whoever comes: older paint, or it would give back more than a post's boards do. */ hung: [0.6, 0.56, 0.44], edge: [0.42, 0.33, 0.2], post: [0.3, 0.24, 0.17], stone: [0.42, 0.41, 0.37], cap: [0.62, 0.2, 0.13] } as const
const FACE = 'Dinopark Name'
/** One line of the sheet of names, pixels. */
const LINE = 80

type V = readonly [number, number, number]

/** Every name once, a line each, white on black; where each lies, and its width beside its letters' height. */
function sheetOf(names: readonly string[]): { readonly canvas: HTMLCanvasElement; readonly lines: ReadonlyMap<string, { readonly v0: number; readonly v1: number; readonly u1: number; readonly wide: number }> } {
  const canvas = document.createElement('canvas')
  canvas.width = 1024
  canvas.height = LINE * (names.length + 1)
  const c = canvas.getContext('2d')!
  c.fillStyle = '#000'
  c.fillRect(0, 0, canvas.width, canvas.height)
  c.fillStyle = '#fff'
  c.font = `${LINE - 10}px "${FACE}", "Arial Black", Arial, sans-serif`
  c.letterSpacing = '3px'
  c.textBaseline = 'alphabetic'
  const up = c.measureText('H').actualBoundingBoxAscent
  const lines = new Map<string, { v0: number; v1: number; u1: number; wide: number }>()
  names.forEach((name, i) => {
    const wide = Math.min(canvas.width - 4, c.measureText(name).width)
    const foot = LINE * i + (LINE + up) / 2
    c.fillText(name, 2, foot, canvas.width - 4)
    lines.set(name, { v0: 1 - (foot + 3) / canvas.height, v1: 1 - (foot - up - 3) / canvas.height, u1: (wide + 4) / canvas.width, wide: wide / up })
  })
  return { canvas, lines }
}

export function signposts(posts: readonly SignpostView[], pens: readonly PenSignView[] = []): { readonly object: T.Object3D; dispose(): void } {
  const object = new T.Group()
  object.name = 'signposts'
  let gone = false
  const made: { dispose(): void }[] = []
  const build = (): void => {
    if (gone) return
    const said = (text: string): string => text.toUpperCase()
    const { canvas, lines } = sheetOf([...new Set([...posts.flatMap((p) => p.boards.map((b) => b.text)), ...pens.flatMap((p) => [p.name, ...(p.kind === null ? [] : [p.kind])])].map(said))])
    // A line kept empty at the sheet's foot: what has no letters on it reads there.
    const bare: readonly [number, number] = [0.99, (LINE * 0.5) / canvas.height]
    const [position, normal, uv, ink]: number[][] = [[], [], [], []]
    const tri = (at: readonly [V, V, V], n: V, colour: V, st: readonly (readonly [number, number])[] = [bare, bare, bare]): void => at.forEach((p, i) => {
      position!.push(...p)
      normal!.push(...n)
      ink!.push(...colour)
      uv!.push(...st[i]!)
    })
    const quad = (a: V, b: V, c: V, d: V, n: V, colour: V, st: readonly [readonly [number, number], readonly [number, number], readonly [number, number], readonly [number, number]] = [bare, bare, bare, bare]): void => {
      tri([a, b, c], n, colour, [st[0], st[1], st[2]])
      tri([a, c, d], n, colour, [st[0], st[2], st[3]])
    }
    /** An upright box: half its length along `x`, half its depth, from `y0` to `y1`. */
    const block = ({ at }: Pick<SignpostView, 'at'>, x: V, long: number, deep: number, y0: number, y1: number, colour: V): void => {
      const z: V = [-x[2], 0, x[0]]
      const p = (s: number, t: number, y: number): V => [at.x + x[0] * long * s + z[0] * deep * t, at.y + y, at.z + x[2] * long * s + z[2] * deep * t]
      for (const [s0, t0, s1, t1, n] of [[-1, 1, 1, 1, z], [1, -1, -1, -1, [-z[0], 0, -z[2]]], [1, 1, 1, -1, x], [-1, -1, -1, 1, [-x[0], 0, -x[2]]]] as const) quad(p(s0, t0, y0), p(s1, t1, y0), p(s1, t1, y1), p(s0, t0, y1), n as V, colour)
      quad(p(-1, 1, y1), p(1, 1, y1), p(1, -1, y1), p(-1, -1, y1), [0, 1, 0], colour)
    }
    for (const post of posts) {
      const along: V = [Math.cos(post.facing), 0, -Math.sin(post.facing)]
      const top = BOARD.top + BOARD.high / 2 + POST.over
      block(post, along, POST.foot[0], POST.foot[1], -0.25, POST.foot[2], INK.stone)
      block(post, along, POST.half, POST.half, 0, top, INK.post)
      block(post, along, POST.half * 1.5, POST.half * 1.5, top - 0.02, top + 0.07, INK.cap)
      post.boards.forEach((board, k) => {
        const line = lines.get(said(board.text))!
        const words = Math.min(BOARD.longest, line.wide * BOARD.letters)
        const [from, to] = [POST.half + BOARD.margin, POST.half + BOARD.margin + words]
        const [end, tip] = [to + BOARD.margin * 0.6, to + BOARD.margin * 0.6 + BOARD.point]
        const [y, h, t] = [post.at.y + BOARD.top - k * BOARD.step, BOARD.high / 2, BOARD.thick / 2]
        // The way it points, and out of its two faces.
        const d: V = [Math.sin(board.to), 0, Math.cos(board.to)]
        for (const s of [1, -1]) {
          const n: V = [-d[2] * s, 0, d[0] * s]
          const p = (u: number, v: number): V => [post.at.x + d[0] * u + n[0] * t, y + v, post.at.z + d[2] * u + n[2] * t]
          // Read from this side the board runs to the right (1) or to the left (-1).
          const letters = h * 0.5 * (BOARD.letters / 0.26) * 1.18
          const [a, b] = s > 0 ? [0, line.u1] : [line.u1, 0]
          quad(p(0, -h), p(end, -h), p(end, -letters), p(0, -letters), n, INK.board)
          quad(p(0, letters), p(end, letters), p(end, h), p(0, h), n, INK.board)
          quad(p(0, -letters), p(from, -letters), p(from, letters), p(0, letters), n, INK.board)
          quad(p(to, -letters), p(end, -letters), p(end, letters), p(to, letters), n, INK.board)
          quad(p(from, -letters), p(to, -letters), p(to, letters), p(from, letters), n, INK.board, [[a, line.v0], [b, line.v0], [b, line.v1], [a, line.v1]])
          tri([p(end, -h), p(tip, 0), p(end, h)], n, INK.board)
        }
        const e = (u: number, v: number, o: number): V => [post.at.x + d[0] * u - d[2] * t * o, y + v, post.at.z + d[2] * u + d[0] * t * o]
        quad(e(0, h, 1), e(end, h, 1), e(end, h, -1), e(0, h, -1), [0, 1, 0], INK.edge)
        quad(e(0, -h, -1), e(end, -h, -1), e(end, -h, 1), e(0, -h, 1), [0, -1, 0], INK.edge)
        for (const v of [h, -h]) quad(e(end, v, 1), e(tip, 0, 1), e(tip, 0, -1), e(end, v, -1), [d[0] * 0.7, Math.sign(v) * 0.7, d[2] * 0.7], INK.edge)
      })
    }
    for (const pen of pens) {
      const away: V = [Math.sin(pen.out), 0, Math.cos(pen.out)]
      const d: V = pen.flat ? [away[2], 0, -away[0]] : away
      const rows = (pen.kind === null ? [{ text: pen.name, letters: HUNG.name.letters, at: HUNG.alone }] : [{ text: pen.name, ...HUNG.name }, { text: pen.kind, ...HUNG.kind }])
        .map((r) => ({ ...r, line: lines.get(said(r.text))! })).map((r) => ({ ...r, words: Math.min(HUNG.longest, r.line.wide * r.letters) }))
      const wide = Math.max(...rows.map((r) => r.words)) + HUNG.margin * 2
      const middle = pen.flat ? HUNG.flat : HUNG.middle
      const [y, h] = [pen.at.y + middle, HUNG.high / 2]
      // Along it from here: the arm's end, or on the fence its own near edge.
      const from = pen.flat ? -wide / 2 : pen.from + HUNG.arm
      const foot = pen.flat ? { x: pen.at.x + away[0] * (pen.from + 0.09), z: pen.at.z + away[2] * (pen.from + 0.09) } : pen.at
      const out = (u: number): Pick<SignpostView, 'at'> => ({ at: { x: foot.x + d[0] * u, y: 0, z: foot.z + d[2] * u } })
      if (pen.post) block(pen, d, 0.05, 0.05, -0.3, middle + h + (pen.flat ? 0.05 : 0.2), INK.post)
      if (!pen.flat) {
        const [a0, a1] = [pen.post ? 0 : pen.from - 0.3, from + wide]
        block(out((a0 + a1) / 2), d, (a1 - a0) / 2, 0.028, y + h + 0.06, y + h + 0.115, INK.post)
        for (const u of [from + 0.12, from + wide - 0.12]) block(out(u), d, 0.014, 0.014, y + h - 0.01, y + h + 0.07, INK.post)
      }
      block(out(from + wide / 2), d, wide / 2, HUNG.thick / 2, y - h, y + h, INK.hung)
      for (const s of [1, -1]) {
        const n: V = [-d[2] * s, 0, d[0] * s]
        const t = HUNG.thick / 2 + 0.006
        const p = (u: number, v: number): V => [foot.x + d[0] * u + n[0] * t, y + v, foot.z + d[2] * u + n[2] * t]
        for (const { line, words, letters, at } of rows) {
          const [u0, u1, v] = [from + (wide - words) / 2, from + (wide + words) / 2, letters * 0.59]
          const [a, b] = s > 0 ? [0, line.u1] : [line.u1, 0]
          quad(p(u0, at - v), p(u1, at - v), p(u1, at + v), p(u0, at + v), n, INK.hung, [[a, line.v0], [b, line.v0], [b, line.v1], [a, line.v1]])
        }
      }
    }
    const geometry = new T.BufferGeometry()
    for (const [name, from, size] of [['position', position, 3], ['normal', normal, 3], ['ink', ink, 3], ['uv', uv, 2]] as const) geometry.setAttribute(name, new T.Float32BufferAttribute(from!, size))
    const names = new T.CanvasTexture(canvas)
    names.colorSpace = T.NoColorSpace
    names.minFilter = T.LinearMipmapLinearFilter
    const material = new T.ShaderMaterial({
      side: T.DoubleSide,
      uniforms: { ...lookStock('breach').lightUniforms, names: { value: names } },
      vertexShader: `
        attribute vec3 ink; varying vec3 world, norm, paint; varying vec2 at;
        void main() { vec4 w=modelMatrix*vec4(position,1.); world=w.xyz; norm=normal; paint=ink; at=uv; gl_Position=projectionMatrix*viewMatrix*w; }`,
      fragmentShader: `
        ${wetGLSL}
        uniform sampler2D names; varying vec3 world, norm, paint; varying vec2 at;
        void main() {
          vec3 ray=world-cameraPosition; float r=length(ray); if(r>=dp.fog.far) discard;
          vec3 eye=ray/r, n=normalize(norm), c, glow, bounce; vec2 spot; float colour, light, torch;
          // The letters a little bolder than drawn, so that a small far one closes up dark and not pale.
          float letter=smoothstep(.12,.55,texture2D(names,at,-1.).r);
          // Weather: the paint gone in runs from the top.
          float run=fract(sin(floor(dot(world.xz,vec2(17.3,23.1)))*91.7)*437.5);
          vec3 base=paint*(.94+.06*run)*(1.-.93*letter);
          // As a painted coat is: within a few steps it is known in the dark for what it is (wetSkin.ts).
          wetHide(base,vec4(base,1.),.3,n,world,eye,r,.5,c,glow,spot,colour,light,bounce,torch);
          // Road paint: it gives the light you carry back to you from farther than anything else does, so that a post is read from its path and not from
          // under it (playtest two-2: "finger posts are black on black until you are under them").
          c+=base*.21*smoothstep(.06,.45,clamp(dot(-eye,n),0.,1.))*(1.-smoothstep(9.,21.,r));
          gl_FragColor=vec4(screen(overAir(c,glow,spot,eye,r,colour),.45),1.);
        }`,
    })
    const mesh = new T.Mesh(geometry, material)
    mesh.name = 'signposts'
    made.push(geometry, names, material)
    object.add(mesh)
  }
  // The map's own type, fetched as the map is: only by a night that has one (src/game/app/plainAddress.test.ts).
  void Promise.all([import('../paper/sheet.ts'), import('../paper/fonts/faces.ts')]).then(([{ loadFaces }, { FONT }]) => loadFaces([{ family: FACE, url: FONT.url('LilitaOne') }])).then(build)
  return {
    object,
    dispose() {
      gone = true
      object.removeFromParent()
      for (const m of made) m.dispose()
    },
  }
}
