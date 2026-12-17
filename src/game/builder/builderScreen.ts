/**
 * Unit `park-screens`. The builder: the top-down view of the site (src/gfx/rigs/topDown.ts), the
 * palette, placing parts with a ghost, the walk drawn cell by cell, the ratings panel, the
 * regulation overlay, the main button (present the demo, open the park).
 */
import type { BuilderCommand } from '../../contract/builder.ts'
import type { SiteCell, ViewId } from '../../contract/ids.ts'
import type { BuilderCursor, BuilderTool, BuilderView, PaletteEntry } from '../../contract/view.ts'
import { SPECIES } from '../../core/data/species.ts'
import { cellAt, cellCentreWorld, memberId } from '../../core/ids.ts'
import { SPECIES_COLOUR } from '../../core/view/planLook.ts'
import { ghostCommand } from '../../core/view/builderView.ts'
import { IDLE_UI } from '../../core/view/screen.ts'
import type { MountBuilder } from '../screens.ts'
import { createPanel, createTopDownScene, esc, money, mountOverlay, type CellMark, type MarkLine, type TopDownScene } from './topDownScene.ts'

const COLOUR = { ok: 0x4caf50, bad: 0xe53935, covered: 0x3f8f5a, uncovered: 0xff5a36, stop: 0xffd23f, hungry: 0xff3b3b } as const

const centre = (cell: SiteCell, M: number) => {
  const c = cellCentreWorld(cell, M)
  return { x: c.x, z: c.z }
}

const FEAR_BAND = { tooTame: 'too tame', right: 'just right', tooScary: 'too scary' } as const

const ROUND_LABEL = { seed: 'Seed round', seriesA: 'Series A', bridge: 'Bridge round', betweenDays: 'Rebuild between days' } as const

/** Two tools are the same palette entry when they differ only in the member they name. */
function sameEntry(a: BuilderTool, b: BuilderTool): boolean {
  if (a.tool !== b.tool) return false
  switch (a.tool) {
    case 'building':
      return b.tool === 'building' && a.building === b.building
    case 'pen':
      return b.tool === 'pen' && a.species === b.species
    case 'tier':
      return b.tool === 'tier' && a.tier === b.tier
    case 'view':
      return b.tool === 'view' && a.kind === b.kind
    default:
      return true
  }
}

const UNIT = { points: '', guests: ' guests', dollars: '$', millions: 'M', times: 'x', percent: '%' } as const

function number(value: number, unit: keyof typeof UNIT): string {
  if (unit === 'dollars') return `$${value.toFixed(0)}`
  if (unit === 'millions') return money(value)
  if (unit === 'guests') return `${Math.round(value)} guests`
  return `${value.toFixed(unit === 'times' ? 2 : 1)}${UNIT[unit]}`
}

export const mountBuilder: MountBuilder = (host) => {
  let cursor: BuilderCursor = IDLE_UI.cursor
  /** The hover the current view was built with: the cursor as it stood when the last draw ended. */
  let viewHover: SiteCell | null = cursor.hover
  let pending: SiteCell | null = null
  let message = ''
  let scene: TopDownScene | null = null
  let last: BuilderView | null = null

  const setCursor = (next: BuilderCursor) => {
    cursor = next
    host.setUi({ cursor })
  }
  const pickTool = (tool: BuilderTool) => setCursor({ ...cursor, tool, drag: [] })

  const send = (view: BuilderView, command: BuilderCommand) => {
    if (view.round === 'betweenDays') {
      host.console({ kind: 'rebuild', command })
      message = ''
      return
    }
    if (view.act !== 'seed' && view.act !== 'build') return
    const result = host.act({ act: view.act, input: { kind: 'command', command } })
    if (result.ok) message = ''
    else message = view.ghost && !view.ghost.ok && ghostCommand(view.ghost) === command ? view.ghost.why.join(' ') : `Refused: ${result.refusal.code}.`
  }

  const unmountOverlay = mountOverlay(host.overlay)
  const onAction = (action: string, data: DOMStringMap) => {
    const view = last
    if (!view) return
    switch (action) {
      case 'tool': {
        const entry = view.palette[Number(data.i)]
        pickTool(entry ? entry.tool : { tool: 'inspect' })
        break
      }
      case 'errand':
        if (cursor.tool.tool === 'pen') pickTool({ ...cursor.tool, errand: data.value ? memberId(Number(data.value)) : null })
        break
      case 'cover':
        if (cursor.tool.tool === 'inspectPen' && data.value) pickTool({ ...cursor.tool, cover: memberId(Number(data.value)) })
        break
      case 'regulation':
        setCursor({ ...cursor, showRegulation: !cursor.showRegulation })
        break
      case 'advance':
        if (view.round === 'betweenDays') host.setUi({ rebuilding: false })
        else send(view, view.round === 'seed' ? { kind: 'presentDemo' } : { kind: 'openPark' })
        break
      case 'demoWalk':
        send(view, { kind: 'demoWalk' })
        break
      case 'trim':
        send(view, { kind: 'trimWalk', count: 1 })
        break
      case 'stop': {
        const order = view.stops.map((s) => s.view)
        const i = Number(data.i)
        const j = i + Number(data.by)
        if (j < 0 || j >= order.length) break
        ;[order[i], order[j]] = [order[j] as ViewId, order[i] as ViewId]
        send(view, { kind: 'orderStops', stops: order })
        break
      }
    }
  }
  const top = createPanel(host.overlay, 'dp-top', onAction)
  const left = createPanel(host.overlay, 'dp-left', onAction)
  const right = createPanel(host.overlay, 'dp-right', onAction)
  const bottom = createPanel(host.overlay, 'dp-bottom', onAction)

  const onKey = (e: KeyboardEvent) => {
    if (e.code === 'Escape') pickTool({ tool: 'inspect' })
    if (e.code === 'KeyR' && !e.repeat) setCursor({ ...cursor, showRegulation: !cursor.showRegulation })
  }
  window.addEventListener('keydown', onKey)

  const topHtml = (v: BuilderView) => {
    const blocked = v.advance.refusals.length > 0
    return [
      `<b>${ROUND_LABEL[v.round]}</b>`,
      `<span>Cash <b>${money(v.cashM)}</b></span>`,
      `<span>Risk ${v.riskScore}</span>`,
      `<button data-action="regulation" class="${cursor.showRegulation ? 'on' : ''}">Regulation (R)</button>`,
      v.round === 'seed' ? '<button data-action="demoWalk">Walk into the demo pen</button>' : '',
      v.round !== 'betweenDays' ? '<button data-action="trim">Undo last walk cell</button>' : '',
      `<button data-action="advance" ${blocked ? 'disabled' : ''}>${esc(v.advance.label)}</button>`,
      blocked ? `<div class="bad" style="flex-basis:100%">${v.advance.refusals.map(esc).join('<br>')}</div>` : '',
    ].join(' ')
  }

  const entryHtml = (e: PaletteEntry, i: number, v: BuilderView) => {
    const on = sameEntry(e.tool, cursor.tool)
    const cls = [on ? 'on' : '', e.affordable ? '' : 'poor'].join(' ')
    let html = `<button data-action="tool" data-i="${i}" class="${cls}" ${e.allowed ? '' : 'disabled'}>${esc(e.label)} <span class="dim">${money(e.costM)}</span></button>`
    if (!on) return html
    const free = v.detail.filter((m) => !m.named)
    if (e.tool.tool === 'pen') {
      const errand = e.tool.errand
      html += `<select data-action="errand"><option value="">No escort: pay the delivery</option>${free.map((m) => `<option value="${m.member}" ${errand === m.member ? 'selected' : ''}>Escort: ${esc(m.name)}</option>`).join('')}</select>`
    }
    if (e.tool.tool === 'inspectPen') {
      const cover = e.tool.cover
      html += `<select data-action="cover">${v.detail.map((m) => `<option value="${m.member}" ${cover === m.member ? 'selected' : ''}>Cover: ${esc(m.name)}</option>`).join('')}</select>`
    }
    if (e.warning) html += `<div class="warn">${esc(e.warning)}</div>`
    return html
  }

  const leftHtml = (v: BuilderView) =>
    [
      '<h3>Build</h3>',
      `<button data-action="tool" data-i="-1" class="${cursor.tool.tool === 'inspect' ? 'on' : ''}">Look (Esc)</button>`,
      ...v.palette.map((e, i) => entryHtml(e, i, v)),
      '<h3>Detail</h3>',
      v.detail.map((m) => `<div>${esc(m.name)}${m.named ? ' <span class="dim">(named)</span>' : ''}</div>`).join(''),
      '<div class="dim">Drag to pan, wheel to zoom, Q/E to turn.</div>',
    ].join('')

  const rightHtml = (v: BuilderView) => {
    const r = v.ratings
    const g = r.gate
    const rows: [string, string][] = [
      ['Thrill', r.thrill.toFixed(1)],
      ['Fear', `${r.fear.toFixed(1)} (${FEAR_BAND[r.fearBand]})`],
      ['Appeal', r.appeal.toFixed(1)],
      ['Guests a day', `${Math.round(r.guestsPerDay)}`],
      ['Ticket', `$${r.ticketDollars.toFixed(0)}`],
      ['Revenue', money(r.revenueM)],
      ['Multiple', `${r.multiple.toFixed(2)}x`],
      ['Valuation', money(r.valuationM)],
    ]
    const stops = v.stops
      .map(
        (s, i) =>
          `<tr><td>${s.order + 1}</td><td class="n">${s.thrill.toFixed(1)} / ${s.fear.toFixed(1)}</td><td class="dim">${s.tags.join(' ')}</td>` +
          `<td><button data-action="stop" data-i="${i}" data-by="-1" ${i === 0 ? 'disabled' : ''}>up</button></td>` +
          `<td><button data-action="stop" data-i="${i}" data-by="1" ${i === v.stops.length - 1 ? 'disabled' : ''}>down</button></td></tr>`,
      )
      .join('')
    return [
      '<h3>Ratings</h3>',
      `<table>${rows.map(([k, val]) => `<tr><td>${k}</td><td class="n">${esc(val)}</td></tr>`).join('')}</table>`,
      r.guestQuote ? `<div><i>"${esc(r.guestQuote)}"</i></div>` : '',
      `<h3>Gate: ${esc(g.gate)} ${money(g.targetM)}</h3>`,
      `<div class="${g.reached ? 'ok' : 'bad'}">${g.reached ? 'Reached' : `Short by ${money(g.targetM - g.valuationM)}`}</div>`,
      g.gaps.map((gap) => `<div>${esc(gap.sentence || gap.lever)} <span class="dim">${money(gap.worthM)}</span></div>`).join(''),
      '<h3>Stops (thrill / fear)</h3>',
      stops ? `<table>${stops}</table>` : '<div class="dim">No viewing points yet.</div>',
      '<h3>Breakdown</h3>',
      `<table>${r.lines.map((l) => `<tr><td>${esc(l.label)}</td><td class="n">${esc(number(l.value, l.unit))}</td></tr>`).join('')}</table>`,
    ].join('')
  }

  const bottomHtml = (v: BuilderView) => {
    const parts: string[] = []
    const g = v.ghost
    if (g) {
      parts.push(`<div class="${g.ok ? 'ok' : 'bad'}">${g.ok ? 'Click to place' : 'Refused'} ${money(g.costM)}</div>`)
      for (const why of g.why) parts.push(`<div class="bad">${esc(why)}</div>`)
    }
    if (message) parts.push(`<div class="bad">${esc(message)}</div>`)
    if (v.regulation) {
      parts.push(`<div class="warn">${esc(v.regulation.sentence)}</div>`)
      parts.push(`<div class="${v.regulation.uncovered.length ? 'bad' : 'ok'}">${v.regulation.uncovered.length} walk cells uncovered</div>`)
    }
    return parts.join('') || '<div class="dim">Pick a part on the left, then click the site.</div>'
  }

  const marksOf = (v: BuilderView): { marks: CellMark[]; lines: MarkLine[] } => {
    const marks: CellMark[] = []
    if (v.regulation) for (const c of v.regulation.cells) marks.push({ cell: c.cell, colour: c.covered ? COLOUR.covered : COLOUR.uncovered, opacity: c.covered ? 0.3 : 0.55 })
    for (const s of v.stops) marks.push({ cell: s.cell, colour: COLOUR.stop, opacity: 0.6 })
    if (v.ghost) for (const cell of v.ghost.cells) marks.push({ cell, colour: v.ghost.ok ? COLOUR.ok : COLOUR.bad, opacity: 0.55 })
    const M = v.site.cellWorldMetres
    const penCell = new Map<number, SiteCell>()
    for (const e of v.entities) {
      const id = /^pen:(\d+):ground$/.exec(e.key)?.[1]
      const cell = id === undefined ? null : cellAt(Math.floor(e.at.x / M), Math.floor(e.at.z / M))
      if (id !== undefined && cell !== null) penCell.set(Number(id), cell)
    }
    const lines = v.hungryLinks.flatMap((l) => {
      const from = penCell.get(l.from)
      const to = penCell.get(l.to)
      return from === undefined || to === undefined ? [] : [{ from, to, colour: COLOUR.hungry }]
    })
    return { marks, lines }
  }

  return {
    draw(view, frameSeconds) {
      last = view
      scene ??= createTopDownScene(host, view.site, (cell) => {
        pending = cell
      })
      if (pending !== null && pending === viewHover) {
        const command = ghostCommand(view.ghost)
        if (command) send(view, command)
        pending = null
      }
      const hover = pending ?? scene.hover()
      if (hover !== cursor.hover) setCursor({ ...cursor, hover })
      viewHover = cursor.hover
      const { marks, lines } = marksOf(view)
      const M = view.site.cellWorldMetres
      const labels = [
        ...view.pens.map((p) => ({ x: p.x + p.span / 2, z: p.z, text: SPECIES[p.species].name, kind: 'pen', colour: SPECIES_COLOUR[p.species] })),
        ...view.stops.map((s) => ({ ...centre(s.cell, M), text: `${s.order + 1}`, kind: 'stop' })),
      ]
      scene.frame(frameSeconds, { entities: view.entities, pens: view.pens, marks, lines, labels })
      top.set(topHtml(view))
      left.set(leftHtml(view))
      right.set(rightHtml(view))
      bottom.set(bottomHtml(view))
    },
    dispose() {
      window.removeEventListener('keydown', onKey)
      scene?.dispose()
      for (const p of [top, left, right, bottom]) p.dispose()
      unmountOverlay()
    },
  }
}
