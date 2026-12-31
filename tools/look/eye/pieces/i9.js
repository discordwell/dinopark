// What moves when nobody does anything: the whole island, one zone, close by; ten seconds each at the first speed.
const r=[]; await shut();
const all=await areas(); const L=all.find(a=>kindOf(a.id)==='landing');
// The zones are painted by now: of the frames between two of the film's nothing is drawn.
await page.evaluate(() => { const c = window.__handClock, was = c.run.bind(c); window.__every = 0; window.__k = 0; c.run = (n, u) => was(n, window.__every && n === 1 && (++window.__k % window.__every) ? 1 : u) });
const thin = (n) => page.evaluate((n) => { window.__every = n; window.__k = 0 }, n);
await e.press('=[data-b="clock:1"]'); await e.move(1100,40); await e.run(4);
for (const [name,view] of [['idle-close',[L.pens[0].corner,62,2.5,4.5]],['idle-zone',[L.pens[0].corner,230,4,4]]]) { await lookAt(L.id,...view); await e.run(10); await thin(3); await e.film(name,3); await e.run(300); await thin(0); r.push(await e.cut()); r.push(await words()) }
await e.state('__areas.look({x:1450,z:1100,half:1080})'); await e.run(20); await thin(3); await e.film('idle-whole',3); await e.run(300); await thin(0); r.push(await e.cut()); r.push('control: '+await e.state('!!window.__control'));
// Then the clock stands, and a coaster is drawn from the hill beside the gate, finished, and looked at from near.
await e.press('=[data-b="clock:0"]'); await e.run(4); await e.state('(()=>{const g=__areas.run();g.isle={...g.isle,cashM:300}})()'); await e.state(`__areas.enter(${JSON.stringify(L.id)})`); await e.run(14);
await sign('sign:rides'); await e.run(4); r.push(await e.press('Coaster')); await e.run(4); let st=null;
for (let y=120;y<520&&!st;y+=45) for (let x=300;x<1180&&!st;x+=60) { await page.mouse.move(x,y); P.where=[x,y]; await e.run(1); const h=await hand(); if (/From \$/.test(h)&&!/way|room/i.test(h)) { st={x,y}; r.push(h+' at '+x+','+y) } }
if (st) { await e.click(st.x,st.y); await e.run(6); r.push(await hand()); for (const [dx,dy] of [[90,40],[190,60]]) { await e.click(st.x+dx,st.y+dy); await e.run(6) } r.push(await e.press('Finish the track')); await e.run(14); await s('61-coaster-finished'); r.push(await words()); r.push((await e.buttons()).split('\n').filter(l=>Number(l.split(',')[1])<680).join(' ; '));
 const c=JSON.parse(await e.state('JSON.stringify(__areas.isle().areas.map(a=>[a.id,(a.site.coasters??[]).map(c=>c.station.corner)]).filter(x=>x[1].length))')); r.push(JSON.stringify(c)); if (c[0]) { await shut(); await lookAt(c[0][0],c[0][1].at(-1),100,4,3); await e.press('=[data-b="clock:1"]'); await e.run(50); await s('62-coaster-near') } else { await shut(); await s('62-coaster-plan') } }
return r.join('\n')
