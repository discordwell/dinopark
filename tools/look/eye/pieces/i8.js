// A path pulled, a pen in the hand, a coaster from its tile to its last piece. Money is lent for it: the pictures are of the hand and not of the purse.
const r=[]; const all=await areas(); const L=all.find(a=>kindOf(a.id)==='landing');
await e.state('(()=>{const g=__areas.run();g.isle={...g.isle,cashM:300}})()');
const free=async()=>JSON.parse(await e.state(`JSON.stringify((()=>{const a=__areas.isle().areas.find(a=>a.id===${JSON.stringify(L.id)}).site;return [...a.kind].map((k,i)=>k)})())`));
const kind=await free(); const { KIND } = await import(S+'frontback/park.ts'); r.push(JSON.stringify(KIND));
const pathCell=kind.findIndex((k,i)=>k===KIND.path&&xOf(i)<W-6&&[1,2,3,4].every(d=>kind[i+d]===KIND.open||kind[i+d]===0)); r.push('path from '+pathCell);
await shut();
if (pathCell>=0) { await lookAt(L.id,pathCell,130); await sign('sign:houses'); await e.run(4); r.push(await e.press('Path')); await e.run(3); const p=await pageOf(L.id,pathCell); P.film=true; await e.move(p.x,p.y); await page.mouse.down(); await e.run(2); for (const d of [1,2,3,4]) { const q=await pageOf(L.id,pathCell+d); await e.move(q.x,q.y,2) } await s('50-path-pulled'); r.push(await hand()); await page.mouse.up(); await e.run(6); P.film=false; await s('51-path-laid'); await shut() }
await e.state(`(__areas.enter(${JSON.stringify(L.id)}))`); await e.run(20); await sign('sign:animals'); await e.run(4); r.push(await e.press('Stegosaurus')); let best=null;
for (let i=0;i<kind.length&&!best;i+=7) { const q=await pageOf(L.id,i); if (q.x<80||q.x>1200||q.y<60||q.y>520) continue; await page.mouse.move(q.x,q.y); P.where=[q.x,q.y]; await e.run(1); const h=await hand(); if (/earns|guests/i.test(h)) { best=q; r.push(h) } }
await s('52-pen-in-hand'); if (best) { await e.click(best.x,best.y); await e.run(10); await s('53-pen-laid') } await shut();
await sign('sign:rides'); await e.run(4); r.push(await e.press('Coaster')); await e.run(4); await s('54-coaster-tile'); let st=null;
for (let i=0;i<kind.length&&!st;i+=5) { const q=await pageOf(L.id,i); if (q.x<80||q.x>1200||q.y<60||q.y>520) continue; await page.mouse.move(q.x,q.y); P.where=[q.x,q.y]; await e.run(1); const h=await hand(); if (/\$/.test(h)&&!/no room|not|stop/i.test(h)) { st=q; r.push(h) } }
await s('55-coaster-station'); if (st) { await e.click(st.x,st.y); await e.run(8); await s('56-coaster-first'); r.push(await hand());
 for (const [dx,dy,n] of [[90,40,57],[190,60,58],[240,-30,59]]) { await e.move(st.x+dx,st.y+dy); await e.run(4); await s(n+'-coaster-pull'); r.push(await hand()); await e.click(st.x+dx,st.y+dy); await e.run(6) } await s('60-coaster-pieces'); r.push(await words()); r.push(await e.buttons()) }
return r.join('\n')
