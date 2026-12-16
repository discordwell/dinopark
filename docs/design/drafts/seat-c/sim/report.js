'use strict';
// Turns the per-seed records into the markdown tables of results.md.

const LABEL = { random: 'Random', greedy: 'Greedy (valuation, no breach knowledge)', twist: 'Twist-aware (max P(IPO and survive))', careful: 'Careful first-timer (extra)' };
const pct = (x) => `${(100 * x).toFixed(1)}%`;
const num = (x, d = 0) => (x === null || x === undefined || Number.isNaN(x) ? 'n/a' : x.toFixed(d));
const mean = (a) => (a.length ? a.reduce((s, x) => s + x, 0) / a.length : NaN);
const quant = (a, q) => { if (!a.length) return NaN; const s = a.slice().sort((x, y) => x - y); return s[Math.min(s.length - 1, Math.floor(q * s.length))]; };

function report(version, runs, finalTrials) {
  const { getRules } = require('./rules');
  const R = getRules(version);
  const L = [];
  L.push(`## Rules ${version}: ${runs.length} seeds, ${finalTrials} operations-and-breach trials per pick`);
  L.push('');
  L.push(`IPO line $${R.econ.ipoGate}M. Contain line $${R.econ.containLine}M. All numbers below are measured by the simulation.`);
  L.push('');
  L.push('| Builder | Valid | Reach IPO | Valuation median (p10-p90) $M | Survive breach, given IPO | IPO and survive | Survive if breached anyway | Contain offered | Contained | Breach min | Route seen | Detail at start | Lethal saves |');
  L.push('|---|---|---|---|---|---|---|---|---|---|---|---|---|');
  const by = {};
  for (const b of Object.keys(LABEL)) {
    const rs = runs.map((r) => r.builders[b]).filter((x) => x && x.valid);
    by[b] = rs;
    if (!rs.length) { L.push(`| ${LABEL[b]} | 0 | | | | | | | | | | | |`); continue; }
    const ipo = mean(rs.map((x) => x.pIPO));
    const vs = rs.map((x) => x.vMean);
    const survGivenIpo = rs.reduce((s, x) => s + x.pSurv * x.pIPO, 0) / Math.max(1e-9, rs.reduce((s, x) => s + x.pIPO, 0));
    const joint = mean(rs.map((x) => x.pJoint));
    const forced = mean(rs.map((x) => x.forcedSurv));
    const contEl = rs.reduce((s, x) => s + x.pContainEl * x.pIPO, 0) / Math.max(1e-9, rs.reduce((s, x) => s + x.pIPO, 0));
    const cont = rs.reduce((s, x) => s + x.pContain * x.pIPO, 0) / Math.max(1e-9, rs.reduce((s, x) => s + x.pIPO, 0));
    const w = rs.filter((x) => x.pIPO > 0 && x.pSurv > 0);
    L.push(`| ${LABEL[b]} | ${rs.length}/${runs.length} | ${pct(ipo)} | ${num(quant(vs, 0.5))} (${num(quant(vs, 0.1))}-${num(quant(vs, 0.9))}) | ${pct(survGivenIpo)} | ${pct(joint)} | ${pct(forced)} | ${pct(contEl)} | ${pct(cont)} | ${num(mean(w.map((x) => x.minutes)), 1)} | ${pct(mean(w.map((x) => x.coverage)))} | ${num(mean(rs.filter((x) => x.pIPO > 0).map((x) => x.startDetail)), 2)} | ${num(mean(w.map((x) => x.saves)), 2)} |`);
  }
  L.push('');
  L.push('Winnability with reloads (a death reloads at the last station touched, with the state you had there):');
  L.push('');
  L.push('| Builder | Mean reloads per breach | Finished within 3 reloads | Play minutes incl. reloads |');
  L.push('|---|---|---|---|');
  for (const b of Object.keys(LABEL)) {
    const rs = by[b].filter((x) => x.pIPO > 0);
    if (!rs.length) { L.push(`| ${LABEL[b]} | n/a | n/a | n/a |`); continue; }
    const wsum = rs.reduce((s, x) => s + x.pIPO, 0);
    const wm = (f) => rs.reduce((s, x) => s + f(x) * x.pIPO, 0) / wsum;
    L.push(`| ${LABEL[b]} | ${num(wm((x) => x.reloads || 0), 2)} | ${pct(wm((x) => x.within3 || 0))} | ${num(wm((x) => x.allMinutes || 0), 1)} |`);
  }
  L.push('');
  L.push('### Park shapes and choices');
  L.push('');
  L.push('| Builder | Compact | Linear | Sprawling | Pens | Route tiles | Stations | Tunnels | Risk | Wire / Wall / Moat | Overlook / Rail / Deck | Headliners |');
  L.push('|---|---|---|---|---|---|---|---|---|---|---|---|');
  for (const b of Object.keys(LABEL)) {
    const rs = by[b]; if (!rs.length) continue;
    const sh = (s) => pct(rs.filter((x) => x.shape === s).length / rs.length);
    const fences = [1, 2, 3].map((f) => rs.reduce((s, x) => s + x.fences.filter((y) => y === f).length, 0));
    const fT = fences.reduce((s, x) => s + x, 0);
    const views = ['O', 'R', 'D'].map((v) => rs.reduce((s, x) => s + x.views.filter((y) => y === v).length, 0));
    const vT = views.reduce((s, x) => s + x, 0);
    const heads = {};
    for (const x of rs) heads[x.head] = (heads[x.head] || 0) + 1;
    const headStr = Object.entries(heads).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${pct(v / rs.length)}`).join(', ');
    L.push(`| ${LABEL[b]} | ${sh('compact')} | ${sh('linear')} | ${sh('sprawling')} | ${num(mean(rs.map((x) => x.pens)), 1)} | ${num(mean(rs.map((x) => x.routeTiles)), 0)} | ${num(mean(rs.map((x) => x.stations)), 1)} | ${num(mean(rs.map((x) => x.tunnels)), 2)} | ${num(mean(rs.map((x) => x.risk)), 2)} | ${fences.map((f) => pct(f / fT)).join(' / ')} | ${views.map((v) => pct(v / vT)).join(' / ')} | ${headStr} |`);
  }
  L.push('');

  // Dominance tests, fixed before the first run.
  const tw = by.twist, gr = by.greedy;
  const pairs = runs.filter((r) => r.builders.twist && r.builders.twist.valid && r.builders.greedy && r.builders.greedy.valid);
  const testA = tw.filter((x) => x.pIPO >= 0.95 && x.pSurv >= 0.90).length;
  const ratio = pairs.map((r) => r.builders.twist.vMean / r.builders.greedy.vMean);
  const arche = {};
  for (const x of tw) { const k = `${x.shape} + ${x.head}`; arche[k] = (arche[k] || 0) + 1; }
  const topA = Object.entries(arche).sort((a, b) => b[1] - a[1]);
  const aShare = testA / Math.max(1, tw.length);
  const bMed = quant(ratio, 0.5);
  const cShare = topA.length ? topA[0][1] / tw.length : 0;
  L.push('### Dominance tests (twist-aware picks)');
  L.push('');
  L.push('| Test | Rule | Measured | Verdict |');
  L.push('|---|---|---|---|');
  L.push(`| A. Safe and sufficient | a pick reaches the IPO in at least 95% of trials and survives at least 90% of breaches, on 5% of seeds or more | ${testA} of ${tw.length} seeds (${pct(aShare)}) | ${aShare >= 0.05 ? 'DOMINANT' : 'pass'} |`);
  L.push(`| B. No price for knowing | median twist-aware valuation is at least 90% of the greedy valuation on the same seed | median ratio ${num(bMed, 2)} | ${bMed >= 0.9 ? 'DOMINANT' : 'pass'} |`);
  L.push(`| C. One answer | one archetype (shape + headliner) is at least 60% of picks | top: ${topA.length ? topA[0][0] : 'n/a'} at ${pct(cShare)} | ${cShare >= 0.6 ? 'DOMINANT' : 'pass'} |`);
  L.push('');
  const verdict = aShare >= 0.05 || bMed >= 0.9 || cShare >= 0.6;
  L.push(`**Verdict for ${version}: the twist-aware builder ${verdict ? 'FOUND a dominant build' : 'did not find a dominant build'}.**`);
  L.push('');
  L.push('Top archetypes: ' + topA.slice(0, 6).map(([k, v]) => `${k} ${pct(v / tw.length)}`).join('; ') + '.');
  L.push('');

  // Sub-choices the twist-aware builder makes almost always.
  const sub = [
    ['headliner behind a moat', (x) => x.fences[x.genome.pens.findIndex((p) => p.sp === x.head)] === 3],
    ['every pen walled or moated', (x) => x.fences.every((f) => f >= 2)],
    ['no Decks', (x) => !x.views.includes('D')],
    ['zero risk', (x) => x.risk === 0],
    ['bunker 800 m or more from the headliner', (x) => x.bunkerHead >= 16],
    ['at least one tunnel', (x) => x.tunnels > 0],
    ['more stations than the greedy pick', (x, r) => r && x.stations > r.builders.greedy.stations],
  ];
  L.push('| Twist-aware sub-choice | Share of picks | Greedy share |');
  L.push('|---|---|---|');
  for (const [name, f] of sub) {
    const tS = mean(pairs.map((r) => (f(r.builders.twist, r) ? 1 : 0)));
    const gS = mean(pairs.map((r) => (f(r.builders.greedy, r) ? 1 : 0)));
    L.push(`| ${name} | ${pct(tS)} | ${pct(gS)} |`);
  }
  L.push('');

  // The frontier the twist-aware search saw: best survival found at each valuation band (search trials, optimistic).
  const bands = ['1.00-1.25', '1.25-1.50', '1.50-2.00', '2.00+'];
  L.push('| Valuation band (x IPO line) | Seeds where search reached it | Best survival found there, mean over those seeds |');
  L.push('|---|---|---|');
  for (const b of bands) {
    const xs = tw.map((x) => x.frontier && x.frontier[b]).filter((v) => v !== undefined && v !== null);
    L.push(`| ${b} | ${xs.length} | ${xs.length ? pct(mean(xs)) : 'n/a'} |`);
  }
  L.push('');
  return L.join('\n');
}

module.exports = { report };
