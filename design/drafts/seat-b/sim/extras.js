// Extra figures for results.md and design.md from a run's json: shape shares among IPO parks,
// completion, contain share and the survival gain of knowing the twist.
// Usage: node sim/extras.js sim/out/v3.json
const d = JSON.parse(require('fs').readFileSync(process.argv[2]));
const pct = (x) => `${(100 * x).toFixed(0)}%`;
const out = {};
for (const b of Object.keys(d)) {
  const recs = d[b].recs.filter((r) => r.built), ipo = recs.filter((r) => r.ipo);
  if (!ipo.length) { console.log(`${b}: no IPO parks`); continue; }
  const shapes = {};
  for (const r of ipo) shapes[r.shape] = (shapes[r.shape] || 0) + 1;
  const mean = (f) => ipo.reduce((a, r) => a + f(r), 0) / ipo.length;
  out[b] = { clean: mean((r) => r.survivalP) };
  console.log(`${b}: ${ipo.length} IPO parks; shapes ${Object.entries(shapes).sort((a, c) => c[1] - a[1]).map(([k, v]) => `${k} ${pct(v / ipo.length)}`).join(', ')}`);
  console.log(`  completed (one play) ${pct(mean((r) => (r.completed ? 1 : 0)))}; reloads per breach ${mean((r) => r.meanDeaths).toFixed(2)}; clean over replays ${pct(out[b].clean)}; contain of all runs ${pct(recs.filter((r) => r.contain).length / d[b].recs.length)}`);
}
if (out.greedy && out.twist) console.log(`survival gain of knowing the twist: ${((out.twist.clean - out.greedy.clean) * 100).toFixed(0)} points`);
