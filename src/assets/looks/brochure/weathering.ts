// Three night plates at the stock's 128-pixel resolution. Paths are in
// texels, with the long strokes cut across courses, never per-pixel dirt.
type Pen = CanvasRenderingContext2D
function cut(c: Pen, colour: string, path: string) {
  c.fillStyle = colour
  c.fill(new Path2D(path))
}
function score(c: Pen, colour: string, path: string, width: number) {
  c.strokeStyle = colour
  c.lineWidth = width
  c.stroke(new Path2D(path))
}

export function paving(c: Pen) {
  c.fillStyle = '#453f32'
  c.fillRect(0,0,128,128)
  for (let j=0; j<8; j++) for (let i=-1; i<5; i++) {
    const x = i*32 + j%2*16, y = j*16
    c.fillStyle = '#fff1bd'
    c.fillRect(x,y,30,14)
    c.fillStyle = ['#dbc08b','#ffe2ad','#e9cc98','#e2c38e','#efdaa1'][(j*3+(i+4)%4)%5]!
    c.fillRect(x+1,y+1,29,13)
    c.fillStyle = '#857454'
    c.fillRect(x+1,y+13,29,1)
    c.fillRect(x+29,y+2,1,11)
  }
  const crack = 'M0 93l9-6 5 1 8-9 6-1 4-8 12-5m-22 14 2 6-4 7M112 48l-9 12 1 9-7 6m6-15-7-2-8-11'
  score(c,'#715845',crack,1.6)
  cut(c,'#473e33','M82 16l14 1-4 7-3-4ZM96 81h7l-7 6ZM95 104v8h-9Z')
  // Water well outside the pen. Broken silver lip, green reflected paint.
  cut(c,'#33433dd9','M48 101l5-6 19 1 6-7 6 2 3 7 16 1 6 6-1 4-12 1-6 6-15 1-9-8-19-1-8-4Z')
  score(c,'#acb198','M43 104l12 1 6-3h12m4 7h14l6-3h9M68 98h8l6-4',1.4)
  // Three rakes of a claw, none like another, each in its own box (MARKS): dug toward you, dragged across, and a foot that slipped.
  const rake = (at: readonly (readonly [number, number])[], dark: string, light: string): void => {
    for (const [x, y] of at) {
      c.save()
      c.translate(x, y)
      cut(c, '#282725', dark)
      score(c, '#fceeb9', light, 1)
      c.restore()
    }
  }
  rake([[0,0],[5,1.75],[10,3.5]], 'M81 78l-1-9-14-35 12 22 6 13Z', 'M84 67L72 46')
  rake([[0,0],[-3,7]], 'M60 9l-13 5-11 9 14-5 9-6Z', 'M57 14L44 21')
  rake([[0,0],[6,-3],[11,1],[16,5]], 'M38 55l1-9 5-8-2 10Z', 'M41 50l3-8')
}

/**
 * Where on the night's plates (texels, from the top) the marks lie that are seen to be marks, `box` x, y to x, y, and how far from each the same courses lie bare, `bare`:
 * whole courses, so that a square without the mark is whole. The shader shows each in some squares and no two of them in one (press.ts markedOnce).
 */
export const MARKS = {
  paving: [{ box: [64, 32, 98, 84], bare: [-64, -32] }, { box: [32, 2, 64, 32], bare: [-32, 0] }, { box: [34, 34, 64, 62], bare: [-32, 0] }],
  enamel: [{ box: [31, 48, 60, 69], bare: [64, 0] }, { box: [86, 73, 119, 85], bare: [-64, 0] }],
} as const satisfies Record<string, readonly { readonly box: readonly [number, number, number, number]; readonly bare: readonly [number, number] }[]>

// Integer cuts in the original 128-unit plate. Scan at texel centres and
// write bottom row first for DataTexture. The field survey owns alpha.
export function meadow() {
  const pixels = new Uint8Array(128 * 128 * 4)
  function patch(rgb: number, points: number[], dx = 0, dy = 0) {
    const hits: number[] = []
    const ys = points.filter((_, i) => i % 2)
    const last = Math.min(128, dy + Math.max(...ys))
    for (let row = Math.max(0, dy + Math.min(...ys)); row < last; row++) {
      const y = row + .5 - dy
      hits.length = 0
      for (let i = 0, j = points.length - 2; i < points.length; j = i, i += 2) {
        const a = points[i + 1]!, b = points[j + 1]!
        if ((a > y) === (b > y)) continue
        hits.push(dx + points[i]! + (points[j]! - points[i]!) * (y - a) / (b - a))
      }
      hits.sort((a, b) => a - b)
      for (let i = 0; i < hits.length; i += 2) {
        const right = Math.min(128, hits[i + 1]! - .5)
        for (let x = Math.max(0, Math.ceil(hits[i]! - .5)); x < right; x++) {
          const p = 4 * ((127 - row) * 128 + x)
          pixels[p] = rgb >> 16
          pixels[p + 1] = rgb >> 8
          pixels[p + 2] = rgb
          pixels[p + 3] = 255
        }
      }
    }
  }
  patch(0x78984b, [0,0, 128,0, 128,128, 0,128])
  patch(0xa3ad58, [0,14, 25,16, 43,23, 73,14, 105,17, 128,14, 128,47, 104,52, 62,53, 53,41, 30,38, 0,47])
  patch(0x567d42, [0,84, 12,76, 41,75, 58,90, 89,94, 113,84, 128,84, 128,109, 102,112, 86,108, 62,116, 43,112, 24,100, 0,109])
  patch(0xc3ad6d, [21,54, 38,37, 59,40, 64,36, 87,36, 98,44, 92,65, 73,70, 48,79, 40,70, 24,66])
  patch(0xe6c782, [30,56, 49,46, 67,48, 79,40, 88,48, 77,61, 51,65, 45,60])
  for (const [x,y] of [[10,20],[18,63],[58,90],[117,66],[65,30],[110,14],[92,103],[25,110],[47,12],[12,98],[103,57]] as const) {
    patch(0x3a5a39, [-7,2, 0,0, 7,1, 3,3, -3,5], x, y)
    patch(0x3a5a39, [0,0, -5,-5, -1,-3, 0,-8, 2,-2, 6,-4, 2,1], x, y)
    patch(0xbed468, [0,1, 2,-5, 3,0, 8,-2, 2,2], x, y)
  }
  return pixels
}

// Pack runoff, the Security stencil and a slipping hand into the RGB
// channels of the existing patina. Each gets its own physical scale.
export function enamel(c: Pen) {
  c.fillStyle='#ce0000'
  c.fillRect(0,0,128,128)
  cut(c,'#9c0000','M0 16l19-3 7-4 24 7 18-4 16 1 19 5 25-2v7l-20 3-26-5-8 1-6 19-1-17-4 4-1 19-2-23-25-2-11 4-5 10-1-12-18-1Z')
  cut(c,'#810000','M0 103l27 4 14-9 5 3 36-4 19 6 27 0v15l-9 1-22-4-40 4-23-1-11-5-23 5Z')
  for (const x of [12,76]) {
    c.fillStyle='#730000'
    c.fillRect(x,0,1,128)
    c.fillStyle='#ec0000'
    c.fillRect(x+1,0,1,128)
    for (const y of [19,110]) {
      c.fillStyle='#5d0000'
      c.fillRect(x+4,y,4,4)
      c.fillStyle='#eb0000'
      c.fillRect(x+5,y,2,2)
      cut(c,'#7e0000',`M${x+4} ${y+4}h3l-2 13Z`)
    }
  }
  score(c,'#8b0000','M33 63l14-5 8-1 11-5M40 64l14-4M89 76l10 1 16-8M89 80l13-2',1.4)
  c.globalCompositeOperation='lighter'
  // One lock under a dispatch shield. Short bars and bolted edges
  // distinguish the sealed plate from a door you can use.
  cut(c,'#00ff00','M39 22L64 12 89 22 86 57 64 79 42 57ZM64 19L45 26 48 54 64 70 80 54 83 26Z')
  cut(c,'#00ff00','M64 25l4 13 14 0-11 8 4 13-11-8-11 8 4-13-11-8h14Z')
  cut(c,'#00ff00','M8 26h5v5H8ZM115 26h5v5h-5ZM8 65h5v5H8ZM115 65h5v5h-5ZM7 45h24v5H7ZM97 45h24v5H97Z')
  c.fillStyle='#00ff00'
  c.font='900 19px "DejaVu Sans",sans-serif'
  c.textAlign='center'
  c.fillText('SECURITY',64,100,111)
  for (const x of [8,96]) c.fillRect(x,111,24,4)
  cut(c,'#00ff00','M60 111v-4q4-11 8 0v4h3v10H57v-10ZM62 111h4v-5h-4Z')
  cut(c,'#0000d7','M42 78l-4-29 5-4 5 19 2-43 6-4 2 46 4-54 6-2 1 52 5-42 6 2-3 46 10-29 6 1-10 47-9 10-6 27-2-24-14-6-1 19-4-17-9-10-18-27 6-2Z')
  cut(c,'#000076','M34 88l6 1 4 8-7-2ZM78 96l5-6-3 24ZM24 73l4 1 2 6-5-1Z')
  c.globalCompositeOperation='source-over'
}
