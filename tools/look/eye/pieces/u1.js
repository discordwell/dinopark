// The day's page of an island, for a sheet before and after: open the eye with EYE_ALL=1 and 'areas=1&seed=5&days=14', ilib.js before this. Money is lent for it: the pictures are of the page and not of the purse.
const r=[]; await e.run(6); await e.key(' '); await e.run(2); const all=await areas(), L=all[0], esc=async(n=4)=>{ for (let i=0;i<n;i++) await e.key('Escape'); await e.run(2) };
const who=JSON.parse(await e.state('(()=>{const q=__areas.isle();return JSON.stringify(q.areas.flatMap(a=>a.site.pens.filter(p=>p.name==="Martha").map(p=>[a.id,p.corner])))})()'))[0];
if (who) { await lookAt(who[0],who[1],70,2,2); await e.run(8); await e.shot('u01-at-its-fence') }
await e.state('__areas.run().escape!=null&&__areas.answer()'); await lookAt(L.id,cellOf(14,9),190); await e.run(10); await e.shot('u02-zone');
for (const [t,p] of [['animals',''],['houses','page:build'],['rides','']]) { await esc(); await sign('sign:'+t); await e.run(4); if (p) await e.press(`=[data-b="${p}"]`); await e.run(4); await e.shot('u03-tray-'+t) }
await esc(); await sign('sign:animals'); await e.run(3); await e.press('=[data-b="page:orders"]'); await e.run(30); await e.shot('u04-buyers'); await esc();
const pen=L.pens[1]; await lookAt(L.id,pen.corner,150,2,2); await e.run(4); const q=await pageOf(L.id,pen.corner,1.5,1.5); await e.click(q.x,q.y); await e.run(16); await e.shot('u05-card'); await esc();
await e.press('=[data-b="book:inbox"]'); await e.run(14); await e.shot('u06-inbox'); await esc();
await e.state('(()=>{const g=__areas.run();g.isle={...g.isle,cashM:300}})()'); await lookAt(L.id,cellOf(14,9),190); await e.run(4); await sign('sign:animals'); await e.run(4); await e.press('Stegosaurus'); await e.run(4); let done=false;
for (let y=150;y<520&&!done;y+=50) for (let x=260;x<1150&&!done;x+=80) { await page.mouse.move(x,y); P.where=[x,y]; await page.evaluate(()=>window.__handClock.run(1,1)); if (/guests want|earns/i.test(await hand())) { await e.run(5); await e.shot('u07-pen-in-hand'); done=true } }
await esc(); await e.state('__areas.look({x:1450,z:900,half:900})'); await e.run(12); await e.shot('u08-whole'); r.push((await words()).slice(0,300)); return r.join('\n')
