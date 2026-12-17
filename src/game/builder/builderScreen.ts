/**
 * Unit `park-screens`. The builder: the park from above (topDownScene.ts) with the panels at its
 * edges. Left, the palette, grouped, with the held part's card; top, the round, its purpose, the cash
 * and the main button with what still stands in its way; right, how far the park is from its gate and
 * what is costing it most, with the walk order and the full table one click away. Beside the pointer,
 * what the held part would do here, or the rule that refuses it.
 */
import type { BuilderCommand } from '../../contract/builder.ts'
import type { SiteCell, ViewId } from '../../contract/ids.ts'
import type { BuilderCursor, BuilderTool, BuilderView, PaletteEntry } from '../../contract/view.ts'
import { SPECIES } from '../../core/data/species.ts'
import { cellCentreWorld, memberId } from '../../core/ids.ts'
import { ghostCommand } from '../../core/view/builderView.ts'
import { PLAN_COLOUR, SPECIES_COLOUR } from '../../core/view/planLook.ts'
import { IDLE_UI } from '../../core/view/screen.ts'
import type { MountBuilder } from '../screens.ts'
import { glyph } from './glyphs.ts'
import { createPanel, esc, money, moneyDelta, mountOverlay } from './panels.ts'
import { createPick } from './pick.ts'
import { createTopDownScene, type CellMark, type MarkLine, type TopDownScene } from './topDownScene.ts'

const FEAR_BAND = { tooTame: 'too tame', right: 'just right', tooScary: 'too scary' } as const

const ROUND = {
  seed: { name: 'Seed round', purpose: 'Build one exhibit for investors: they score its thrill on demo day.', button: 'Investors score your demo and pay Series A.' },
  seriesA: { name: 'Series A', purpose: 'Build the park and the walk through it, then open it for six days.', button: 'Opens the gates: six days of guests, then the IPO.' },
  bridge: { name: 'Bridge round', purpose: 'The IPO missed: rebuild, then three more days to try again.', button: 'Opens the gates for three more days.' },
  betweenDays: { name: 'Rebuild', purpose: 'Changes between days cost full price.', button: 'Back to the console.' },
} as const

const GROUPS: readonly { readonly key: PaletteEntry['group']; readonly name: string }[] = [
  { key: 'buildings', name: 'Buildings' },
  { key: 'pens', name: 'Pens' },
  { key: 'walk', name: 'Walk and viewing' },
  { key: 'fences', name: 'Fences' },
  { key: 'security', name: 'Security' },
  { key: 'tools', name: 'Tools' },
]

/** One sentence per part on how it is placed and what it is for. */
const HOW: Readonly<Record<BuilderTool['tool'], string>> = {
  inspect: 'Look around: drag to pan, wheel to zoom, Q and E to turn.',
  building: 'Click open ground for its corner.',
  pen: 'Click open ground for its top-left corner. Pens may not touch each other, water or buildings.',
  tier: 'Click a pen to change its fence.',
  walk: 'Start beside the visitor center; click a cell in line with the end of the walk to lay a straight run. Come back to the center.',
  view: 'Click a walk cell beside a pen: guests watch that pen from here. Each one is a stop on the walk.',
  glass: 'Click a pen cell in line with the end of the walk: the walk runs through the pen under glass.',
  station: 'Every walk cell must be within 500 m (10 cells) of a station. Press R to see which are.',
  tunnel: 'Click a pen: a tunnel runs to it from the lab, and it breaks out less.',
  remove: 'Click something you placed to take it away.',
  inspectPen: 'Click a pen to walk into it yourself.',
}

/** The palette entry's short name: the label without its unit. */
const shortName = (e: PaletteEntry) => e.label.replace(/ \(per (fence )?cell\)$/, '').replace(/ fence$/, '').replace(/ pen \((\d)x\d\)$/, '')

/** A key for the entry that stays put as its member or price change (the scripted by-hand player finds tiles by it). */
export function entryKey(tool: BuilderTool): string {
  switch (tool.tool) {
    case 'building':
      return `building:${tool.building}`
    case 'pen':
      return `pen:${tool.species}`
    case 'tier':
      return `tier:${tool.tier}`
    case 'view':
      return `view:${tool.kind}`
    default:
      return tool.tool
  }
}

const sameEntry = (a: BuilderTool, b: BuilderTool) => entryKey(a) === entryKey(b)

/** Parts placed once: after one lands the pointer goes back to looking. */
const ONE_OFF: ReadonlySet<BuilderTool['tool']> = new Set(['building', 'pen', 'tunnel', 'inspectPen'])

const centre = (cell: SiteCell, M: number) => {
  const c = cellCentreWorld(cell, M)
  return { x: c.x, z: c.z }
}

const TAG = { reveal: 'reveal', finale: 'finale', hungry: 'hungry', deck: 'deck', glass: 'glass', ridge: 'ridge', sweetSpot: 'sweet spot' } as const
const tagText = (tags: readonly (keyof typeof TAG)[]) => tags.map((t) => TAG[t]).join(', ')

const signed = (n: number, digits = 1) => `${n < 0 ? '-' : '+'}${Math.abs(n).toFixed(digits)}`

export const mountBuilder: MountBuilder = (host) => {
  let cursor: BuilderCursor = IDLE_UI.cursor
  /** The cursor the current view was built with: as it stood when the last draw ended. */
  let viewCursor: BuilderCursor = cursor
  const pick = createPick()
  let message: { text: string; ok: boolean; until: number } | null = null
  let time = 0
  let scene: TopDownScene | null = null
  let last: BuilderView | null = null
  let openGroup: PaletteEntry['group'] | null = null
  const folded = { left: false, right: false, stops: false, table: true }
  // A small window starts with the drawers shut, so the park shows.
  if (window.innerWidth < 1100 || window.innerHeight < 620) folded.left = folded.right = true

  const setCursor = (next: BuilderCursor) => {
    cursor = next
    host.setUi({ cursor })
  }
  const pickTool = (tool: BuilderTool) => setCursor({ ...cursor, tool, drag: [] })
  const say = (text: string, ok: boolean) => {
    message = { text, ok, until: time + (ok ? 2.5 : 5) }
  }

  const send = (view: BuilderView, command: BuilderCommand) => {
    if (view.round === 'betweenDays') {
      host.console({ kind: 'rebuild', command })
      return
    }
    if (view.act !== 'seed' && view.act !== 'build') return
    const result = host.act({ act: view.act, input: { kind: 'command', command } })
    if (result.ok) {
      const ghost = view.ghost
      if (ghost && ghostCommand(ghost) === command) say(`Placed for ${money(ghost.costM)}.`, true)
      else message = null
      if (ONE_OFF.has(cursor.tool.tool) && ghostCommand(ghost) === command) pickTool({ tool: 'inspect' })
    } else say(view.ghost && !view.ghost.ok && ghostCommand(view.ghost) === command ? view.ghost.why.join(' ') : `Refused: ${result.refusal.code}.`, false)
  }

  const unmountOverlay = mountOverlay(host.overlay)
  const tip = document.createElement('div')
  tip.className = 'dp-tip'
  tip.hidden = true
  host.overlay.append(tip)

  const onAction = (action: string, data: DOMStringMap) => {
    const view = last
    if (!view) return
    switch (action) {
      case 'tool': {
        const entry = view.palette.find((e) => entryKey(e.tool) === data.key)
        pickTool(entry ? entry.tool : { tool: 'inspect' })
        // On a small window the drawer closes once a part is in hand, so the site shows; a part with a
        // choice to make (an escort, a cover) keeps it open for that.
        const choice = entry?.tool.tool === 'pen' || entry?.tool.tool === 'inspectPen'
        if (entry && !choice && (window.innerWidth < 1100 || window.innerHeight < 620)) folded.left = true
        break
      }
      case 'group':
        openGroup = openGroup === data.group ? null : (data.group as PaletteEntry['group'])
        break
      case 'fold': {
        const key = data.fold as keyof typeof folded
        folded[key] = !folded[key]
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
    redraw()
  }
  const top = createPanel(host.overlay, 'dp-top', onAction)
  const left = createPanel(host.overlay, 'dp-left', onAction)
  const right = createPanel(host.overlay, 'dp-right', onAction)

  const onKey = (e: KeyboardEvent) => {
    if (e.target instanceof HTMLInputElement || e.target instanceof HTMLSelectElement) return
    if (e.code === 'Escape') pickTool({ tool: 'inspect' })
    if (e.code === 'KeyR' && !e.repeat) setCursor({ ...cursor, showRegulation: !cursor.showRegulation })
  }
  window.addEventListener('keydown', onKey)

  // ------------------------------------------------------------ top: the round and its button

  const topHtml = (v: BuilderView) => {
    const round = ROUND[v.round]
    const blocked = v.advance.refusals.length > 0
    const walkNow = v.round !== 'seed' && v.round !== 'betweenDays'
    const todo = blocked
      ? v.advance.refusals.map((r) => `<span>${esc(r.replace(/^You need /, 'Needs ').replace(/ first\.$/, '').replace(/\.$/, ''))}</span>`).join('')
      : `<span class="ready">Ready: ${esc(round.button)}</span>`
    return [
      `<div class="row"><span class="round">${round.name}</span><span class="purpose">${esc(round.purpose)}</span></div>`,
      '<div class="row">',
      `<span class="money">Cash <b>${money(v.cashM)}</b></span>`,
      `<span title="Risky acts add risk; it comes back to you at night.">Risk ${v.riskScore}</span>`,
      `<button data-action="regulation" class="${cursor.showRegulation ? 'on' : ''}" title="Show which walk cells are within 500 m of a security station">Regulation (R)</button>`,
      v.round === 'seed' ? `<button data-action="demoWalk" ${v.pens.length === 0 ? 'disabled title="Place the demo pen first"' : ''}>Walk into the demo pen</button>` : '',
      walkNow ? `<button data-action="trim" ${v.route.length === 0 ? 'disabled' : ''}>Undo last walk cell</button>` : '',
      `<button data-action="advance" class="go" ${blocked ? 'disabled' : ''} title="${esc(round.button)}">${esc(v.advance.label)}</button>`,
      '</div>',
      `<div class="todo">${todo}</div>`,
    ].join('')
  }

  // ------------------------------------------------------------ left: the palette

  const tileHtml = (e: PaletteEntry) => {
    const on = sameEntry(e.tool, cursor.tool)
    const cls = ['dp-tile', on ? 'on' : '', e.affordable ? '' : 'poor'].join(' ')
    const price = e.costM > 0 ? money(e.costM) : 'free'
    const sub = e.allowed ? price : esc(e.why ?? '')
    const title = `${e.label}, ${price}${e.allowed ? '' : `: ${e.why}`}${e.affordable ? '' : ' (more than your cash)'}`
    return `<button data-action="tool" data-key="${entryKey(e.tool)}" class="${cls}" title="${esc(title)}" ${e.allowed ? '' : 'disabled'}>${glyph(e.tool)}<span class="nm">${esc(shortName(e))}</span><span class="pr">${sub}</span></button>`
  }

  const toolCardHtml = (v: BuilderView) => {
    const tool = cursor.tool
    const entry = v.palette.find((e) => sameEntry(e.tool, tool))
    if (!entry || tool.tool === 'inspect') return `<div class="dp-tool"><p>${HOW.inspect}</p><p class="dim">Pick a part above, then click the site.</p></div>`
    const parts = [`<div class="dp-tool"><div class="t">${esc(entry.label)} <span class="dim">${entry.costM > 0 ? money(entry.costM) : ''}</span></div>`, `<p>${esc(HOW[tool.tool])}</p>`]
    const free = v.detail.filter((m) => !m.named)
    if (tool.tool === 'pen') {
      const errand = tool.errand
      parts.push(
        `<select data-action="errand" aria-label="Delivery"><option value="">No escort: pay the delivery</option>${free.map((m) => `<option value="${m.member}" ${errand === m.member ? 'selected' : ''}>Escort: ${esc(m.name)} (no delivery fee)</option>`).join('')}</select>`,
      )
    }
    if (tool.tool === 'inspectPen') {
      const cover = tool.cover
      parts.push(`<select data-action="cover" aria-label="Cover">${v.detail.map((m) => `<option value="${m.member}" ${cover === m.member ? 'selected' : ''}>Cover: ${esc(m.name)}</option>`).join('')}</select>`)
    }
    if (entry.warning) parts.push(`<p class="warn">${esc(entry.warning)}</p>`)
    parts.push('<p class="dim">Esc puts it down.</p></div>')
    return parts.join('')
  }

  const leftHtml = (v: BuilderView) => {
    const held = v.palette.find((e) => sameEntry(e.tool, cursor.tool))
    const open = openGroup ?? held?.group ?? (v.round === 'seed' && v.pens.length > 0 ? 'walk' : v.round === 'seed' && v.palette.some((e) => e.group === 'buildings' && e.allowed) ? 'buildings' : 'pens')
    const head = `<div class="dp-head"><b>Build</b><button class="fold" data-action="fold" data-fold="left" aria-label="${folded.left ? 'Open' : 'Close'} the palette">${folded.left ? '&#9656;' : '&#9666;'}</button></div>`
    const groups = GROUPS.map((g) => {
      const entries = v.palette.filter((e) => e.group === g.key)
      if (entries.length === 0) return ''
      const live = entries.filter((e) => e.allowed).length
      const isOpen = open === g.key
      const state = live ? `${live} of ${entries.length}` : entries.every((e) => e.why === 'Already placed' || e.why === 'Seed round only') ? 'placed' : 'later'
      return `<div class="dp-group"><button class="gh" data-action="group" data-group="${g.key}" aria-expanded="${isOpen}"><span>${g.name}</span><i>${state}</i>${isOpen ? '&#9662;' : '&#9656;'}</button>${isOpen ? `<div class="dp-tiles">${entries.map(tileHtml).join('')}</div>` : ''}</div>`
    }).join('')
    const look = `<button data-action="tool" data-key="inspect" class="dp-tile ${cursor.tool.tool === 'inspect' ? 'on' : ''}" style="width:100%;margin-top:6px">${glyph({ tool: 'inspect' })}<span class="nm">Look</span><span class="pr">Esc</span></button>`
    const detail = `<p class="dim" style="margin:8px 0 0">Your security detail: ${v.detail.map((m) => `${esc(m.name)}${m.named ? '*' : ''}`).join(', ')}. ${v.detail.some((m) => m.named) ? '* named in a risky act.' : ''}</p>`
    return head + `<div class="dp-body">${look}${groups}${toolCardHtml(v)}${detail}</div>`
  }

  // ------------------------------------------------------------ right: the gate, the causes, the walk

  const rightHtml = (v: BuilderView) => {
    const r = v.ratings
    const g = r.gate
    const head = (title: string) => `<div class="dp-head"><b>${title}</b><button class="fold" data-action="fold" data-fold="right" aria-label="${folded.right ? 'Open' : 'Close'} the ratings">${folded.right ? '&#9666;' : '&#9656;'}</button></div>`
    const parts: string[] = []
    if (v.demo) {
      const d = v.demo
      const share = Math.min(1, d.thrill / Math.max(0.01, d.needed * 1.5))
      parts.push(head('Demo day'))
      parts.push('<div class="dp-body">')
      parts.push(`<div class="dp-big">${d.thrill.toFixed(1)} <span class="dim" style="font-size:13px;font-weight:400">thrill, investors need ${d.needed.toFixed(1)}</span></div>`)
      parts.push(`<div class="dp-gauge ${d.thrill >= d.needed ? 'ok' : ''}"><div style="width:${(share * 100).toFixed(0)}%"></div></div>`)
      parts.push(d.thrill >= d.needed ? `<div class="ok">They would put in ${money(d.raiseM)}.</div>` : '<div class="bad">Not enough yet: they would pass.</div>')
      parts.push('<p class="dim">The demo is the moment from your viewing point: a scarier animal and a closer view score higher.</p>')
    } else {
      const share = Math.max(0, Math.min(1, g.valuationM / g.targetM))
      parts.push(head(`${g.gate === 'ipo' ? 'IPO' : 'Contain line'} ${money(g.targetM)}`))
      parts.push('<div class="dp-body">')
      parts.push(`<div class="dp-big">${money(g.valuationM)} <span class="dim" style="font-size:13px;font-weight:400">valuation</span></div>`)
      parts.push(`<div class="dp-gauge ${g.reached ? 'ok' : ''}"><div style="width:${(share * 100).toFixed(0)}%"></div></div>`)
      parts.push(g.reached ? `<div class="ok">Above the gate by ${money(g.valuationM - g.targetM)}.</div>` : `<div class="bad">Short by ${money(g.targetM - g.valuationM)}.</div>`)
    }
    const causes = g.gaps.filter((gap) => gap.worthM >= 0.05)
    if (!v.demo) {
      parts.push('<h3>What would add most</h3>')
      parts.push(causes.length ? causes.map((gap) => `<div class="dp-cause"><span>${esc(gap.sentence || gap.lever)}</span><b>+${money(gap.worthM)}</b></div>`).join('') : '<div class="dim">Nothing stands out.</div>')
    }
    parts.push(
      `<div class="dp-chips"><div><small>Thrill</small><b>${r.thrill.toFixed(1)}</b></div><div title="Guests want fear from 4 to 7"><small>Fear</small><b>${r.fear.toFixed(1)}</b> <span class="${r.fearBand === 'right' ? 'ok' : 'warn'}">${FEAR_BAND[r.fearBand]}</span></div><div><small>Guests a day</small><b>${Math.round(r.guestsPerDay)}</b></div></div>`,
    )
    if (r.guestQuote) parts.push(`<div class="dim"><i>"${esc(r.guestQuote)}"</i></div>`)
    // The walk's order is the puzzle: each stop with its thrill and fear, to move up or down.
    const stopRows = v.stops
      .map(
        (s, i) =>
          `<tr><td><b>${s.order + 1}</b></td><td class="n">${s.thrill.toFixed(1)}</td><td class="n">${s.fear.toFixed(1)}</td><td class="tags" title="${tagText(s.tags)}">${tagText(s.tags)}</td>` +
          `<td><button data-action="stop" data-i="${i}" data-by="-1" ${i === 0 ? 'disabled' : ''} aria-label="Earlier">&#9650;</button></td>` +
          `<td><button data-action="stop" data-i="${i}" data-by="1" ${i === v.stops.length - 1 ? 'disabled' : ''} aria-label="Later">&#9660;</button></td></tr>`,
      )
      .join('')
    parts.push(`<h3><button class="fold" data-action="fold" data-fold="stops" style="background:none;border:0;color:inherit;padding:0;font:inherit;letter-spacing:inherit">${folded.stops ? '&#9656;' : '&#9662;'} Walk order (${v.stops.length} stops)</button></h3>`)
    if (!folded.stops) {
      parts.push(
        stopRows
          ? `<table class="dp-stops"><tr class="dim"><td></td><td class="n">thrill</td><td class="n">fear</td><td></td><td colspan="2"></td></tr>${stopRows}</table><p class="dim">On the map: stop, thrill/fear.${v.hungryLinks.length ? ' Red line: a hungry predator.' : ''}</p>`
          : '<div class="dim">No viewing points yet.</div>',
      )
    }
    parts.push(`<h3><button class="fold" data-action="fold" data-fold="table" style="background:none;border:0;color:inherit;padding:0;font:inherit;letter-spacing:inherit">${folded.table ? '&#9656;' : '&#9662;'} All the numbers</button></h3>`)
    if (!folded.table) {
      const rows: [string, string][] = [
        ['Appeal', r.appeal.toFixed(1)],
        ['Ticket', `$${r.ticketDollars.toFixed(0)}`],
        ['Revenue a year', money(r.revenueM)],
        ['Multiple', `${r.multiple.toFixed(2)}x`],
        ['Valuation', money(r.valuationM)],
      ]
      parts.push(`<table>${rows.map(([k, val]) => `<tr><td>${k}</td><td class="n">${esc(val)}</td></tr>`).join('')}</table>`)
      parts.push(`<table style="margin-top:6px">${r.lines.map((l) => `<tr><td>${esc(l.label)}</td><td class="n">${esc(lineValue(l.value, l.unit))}</td></tr>`).join('')}</table>`)
    }
    parts.push('</div>')
    return parts.join('')
  }

  // ------------------------------------------------------------ beside the pointer

  const tipHtml = (v: BuilderView): { html: string; ok: boolean } | null => {
    const g = v.ghost
    const entry = v.palette.find((e) => sameEntry(e.tool, cursor.tool))
    const name = entry ? shortName(entry) : ''
    if (message && message.until > time && (!g || !message.ok)) return { html: esc(message.text), ok: message.ok }
    if (!g) return null
    if (!g.ok) return { html: `<b>${esc(name)}</b>: not here<br>${g.why.map((w) => `<span class="bad">${esc(w)}</span>`).join('<br>')}`, ok: false }
    const lines = [`<b>${esc(name)}</b> ${money(g.costM)}: click to place`]
    const after = g.after
    if (after) {
      if (v.demo) lines.push(`Demo thrill ${after.thrill.toFixed(1)} <span class="${after.thrill >= v.demo.thrill ? 'up' : 'down'}">(${signed(after.thrill - v.demo.thrill)})</span>`)
      else {
        const dv = after.valuationM - v.ratings.valuationM
        const dt = after.thrill - v.ratings.thrill
        lines.push(`Valuation <span class="${dv >= 0 ? 'up' : 'down'}">${moneyDelta(dv)}</span>`)
        if (Math.abs(dt) >= 0.05 || Math.abs(after.fear - v.ratings.fear) >= 0.05) lines.push(`Thrill <span class="${dt >= 0 ? 'up' : 'down'}">${signed(dt)}</span>, fear ${after.fear.toFixed(1)}`)
      }
    }
    return { html: lines.join('<br>'), ok: true }
  }

  const drawTip = (v: BuilderView) => {
    const content = tipHtml(v)
    const cell = cursor.hover
    const at = content && cell !== null && scene ? scene.toScreen(centre(cell, v.site.cellWorldMetres).x, centre(cell, v.site.cellWorldMetres).z) : null
    tip.hidden = !content || !at
    if (!content || !at) return
    if (tip.innerHTML !== content.html) tip.innerHTML = content.html
    tip.classList.toggle('bad', !content.ok)
    // Beside the cell, kept inside the window.
    const x = Math.min(at.x + 24, window.innerWidth - tip.offsetWidth - 8)
    const y = Math.min(Math.max(8, at.y - tip.offsetHeight - 16), window.innerHeight - tip.offsetHeight - 56)
    tip.style.transform = `translate(${x}px, ${y}px)`
  }

  const marksOf = (v: BuilderView): { marks: CellMark[]; lines: MarkLine[] } => {
    const marks: CellMark[] = []
    if (v.regulation) for (const c of v.regulation.cells) marks.push({ cell: c.cell, colour: c.covered ? PLAN_COLOUR.covered : PLAN_COLOUR.uncovered, opacity: c.covered ? 0.35 : 0.6 })
    if (v.ghost) for (const cell of v.ghost.cells) marks.push({ cell, colour: v.ghost.ok ? PLAN_COLOUR.ghostOk : PLAN_COLOUR.ghostBad, opacity: 0.6 })
    const penCell = new Map(v.pens.map((p) => [p.pen as number, { x: p.x + p.span / 2, z: p.z + p.span / 2 }]))
    const M = v.site.cellWorldMetres
    const lines = v.hungryLinks.flatMap((l) => {
      const from = penCell.get(l.from)
      const to = penCell.get(l.to)
      if (!from || !to) return []
      const a = Math.floor(from.z / M) * v.site.width + Math.floor(from.x / M)
      const b = Math.floor(to.z / M) * v.site.width + Math.floor(to.x / M)
      return [{ from: a as SiteCell, to: b as SiteCell, colour: PLAN_COLOUR.hungry }]
    })
    return { marks, lines }
  }

  const redraw = () => {
    const v = last
    if (!v) return
    top.set(topHtml(v))
    left.set(leftHtml(v))
    left.el.classList.toggle('folded', folded.left)
    right.set(rightHtml(v))
    right.el.classList.toggle('folded', folded.right)
  }

  return {
    draw(view, frameSeconds) {
      time += frameSeconds
      last = view
      scene ??= createTopDownScene(host, view.site, (cell) => pick.click(cell, cursor.tool))
      const taken = pick.take(viewCursor.hover, viewCursor.tool)
      if (taken !== null) {
        const command = ghostCommand(view.ghost)
        if (command) send(view, command)
      }
      const hover = pick.waiting() ?? scene.hover()
      if (hover !== cursor.hover) setCursor({ ...cursor, hover })
      viewCursor = cursor
      const { marks, lines } = marksOf(view)
      const M = view.site.cellWorldMetres
      const labels = [
        ...view.pens.map((p) => ({ x: p.x + p.span / 2, z: p.z, text: SPECIES[p.species].name, kind: 'pen', colour: SPECIES_COLOUR[p.species] })),
        ...view.stops.map((s) => ({ ...centre(s.cell, M), text: `${s.order + 1}  ${s.thrill.toFixed(0)}/${s.fear.toFixed(1)}`, kind: 'stop' })),
      ]
      scene.frame(frameSeconds, { entities: view.entities, pens: view.pens, marks, lines, labels })
      redraw()
      drawTip(view)
    },
    dispose() {
      window.removeEventListener('keydown', onKey)
      scene?.dispose()
      for (const p of [top, left, right]) p.dispose()
      tip.remove()
      unmountOverlay()
    },
  }
}

const UNIT = { points: '', guests: ' guests', dollars: '$', millions: 'M', times: 'x', percent: '%' } as const

function lineValue(value: number, unit: keyof typeof UNIT): string {
  if (unit === 'dollars') return `$${value.toFixed(0)}`
  if (unit === 'millions') return money(value)
  if (unit === 'guests') return `${Math.round(value)} guests`
  return `${value.toFixed(unit === 'times' ? 2 : 1)}${UNIT[unit]}`
}
