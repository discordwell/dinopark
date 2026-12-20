'use strict';
// Builder ratings, operations days, and the valuation.
const R = require('./rules');
const { W, H, cheb, euclid } = require('./world');

function viewsOf(park, pen) {
  const sp = R.SPECIES[pen.sp]; const fence = R.FENCES[pen.fence]; const out = [];
  for (const v of park.vps) {
    let dmin = Infinity; for (const t of pen.tiles) dmin = Math.min(dmin, cheb(v.tile, t));
    const gap = dmin - 1; if (gap < 0 || gap > 2) continue;
    const fear = sp.d * R.GAP_FEAR[gap] * fence.fear;
    let val = (sp.a + 2 * sp.d) * R.GAP_THRILL[gap] * (v.rock ? 1 : fence.view) * R.fearBand(fear);
    if (pen.home) val *= R.HOME_THRILL;
    if (pen.big) val *= R.BIG_PEN_THRILL;
    if (pen.platform) val *= R.PLATFORM_THRILL;
    out.push({ tile: v.tile, gap, fear, val });
  }
  return out.sort((a, b) => b.val - a.val);
}
function exhibitThrill(park, pen) {
  const v = viewsOf(park, pen);
  if (!v.length) return 0;
  return v[0].val + (v[1] ? R.SECOND_VIEW_SHARE * v[1].val : 0);
}

function ratings(park, alive) {
  let T = 0, fearSum = 0, fearN = 0;
  for (const p of park.pens) {
    if (alive && !alive[p.id]) continue;
    T += exhibitThrill(park, p);
    for (const v of viewsOf(park, p).slice(0, 2)) { fearSum += v.fear; fearN++; }
  }
  const capacity = R.ECON.guestsPerRouteTile * park.route.length;
  const demand = R.ECON.guestsPerThrill * T;
  const guests = Math.min(capacity, demand);
  const upkeep = park.pens.reduce((a, p) => a + R.SPECIES[p.sp].upkeep, 0) + park.stations.length * R.UPKEEP.station
    + park.route.length * R.UPKEEP.routeTile + park.hires * R.UPKEEP.detailHire;
  const revenue = (guests * R.ECON.ticket) / 1e6;
  const profit = revenue - upkeep;
  const safety = fearN ? 10 - fearSum / fearN : 10;
  const multiple = park.pens.reduce((m, p) => ((alive && !alive[p.id]) ? m : Math.max(m, R.SPECIES[p.sp].d)), 0);
  return { thrill: T, safety, capacity, demand, guests, revenue, upkeep, profit, multiple };
}
function valuation(r, hurt) {
  const factor = Math.max(R.ECON.hurtFloor, 1 - R.ECON.hurtDiscount * hurt);
  return Math.max(0, 365 * r.profit * r.multiple * factor);
}

function escapeChance(park, pen, flaw) {
  const sp = R.SPECIES[pen.sp];
  let p = R.escapeBase(R.FENCES[pen.fence].strength - sp.d);
  if (pen.home) p *= R.HOME_ESCAPE;
  if (pen.tunnel) p *= R.TUNNEL_ESCAPE;
  if (pen.big) p *= R.BIG_PEN_ESCAPE;
  if (flaw) p *= R.FLAW_ESCAPE;
  return Math.min(0.95, p);
}

function responseSeconds(park, pen, drill = false) {
  if (pen.post && !drill) return 0;
  let d = Infinity; for (const t of pen.tiles) d = Math.min(d, euclid(park.bunker, t));
  return R.OPS.responseBase + R.OPS.responsePerTile * Math.round(d);
}

// One playthrough of the three operations days. Returns the IPO valuation and the record.
function runOps(park, rng, opts = {}) {
  const attendance = opts.attendance || R.ECON.attendance;
  const n = park.pens.length;
  let cash = park.money.cash;
  const flaw = park.pens.map(() => rng() < R.FLAW_CHANCE);
  for (const p of park.pens) if (p.inspect && flaw[p.id]) { flaw[p.id] = false; cash -= R.COST.flawFix; }
  const alive = new Array(n).fill(true);
  let hurt = 0, incidents = 0, kills = 0;
  const log = [];
  for (let day = 0; day < attendance.length; day++) {
    const att = attendance[day];
    const rr = ratings(park, alive);
    const chances = park.pens.map((p) => (alive[p.id] ? escapeChance(park, p, flaw[p.id]) : 0));
    let esc = park.pens.filter((p) => alive[p.id] && rng() < chances[p.id]).map((p) => p.id);
    if (!esc.length) { // each day has at least one incident: the likeliest exhibit breaks out
      let bi = -1; for (let i = 0; i < n; i++) if (alive[i] && (bi < 0 || chances[i] > chances[bi])) bi = i;
      if (bi >= 0) esc = [bi];
    }
    for (const id of esc) {
      const pen = park.pens[id]; const sp = R.SPECIES[pen.sp];
      incidents++;
      const resp = responseSeconds(park, pen);
      const stunStop = sp.d >= 6 ? R.OPS.stunStopDangerous : R.OPS.stunStop;
      let lethal = park.console === 'lethal' || (park.console === 'smart' && sp.cost <= 5 && resp + stunStop > 45);
      const stop = lethal ? R.OPS.lethalStop : stunStop;
      const h = Math.round((att * sp.d * (resp + stop)) / 60);
      hurt += h; cash -= R.ECON.compensation * h;
      if (flaw[id]) { flaw[id] = false; cash -= R.COST.flawFix; }
      if (lethal) {
        kills++;
        if (cash >= sp.cost) cash -= sp.cost; else alive[id] = false;
      } else if (!pen.tunnel) {
        const share = rr.thrill > 0 ? exhibitThrill(park, pen) / rr.thrill : 0;
        cash -= 0.5 * share * att * rr.revenue;
      }
      log.push({ day: day + 1, pen: id, sp: pen.sp, resp, lethal, hurt: h });
    }
    cash += att * rr.revenue - rr.upkeep;
  }
  // the underwriters' drill: a response from the bunker to the most dangerous animal at full attendance
  const top = park.pens.filter((p) => alive[p.id]).sort((a, b) => R.SPECIES[b.sp].d - R.SPECIES[a.sp].d)[0];
  let drillHurt = 0;
  if (top && R.ECON.drill) {
    const d = R.SPECIES[top.sp].d;
    const resp = responseSeconds(park, top, true);
    drillHurt = Math.round((d * (resp + (d >= 6 ? R.OPS.stunStopDangerous : R.OPS.stunStop))) / 60);
    hurt += drillHurt;
  }
  const r = ratings(park, alive);
  const V = valuation(r, hurt);
  return { V, thrill: r.thrill, safety: r.safety, guests: r.guests, hurt, drillHurt, incidents, kills, cash, alive, log };
}

module.exports = { viewsOf, exhibitThrill, ratings, valuation, escapeChance, responseSeconds, runOps };
