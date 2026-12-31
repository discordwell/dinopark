// Until the number of people on foot settles; then the close view and the zone filmed again as they are in a running game.
const r=[]; const count=async()=>e.state('JSON.stringify([__areas.run().tick,__areas.run().escape!=null,...__areas.isle().areas.map(a=>{const p=__areas.parties(a.id);return [a.id.split("@")[0],p.length,p.reduce((n,x)=>n+(x.size??1),0)]})])');
for (let i=0;i<7;i++) { r.push(await count()); await e.state('__areas.skip(400)') } r.push(await count());
await shut(); const all=await areas(); const L=all.find(a=>kindOf(a.id)==='landing'); await lookAt(L.id,L.pens[0].corner,62,2.5,4.5); await e.run(10);
await page.evaluate(() => { const c = window.__handClock, was = c.run.bind(c); window.__every = 0; window.__k = 0; c.run = (n, u) => was(n, window.__every && n === 1 && (++window.__k % window.__every) ? 1 : u) });
const thin = (n) => page.evaluate((n) => { window.__every = n; window.__k = 0 }, n);
await e.move(1100,40); await thin(3); await e.film('quiet-close',3); await e.run(300); await thin(0); r.push(await e.cut()); r.push(await count()); await lookAt(L.id,L.pens[0].corner,230,4,4); await e.run(10); await s('quiet-zone'); await lookAt(L.id,L.pens[1].corner,24,2,4.4); await s('quiet-closest'); r.push((await words()).slice(0,200)); return r.join('\n')
