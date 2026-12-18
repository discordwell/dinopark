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
  // A shoe came off the verge in the rain. Heel, split sole and a toe
  // dragging a double line of mud back across the same yellow brick.
  cut(c,'#47352966','M22 11l11 3 6 11 3 18 13 16 1 8-6-3-8-12-4 1-8-16-4-2-1-11-6-5Z')
  cut(c,'#34231bba','M22 9l8 2 4 8-10 3-5-6ZM24 25l9-3 2 6-8 3ZM27 33l7-2 8 16 9 12-12-10Z')
  cut(c,'#5e4737aa','M47 6l6 7-1 4 6 7-2 1-7-7ZM39 23l15 14-2 2 12 15-23-22Z')
  const crack = 'M0 93l9-6 5 1 8-9 6-1 4-8 12-5m-22 14 2 6-4 7M112 48l-9 12 1 9-7 6m6-15-7-2-8-11'
  score(c,'#715845',crack,1.6)
  cut(c,'#473e33','M82 16l14 1-4 7-3-4ZM96 81h7l-7 6ZM95 104v8h-9Z')
  // Water well outside the pen. Broken silver lip, green reflected paint.
  cut(c,'#33433dd9','M48 101l5-6 19 1 6-7 6 2 3 7 16 1 6 6-1 4-12 1-6 6-15 1-9-8-19-1-8-4Z')
  score(c,'#acb198','M43 104l12 1 6-3h12m4 7h14l6-3h9M68 98h8l6-4',1.4)
  for (const x of [0,5,10]) {
    c.save()
    c.translate(x,x*.35)
    cut(c,'#282725','M81 78l-1-9-14-35 12 22 6 13Z')
    score(c,'#fceeb9','M84 67L72 46',1)
    c.restore()
  }
}

export function meadow(c: Pen) {
  c.fillStyle='#78984b'
  c.fillRect(0,0,128,128)
  cut(c,'#a3ad58','M0 14l25 2 18 7 30-9 32 3 23-3v33l-24 5-42 1-9-12-23-3-30 9Z')
  cut(c,'#567d42','M0 84l12-8 29-1 17 15 31 4 24-10 15 0v25l-26 3-16-4-24 8-19-4-19-12-24 9Z')
  cut(c,'#c3ad6d','M21 54l17-17 21 3 5-4 23 0 11 8-6 21-19 5-25 9-8-9-16-4Z')
  cut(c,'#e6c782','M30 56l19-10 18 2 12-8 9 8-11 13-26 4-6-5Z')
  for (const [x,y] of [[10,20],[18,63],[58,90],[117,66],[65,30],[110,14],[92,103],[25,110],[47,12],[12,98],[103,57]] as const) {
    c.save()
    c.translate(x,y)
    cut(c,'#3a5a39','M-7 2l7-2 7 1-4 2-6 2ZM0 0l-5-5 4 2 1-5 2 6 4-2-4 5Z')
    cut(c,'#bed468','M0 1l2-6 1 5 5-2-6 4Z')
    c.restore()
  }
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
