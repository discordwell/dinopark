// The prover's hand in the land world (src/contract/land.ts), on tools/proof/hand.ts in step mode with HAND_CHECK=1, both on
// one machine: node tools/proof/land-walk.ts <port> <out dir> <commands...>
//
// It steers by the page's own place and facing (op=player), so it is a scripted hand and not a cold player; every op it
// sends is kept in <out dir>/steps.txt, one a line, as boat-play.sh keeps a player's, so the run can be played again.
//   start               clicks the view and plays the checkpoint's scene to its end
//   go x,z x,z ... c r  walks straight from point to point; c crouches from here on (and again: stands), r runs likewise
//   face deg  pitch px  wait s  crouch s  hold key s  press key  shot name
//   until s x0,z0,x1,z1  waits, crouched, up to s seconds until no hunter stands in the box (op=played, the scripted hand's eyes)
//   pass s x0,z0,x1,z1   waits so until one has stood in the box and gone out of it
//   who                 says where the player stands and what is within 40 m
import { appendFileSync, copyFileSync, mkdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'

const [port, out, ...cmds] = process.argv.slice(2) as [string, string, ...string[]]
mkdirSync(out, { recursive: true })
const steps = join(out, 'steps.txt')
const op = async (q: string): Promise<string> => {
  const r = await (await fetch(`http://localhost:${port}/?${q}`)).text()
  if (!q.startsWith('op=player') && !q.startsWith('op=played')) appendFileSync(steps, `${q}\n`)
  return r
}
const log = (line: string): void => {
  console.log(line)
  appendFileSync(join(out, 'log.txt'), `${line}\n`)
}
interface At { readonly x: number; readonly z: number; readonly yaw: number; readonly tick: number }
const at = async (): Promise<At | null> => {
  const m = (await op('op=player')).trim().split(' ')
  return m.length === 5 ? { x: Number(m[0]), z: Number(m[1]), yaw: Number(m[2]), tick: Number(m[4]) } : null
}
type Row = { readonly t: number; readonly p: readonly number[]; readonly hits: number; readonly lost: number; readonly rounds: number; readonly a: readonly (readonly (string | number)[])[] }
const record = async (): Promise<Row> => {
  const file = (await op('op=played')).trim()
  const rows = (JSON.parse(readFileSync(file, 'utf8')) as { rows: Row[] }).rows
  return rows[rows.length - 1]!
}
const wrap = (a: number): number => Math.atan2(Math.sin(a), Math.cos(a))
/** Radians a pixel of mouse travel turns. */
const PX = 0.0025
const turn = (yaw: number, want: number): number => Math.round(-wrap(want - yaw) / PX)
let shots = 0
let last = ''
const step = async (q: string, label = ''): Promise<string[]> => {
  const lines = (await op(`op=step&${q}`)).trim().split('\n')
  last = lines[1] ?? ''
  if (last.endsWith('.jpg')) copyFileSync(last, join(out, `${String(++shots).padStart(3, '0')}${label ? `-${label}` : ''}.jpg`))
  return lines.slice(3).filter((l) => l !== '' && !/heard nothing|at you/.test(l)).map((l) => l.replace(/^\+/, ''))
}
const say = (what: string, p: At | null, heard: readonly string[]): void => {
  if (heard.length > 0) log(`  ${String(shots).padStart(3, '0')} ${what} (${p?.x.toFixed(0)},${p?.z.toFixed(0)}) ${heard.slice(0, 3).join('; ')}`)
}

const POINT = /^(-?[\d.]+,-?[\d.]+|c|r)$/
let crouch = false
let run = false
for (let i = 0; i < cmds.length; i++) {
  const c = cmds[i]!
  if (c === 'start') {
    await op('op=click&x=640&y=400')
    for (let k = 0; k < 9; k++) await step('ms=3000')
    log(`start: ${JSON.stringify(await at())}`)
  } else if (c === 'go' || POINT.test(c)) {
    if (c !== 'go') i--
    while (cmds[i + 1] !== undefined && POINT.test(cmds[i + 1]!)) {
      const q = cmds[++i]!
      if (q === 'c') { crouch = !crouch; continue }
      if (q === 'r') { run = !run; continue }
      const [x, z] = q.split(',').map(Number) as [number, number]
      let stuck = 0
      let before = Infinity
      for (let k = 0; k < 90; k++) {
        const p = await at()
        if (p === null) {
          log(`THE NIGHT IS OVER at ${q}`)
          log(await op('op=text'))
          await step('ticks=30', 'ending')
          process.exit(0)
        }
        const d = Math.hypot(x - p.x, z - p.z)
        if (d < 0.8) break
        stuck = d > before - 0.1 ? stuck + 1 : 0
        if (stuck >= 5) { log(`STUCK toward ${q} at ${p.x.toFixed(1)},${p.z.toFixed(1)}`); break }
        before = d
        const dx = turn(p.yaw, Math.atan2(-(x - p.x), -(z - p.z)))
        const pace = run ? 5 : crouch ? 1.15 : 2.3
        const ms = Math.round(Math.min(1400, Math.max(270, (d / pace) * 1000 + (Math.abs(dx) > 150 ? 250 : 0))))
        say('going', p, await step(`ms=${ms}&k=w${crouch ? ',c' : ''}${run ? ',Shift' : ''}&dx=${dx}`))
      }
      log(`at ${q} (${shots})`)
    }
  } else if (c === 'face') {
    const want = (Number(cmds[++i]) * Math.PI) / 180
    for (let k = 0; k < 4; k++) {
      const p = await at()
      if (p === null) break
      const dx = turn(p.yaw, want)
      if (Math.abs(dx) < 5) break
      await step(`ticks=10${crouch ? '&k=c' : ''}&dx=${dx}`)
    }
  } else if (c === 'pitch') await step(`ticks=9${crouch ? '&k=c' : ''}&dy=${cmds[++i]}`)
  else if (c === 'wait' || c === 'crouch') say(c, await at(), await step(`ms=${Math.round(Number(cmds[++i]) * 1000)}${c === 'crouch' || crouch ? '&k=c' : ''}`))
  else if (c === 'hold') { const k = cmds[++i]!; say(`held ${k}`, await at(), await step(`ms=${Math.round(Number(cmds[++i]) * 1000)}&k=${k}${crouch && !k.includes('c') ? ',c' : ''}`)) }
  else if (c === 'press') { const k = cmds[++i]!; await step(`ticks=9&k=${k}`); say(`pressed ${k}`, await at(), await step('ticks=9')) }
  else if (c === 'shot') await step('ticks=1', cmds[++i])
  else if (c === 'until' || c === 'pass') {
    let came = c === 'until'
    const most = Number(cmds[++i])
    const [x0, z0, x1, z1] = cmds[++i]!.split(',').map(Number) as [number, number, number, number]
    let waited = 0
    for (; waited < most; waited += 2) {
      const r = await record()
      const there = r.a.some((a) => a[4] !== 'dead' && Number(a[1]) >= 0 && Number(a[2]) > x0 && Number(a[2]) < x1 && Number(a[3]) > z0 && Number(a[3]) < z1)
      if (!there && came) break
      came ||= there
      say('watching', await at(), await step('ms=2000&k=c'))
    }
    log(`waited ${waited} s (${shots})`)
  } else if (c === 'who') {
    const r = await record()
    const [x, z, yaw] = r.p as [number, number, number]
    log(`t${r.t} (${x.toFixed(1)},${z.toFixed(1)}) hits ${r.hits} lost ${r.lost} rounds ${r.rounds}: ${r.a.filter((a) => a[4] !== 'dead').map((a) => ({ a, d: Math.hypot(Number(a[2]) - x, Number(a[3]) - z), b: (wrap(Math.atan2(-(Number(a[2]) - x), -(Number(a[3]) - z)) - yaw) * 180) / Math.PI })).filter((n) => n.d < 40).map((n) => `#${n.a[0]} ${n.d.toFixed(0)}m ${Math.abs(n.b).toFixed(0)}${n.b > 0 ? 'L' : 'R'} ${n.a[4]} ${n.a[7]}`).join(' | ')}`)
  } else log(`? ${c}`)
}
log(`done: ${JSON.stringify(await at())}`)
