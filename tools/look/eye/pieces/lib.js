const P = (globalThis.P ??= { next: 900 });
P.skipped ??= 0; P.speed ??= 1;
const now = () => e.tick + P.skipped;
/** Runs on, a picture at every half minute of play. A long wait goes by the rules' clock with nothing drawn (10 of its ticks a second at the first speed), all but its last second and a half. */
const go = async (n) => { let left = n; while (left > 0) { const k = Math.min(left, P.next - now()); if (k > 0) { if (k > 90 && (await e.state('!!window.__run && !window.__control && !document.querySelector(".ctl-card")'))) { const s = Math.floor((k - 45) / 3); await e.state(`__run.skip(${s * P.speed})`); P.skipped += s * 3; await e.run(k - s * 3) } else await e.run(k); left -= k } if (now() >= P.next) { const s = P.next / 30; await e.shot(`t${String(Math.floor(s / 60)).padStart(2, '0')}m${String(s % 60).padStart(2, '0')}`); P.next += 900 } } };
const shot = (n) => { const s = Math.floor(now() / 30); return e.shot(`t${String(Math.floor(s / 60)).padStart(2, '0')}m${String(s % 60).padStart(2, '0')}-${n}`) };
const sign = (b) => e.press(`=[data-b="${b}"]`);
const run = async () => JSON.parse(await e.state('JSON.stringify((()=>{const r=__run.run();return {tick:r.tick,cash:r.park.cashM,pens:r.park.pens.map(p=>[p.id,p.species,p.corner]),b:r.park.buildings.map(b=>[b.kind,b.corner])}})())'));
const at = async (cell) => JSON.parse(await e.state(`JSON.stringify(__run.screenAt(${cell}))`));
/** The control screen played as a first-timer plays it: a team is taken by its key, then the animal is clicked; people are sent away once; live rounds after a death. */
const defend = async (each = async () => {}) => {
  const said = []; let cleared = false, lethal = false, last = '', n = 0;
  for (let i = 0; i < 260; i++) {
    const s = JSON.parse(await e.state('JSON.stringify(window.__control?(()=>{const c=__control,x=c.escape();return {beat:c.beat(),killed:x.killed,over:x.over,beasts:x.beasts.map(b=>({id:b.id,state:b.state??b.mood??null,at:b.at,on:c.pageOf(b.at)})),teams:x.units.filter(u=>u.kind==="team").map(u=>({id:u.id,at:u.at,darts:u.darts,aim:u.aim}))}})():null)'));
    if (!s) { said.push(`${e.tick} gone`); break }
    if (s.beat !== last) { said.push(`${e.tick} ${s.beat}`); last = s.beat; await each(`beat-${s.beat}`) }
    if (P.probe && s.beat === 'fight') said.push(e.tick + ' ' + await P.probe());
    if (s.beat === 'fight' && n % 5 === 0) {
      const b = s.beasts[0], k = 1 + ((n / 5) % Math.max(1, s.teams.length));
      if (b && b.on.x > 60 && b.on.x < 1220 && b.on.y > 60 && b.on.y < 560) { await e.key(String(k)); await e.click(b.on.x, b.on.y) }
      if (!cleared && n >= 10) { await e.key('c'); cleared = true }
      if (!lethal && s.killed > 0) { await e.key('l'); lethal = true }
    }
    if (s.beat === 'bill') { await e.run(150); await each('bill'); await e.run(60); await e.key('Enter'); }
    n++; await e.run(15);
  }
  return said.join('; ');
};
/** One thing out of a tray, held over a cell, photographed, set down; then the hand emptied. */
const put = async (tray, tile, cell, name, dx = 0, dy = 0) => {
  const was = (await run()); const open = await e.find(`=[data-b="sign:${tray}"][aria-expanded="true"]`); if (!open) await sign(`sign:${tray}`); await go(8);
  const said = await e.press(tile); await go(6); const a = await at(cell); if (!a) return `${tile}: no place`; await e.move(a.x + dx, a.y + dy); await go(10); await shot(`ghost-${name}`); await e.click(a.x + dx, a.y + dy); await go(12);
  const now = await run(); await shot(`put-${name}`); await e.key('Escape'); await go(3); await e.key('Escape'); await go(3);
  return `${said}: pens ${was.pens.length} to ${now.pens.length}, houses ${was.b.length} to ${now.b.length}, $${was.cash} to $${now.cash}`;
};
const words = async () => (await e.text()).replace(/\n/g, ' | ').slice(0, 900);
/** The pointer goes there at once where no film is taken: a drawn frame at each step of its way costs a second each here. */
e.glide ??= e.move;
P.where ??= [640, 360];
e.move = async (x, y, n) => { if (P.film) { const r = await e.glide(x, y, n); P.where = [x, y]; return r } await page.mouse.move((x + P.where[0]) / 2, (y + P.where[1]) / 2); await page.mouse.move(x, y); P.where = [x, y]; await page.evaluate(([a, b]) => window.__cursorAt(a, b), [x, y]); await e.run(1) };
const hand = async () => e.state('[...document.querySelectorAll(".run-hand,.ar .tip")].filter(x=>x.getBoundingClientRect().width).map(x=>x.innerText.replace(/\\s+/g," ")).join(" / ")');
/** As somebody looks for a place: the thing in the hand is led over the land till its words say what it earns or costs; there it is photographed and set down. */
const seek = async (tray, tile, name, good = /earns|\+\d/i, x0 = 220, step = 90) => {
  if (!(await e.find(`=[data-b="sign:${tray}"][aria-expanded="true"]`))) await sign(`sign:${tray}`); await e.run(6);
  const said = await e.press(tile); await e.run(4); if (/^nothing/.test(said)) return said; let h = '';
  for (let y = 130; y < 540; y += 70) for (let x = x0; x < 1200; x += step) { await page.mouse.move(x, y); P.where = [x, y]; await page.evaluate(() => window.__handClock.run(1, 1)); P.skipped += 1; h = await hand(); if (good.test(h)) { await e.move(x, y); await e.run(8); await shot(`ghost-${name}`); const was = await run(); await e.click(x, y); await e.run(12); await shot(`put-${name}`); const n = await run(); await e.key('Escape'); await e.run(2); await e.key('Escape'); await e.run(2); return `${said}: ${h}: pens ${was.pens.length} to ${n.pens.length}, houses ${was.b.length} to ${n.b.length}, $${was.cash.toFixed(1)} to $${n.cash.toFixed(1)}` } }
  await shot(`noplace-${name}`); await e.key('Escape'); await e.run(2); await e.key('Escape'); return `${said}: no place: ${h}`;
};
const alarm = async (r) => { if (await e.state('!!window.__control')) { r.push('alarm at ' + now()); await shot('alarm'); r.push(await defend(async (n) => { await shot('control-' + n) })); r.push(await words()); return true } return false };
