import { random, tau, type Rect } from './ink.ts'

// The broken glass pane is empty by day. These are the drawing limits
// inside it, with gutters left clear at every mip used by the plan.
export const almond: Rect = [3, 814, 160, 100]
export const limeTree: Rect = [169, 814, 148, 100]
export const flame: Rect = [323, 814, 153, 100]
export const fan: Rect = [3, 920, 126, 88]
export const hibiscus: Rect = [135, 920, 112, 88]
export const sandstone: Rect = [253, 920, 119, 88]
export const fern: Rect = [378, 920, 84, 40]
export const shale: Rect = [378, 967, 124, 47]

type Pen = CanvasRenderingContext2D

/** Sky-lit sprays across the top of each bough, dark fans along its
 * underside. Draw the leaves in groups so a small crown has a silhouette
 * even after all the individual leaf marks have been averaged away. */
export function foliage(c: Pen) {
  const r = random(1079)
  function panel([x, y, w, h]: Rect, draw: () => void) {
    c.save()
    c.beginPath()
    c.rect(x, y, w, h)
    c.clip()
    c.translate(x + w / 2, y + h / 2)
    c.scale(w / 160, h / 100)
    draw()
    c.restore()
  }
  function oval(x: number, y: number, w: number, h: number, col: string, angle = 0) {
    c.fillStyle = col
    c.beginPath()
    c.ellipse(x, y, w, h, angle, 0, tau)
    c.fill()
  }
  function blade(x: number, y: number, a: number, l: number, w: number, col: string) {
    c.save()
    c.translate(x, y)
    c.rotate(a)
    c.fillStyle = col
    c.beginPath()
    c.moveTo(0, 0)
    c.quadraticCurveTo(0.4 * l, -w, l, 0)
    c.quadraticCurveTo(0.44 * l, 0.75 * w, 0, 0)
    c.fill()
    c.restore()
  }
  function flowers(x: number, y: number, size: number) {
    oval(x + 1, y + 2, size * 1.3, size, '#cb394e')
    for (let j = 0; j < 5; j++) {
      const a = (j * tau) / 5 + x
      oval(
        x + size * 0.75 * Math.sin(a),
        y + size * 0.54 * Math.cos(a),
        size * 0.67,
        size * 0.58,
        j === 1 ? '#ffc298' : '#ff7d70',
      )
    }
    oval(x, y, size * 0.45, size * 0.32, '#ffef8b')
  }
  function crown(rect: Rect, palette: string[], bloom = false) {
    panel(rect, () => {
      const p = (n: number) => palette[n]!
      oval(0, 4, 56, 33, p(0))
      function bough(x: number, y: number, w: number, k: number) {
        const h = w * (0.49 + 0.19 * r())
        oval(x, y + 3, w, h, p(k))
        for (let i = 0; i < 12; i++) {
          const a = (i * tau) / 12
          const u = x + w * 0.83 * Math.cos(a),
            v = y + h * 0.8 * Math.sin(a)
          oval(u, v, w * (0.2 + r() * 0.19), h * 0.54, p(k), a * 0.14)
          blade(u, v, a + 0.7, 7 + r() * 5, 5, p(k))
        }
        for (let i = 0; i < 16; i++) {
          const a = i * 2.4,
            rho = Math.sqrt(r())
          const u = x + w * (0.78 * rho * Math.cos(a) - 0.1),
            v = y + h * (0.71 * rho * Math.sin(a) - 0.26)
          oval(u, v, w * (0.15 + r() * 0.27), h * 0.4, p(k + 1), -0.21)
          for (let j = -1; j <= 1; j++)
            blade(u, v, 0.8 * j - 1.25 + r() * 0.54, 6 + 6 * r(), 3.1 + 2 * r(), p(k + 1 + (i % 5 === 0 ? 1 : 0)))
        }
        for (let i = 0; i < 10; i++) {
          const u = x + w * (r() - 0.64) * 1.35,
            v = y - h * (0.1 + 0.84 * r())
          const a = r() * 2.6 - 3
          blade(u, v, a, 5 + 4 * r(), 3.2, p(k + 2))
          blade(u, v, a + 0.97, 7, 3.7, p(k + 2))
          if (bloom && i % 3 === 0) flowers(u, v, 2 + r() * 2)
        }
      }
      for (const [x, y, w, k] of [
        [14, 18, 27, 0],
        [-27, 16, 21, 0],
        [43, 9, 20, 0],
        [-47, 4, 18, 0],
        [38, -9, 21, 1],
        [-29, -8, 26, 1],
        [4, 13, 24, 1],
        [2, -21, 24, 2],
      ] as const)
        bough(x + r() * 7 - 4, y + r() * 6 - 3, w, k)
    })
  }
  crown(almond, ['#0b594d', '#117855', '#269852', '#62bd49', '#b4e25c'])
  crown(limeTree, ['#186b4b', '#389841', '#7cba36', '#abdc3e', '#e4f377'])
  crown(flame, ['#8d4042', '#c64a2e', '#f3732e', '#ff9b2c', '#ffdb59'])
  crown(hibiscus, ['#115e50', '#197c51', '#33a24f', '#76c546', '#c4e552'], true)
  panel(fan, () => {
    for (let j = 0; j < 12; j++) {
      const a = j * 2.4,
        x = 64 * Math.sin(a),
        y = 37 * Math.cos(a)
      const green = ['#136e53', '#209449', '#56b438', '#a7d935']
      const k = j < 6 ? 0 : 2
      for (let side = -1; side <= 1; side += 2)
        for (let i = 12; i >= 0; i--) {
          const t = i / 14,
            u = x * t,
            v = y * t - 68 * t * (1 - t)
          const ang = Math.atan2(y - 68 + 136 * t, x)
          blade(
            u,
            v,
            ang + side * 0.77 + 0.09 * r(),
            10 + 9 * Math.sin(t * 3),
            6.8,
            green[k + (side === 1 ? 1 : 0)]!,
          )
        }
      blade(0, 0, Math.atan2(y - 49, x), Math.hypot(x, y - 49) * 0.47, 2.6, '#c3df65')
    }
    oval(0, 0, 5, 4, '#e6b440')
  })
  panel(fern, () => {
    for (let i = 0; i < 17; i++) {
      const a = 2.4 * i,
        x = Math.sin(a) * 65,
        y = Math.cos(a) * 39
      const len = Math.hypot(x, y)
      const angle = Math.atan2(y, x)
      const col = ['#107a52', '#289947', '#80bd32', '#bfd749'][Math.floor(i / 5)]!
      blade(0, 0, angle, len, 19, col)
      blade(0, 0, angle - 0.049, len * 0.88, 4.9, '#abd745')
      for (const s of [-1, 1])
        for (let j = 1; j < 5; j++) blade((x * j) / 6, (y * j) / 6, angle + s * 0.83, 14, 9, col)
    }
  })
  panel(shale, () => {
    function stripe(col: string, d: string) {
      c.fillStyle = col
      c.fill(new Path2D(d))
    }
    stripe('#88494a', 'M-75 11 L-49 -22 L-8 -42 L35 -35 L55 -18 L72 14 L40 37 L-9 44 L-57 35Z')
    stripe('#bb7351', 'M-75 9 L-47 -20 L-3 -32 L46 -27 L65 9 L51 15 L47 26 L8 28 L-12 36 L-44 30Z')
    stripe('#ffc074', 'M-75 9 L-49 -20 L-11 -34 L20 -23 L-5 12 L-20 17 L-25 29 L-41 28Z')
    stripe('#ffe4a4', 'M-55 -14 L-11 -42 L30 -34 L50 -23 L18 -6 L1 -9 L-22 1Z')
    stripe('#93534c', 'M-46 4 L-19 8 L3 0 L-21 13Z M38 -16 L41 4 L58 3 L38 8 L31 27 L33 5Z')
    stripe('#e0975c', 'M0 15 L27 -1 L11 18 L-1 21 L-11 30Z')
    stripe('#fde39f', 'M-55 17 L-32 18 L-13 29 L-30 35 L-54 34Z M30 19 L54 15 L69 24 L48 33Z')
    stripe('#c57d58', 'M-60 24 L-54 34 L-30 35 L-14 31 L-22 43 L-49 42Z M33 24 L48 33 L66 25 L55 36 L32 39Z')
  })
  panel(sandstone, () => {
    const wash = (d: string, col: string) => {
      c.fillStyle = col
      c.fill(new Path2D(d))
    }
    wash('M-71 11 Q-66 -16 -47 -28 Q-8 -48 31 -34 Q56 -30 63 -4 L72 19 Q49 44 -21 40 Q-64 37 -71 11', '#86504b')
    wash('M-70 10 L-57 -17 L-28 -32 L46 -23 L59 -12 L64 18 L35 30 L-21 31 Q-52 25 -70 10', '#c47d58')
    wash('M-69 9 Q-64 -25 -29 -30 L20 -19 L13 22 L-19 28 L-46 18 L-54 7 L-57 14Z', '#ecaa6b')
    wash('M-61 -9 Q-52 -35 -22 -36 Q19 -47 47 -26 L57 -12 L39 -6 L28 -7 L16 2 L-32 0Z', '#ffdb95')
    wash('M-58 -13 Q-42 -36 -8 -36 L-27 -29 L-34 -21 L-38 -24Z', '#fff2c5')
    wash('M-32 0 L16 2 L25 -3 L11 6 L-2 6 L-8 19 L-7 6Z', '#ffd082')
    wash('M29 -7 L42 -9 L33 1 L34 18 L26 21 L30 7 L24 4Z', '#a9634c')
    wash('M-63 12 L-44 18 L-32 26 L-18 27 L-31 31 L-49 25Z', '#d78e5e')
    for (let i = 0; i < 12; i++)
      oval(r() * 62 - 29, r() * 18 - 29, 1 + 3 * r(), 1.2, i % 3 ? '#f4bd77' : '#ffe8b5')
  })
}
