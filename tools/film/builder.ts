// One move of the builder by the film's hand: node tools/film/builder.ts next [n] | '<action json>'
// `next` makes the move the game's own advisor names; an action makes that one. Every move is a real press on the page.
import { advice } from '../../src/core/frontback/players.ts'
import { TURNS, cellOf, sideOf, xOf, yOf } from '../../src/core/frontback/park.ts'
import { partId } from '../../src/core/frontback/view.ts'
import { ICE_AGE } from '../../src/core/data/frontBack.ts'
import { FB_VIEW } from '../../src/core/data/fbLook.ts'

const PORT = process.env.FP ?? '47990'
const send = async (list: object[]): Promise<string> => {
  const text = await (await fetch(`http://127.0.0.1:${PORT}/`, { method: 'POST', body: JSON.stringify(list) })).text()
  if (text.includes('ERROR')) throw new Error(text)
  return text
}
const read = async (js: string): Promise<any> => { const t = await send([{ do: 'state', js }]); return JSON.parse(t.split('\n')[0]!.replace('state: ', '') || 'null') }
/** The park as the rules hold it: its typed arrays, which JSON loses, carried by name. */
const readPark = async (): Promise<any> => JSON.parse(JSON.stringify(await read(`JSON.parse(JSON.stringify(window.__fb.park(),(k,v)=>ArrayBuffer.isView(v)?{__a:v.constructor.name,v:Array.from(v)}:v))`)), (_, v) => (v && v.__a ? (globalThis as any)[v.__a].from(v.v) : v))
const place = (sel: string): Promise<{ x: number; y: number } | null> => read(`(()=>{const e=[...document.querySelectorAll(${JSON.stringify(sel)})].find(b=>b.offsetParent!==null||b.getClientRects().length);if(!e)return null;const r=e.getBoundingClientRect();return {x:Math.round(r.x+r.width*0.5),y:Math.round(r.y+r.height*0.55)}})()`)
async function press(sel: string): Promise<void> {
  const p = await place(sel)
  if (!p) throw new Error(`no button ${sel}`)
  await send([{ do: 'click', ...p }])
}
const GLIDE = Math.ceil((FB_VIEW.glideSeconds + 0.2) * 30)
/** Where a cell is on the page, bringing it into view first by the arrow keys or the wheel. */
async function spot(cell: number): Promise<{ x: number; y: number }> {
  for (let i = 0; i < 14; i++) {
    const at = await read(`(()=>{const a=window.__fb.screenAt(${cell});if(!a)return null;const e=document.elementFromPoint(a.x,a.y);return {x:a.x,y:a.y,on:e?e.tagName:''}})()`)
    if (at && at.on === 'CANVAS' && at.x > 60 && at.y > 60 && at.x < 1220 && at.y < 640) return { x: Math.round(at.x), y: Math.round(at.y) }
    if (!at || i >= 6) { await send([{ do: 'wheel', dy: 120, ticks: 1 }, { do: 'wait', ticks: 10 }]); continue }
    const k = [...(at.x <= 200 ? ['ArrowLeft'] : at.x >= 1080 ? ['ArrowRight'] : []), ...(at.y <= 200 ? ['ArrowUp'] : at.y >= 520 ? ['ArrowDown'] : [])]
    await send([{ do: 'keys', k: k.length ? k : ['ArrowDown'] }, { do: 'wait', ticks: 7 }, { do: 'keys', k: [] }, { do: 'wait', ticks: 4 }])
  }
  throw new Error('the cell stays off the view')
}
/** A place to press on a pen or a building that no sign covers, nearest its middle; panned to when none is in view. */
async function onIt(corner: number, side: number): Promise<{ x: number; y: number }> {
  const cells = Array.from({ length: side * side }, (_, i) => [i % side, Math.floor(i / side)] as const).sort((a, b) => Math.hypot(a[0] - (side - 1) / 2, a[1] - (side - 1) / 2) - Math.hypot(b[0] - (side - 1) / 2, b[1] - (side - 1) / 2)).map(([x, y]) => cellOf(xOf(corner) + x, yOf(corner) + y))
  for (let i = 0; i < 10; i++) {
    const r = await read(`(()=>{let last=null;for(const c of ${JSON.stringify(cells)}){const a=window.__fb.screenAt(c);if(!a)continue;last??=a;const e=document.elementFromPoint(a.x,a.y);if(e&&e.tagName==='CANVAS'&&a.x>60&&a.y>70&&a.x<1220&&a.y<650)return {x:Math.round(a.x),y:Math.round(a.y),ok:true}}return last})()`)
    if (r?.ok) return r
    const k = [...(r.x <= 260 ? ['ArrowLeft'] : r.x >= 1000 ? ['ArrowRight'] : []), ...(r.y <= 200 ? ['ArrowUp'] : r.y >= 520 ? ['ArrowDown'] : [])]
    await send([{ do: 'keys', k: k.length ? k : ['ArrowUp'] }, { do: 'wait', ticks: 7 }, { do: 'keys', k: [] }, { do: 'wait', ticks: 4 }])
  }
  throw new Error('no free place on it in view')
}
async function put(corner: number, side: number, turn: string): Promise<void> {
  for (let i = 0; i < 4 && (await read('window.__fb.hand().turn')) !== turn; i++) await send([{ do: 'key', k: 'r' }, { do: 'wait', ticks: 5 }])
  const half = side >> 1
  const at = await spot(cellOf(xOf(corner) + half, yOf(corner) + half))
  await send([{ do: 'move', ...at }, { do: 'wait', ticks: 8 }])
  const hand = await read('window.__fb.hand()')
  if (hand.corner !== corner) throw new Error(`the hand is at ${hand.corner}, not ${corner}: ${JSON.stringify(hand)}`)
  await send([{ do: 'click' }, { do: 'wait', ticks: 12 }])
}
export async function doAction(a: any): Promise<void> {
  const park = await readPark()
  switch (a.type) {
    case 'pen': case 'building': {
      const part = a.type === 'pen' ? { type: 'pen', species: a.species, fence: a.fence } : { type: 'building', kind: a.kind }
      const sel = `button[data-action="hold"][data-id="${partId(part as never)}"]`
      const holds = await read(`(()=>{const b=document.querySelector(${JSON.stringify(sel)});return b?b.getAttribute('aria-pressed')==='true'||b.classList.contains('held')||b.classList.contains('on'):null})()`)
      if (!holds) { await press(sel); await send([{ do: 'wait', ticks: GLIDE }]) }
      await put(a.corner, a.type === 'pen' ? sideOf(a.species) : 2, a.turn)
      if (a.type === 'building') await send([{ do: 'key', k: 'Escape' }, { do: 'wait', ticks: 4 }])
      return
    }
    case 'move': {
      const pen = park.pens.find((p: any) => p.id === a.id), b = park.buildings.find((x: any) => x.id === a.id)
      const side = pen ? sideOf(pen.species) : 2, from = (pen ?? b).corner
      const at = await onIt(from, side)
      await send([{ do: 'click', ...at }, { do: 'wait', ticks: 14 }])
      await press(`button[data-action="move"][data-id="${a.id}"]`)
      await send([{ do: 'wait', ticks: 4 }])
      if ((await read('window.__fb.park().pens.length')) && (await place(`button[data-action="move"][data-id="${a.id}"]`))) await press(`button[data-action="move"][data-id="${a.id}"]`)
      await send([{ do: 'wait', ticks: GLIDE }])
      return put(a.corner, side, a.turn)
    }
    case 'land': await press('button[data-action="buy"]'); await send([{ do: 'wait', ticks: 30 }]); return
    case 'tower': case 'certify': {
      const o = park.pens.find((p: any) => p.id === a.id) ?? park.buildings.find((x: any) => x.id === a.id)
      const side = o.species ? sideOf(o.species) : 2
      const at = await onIt(o.corner, side)
      await send([{ do: 'click', ...at }, { do: 'wait', ticks: 16 }])
      await press(`button[data-action="${a.type}"][data-id="${a.id}"]`)
      await send([{ do: 'wait', ticks: 12 }])
      if (a.type === 'certify') await press(`button[data-action="certify"][data-id="${a.id}"]`)
      await send([{ do: 'wait', ticks: 14 }, { do: 'key', k: 'Escape' }, { do: 'wait', ticks: 4 }])
      return
    }
    case 'stake': {
      const n = park.plots.length
      await press('button[data-action="stake"]'); await send([{ do: 'wait', ticks: GLIDE }])
      return put(a.corner, ICE_AGE.parts[n]!, await read('window.__fb.hand().turn'))
    }
  }
  throw new Error(`no hand for ${a.type}`)
}
export { put, read, readPark, send, press, place, spot }
if (import.meta.main) {
  const [what = 'next', count = '1'] = process.argv.slice(2)
  if (what !== 'next') { await doAction(JSON.parse(what)); console.log('did it') }
  else for (let i = 0; i < Number(count); i++) {
    const phase = await read('window.__fb?window.__fb.phase():"gone"')
    if (phase !== 'build') { console.log(`phase ${phase}`); break }
    const a: any = advice(await readPark()).click
    if (!a) { console.log('the advisor has nothing left: run the day'); break }
    await doAction(a)
    console.log(JSON.stringify({ ...a, at: a.corner !== undefined ? [xOf(a.corner), yOf(a.corner)] : undefined }))
  }
  console.log(await send([{ do: 'shot' }]))
}
