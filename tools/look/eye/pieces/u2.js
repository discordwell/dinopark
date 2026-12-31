// The same of the zoo by the gate: 'day=run&seed=5&played=careful&days=9&coasters=good&escape=none', lib.js before this. A coaster from its station to the question, its panel in the tray, the card of one that stands, names on their boards.
const r=[]; await e.key(' '); await e.run(3); const esc=async(n=4)=>{ for (let i=0;i<n;i++) await e.key('Escape'); await e.run(2) };
await e.state('__run.look(0,0,90)'); await e.run(14); for (const p of (await run()).pens.slice(0,4)) { const q=await at(p[2]+31); if (q) { await page.mouse.move(q.x,q.y); P.where=[q.x,q.y]; await e.run(4) } } await e.shot('u11-name');
await e.state('__run.run().park={...__run.run().park,cashM:300}'); await sign('sign:rides'); await e.run(3); await e.press('The Big One'); await e.run(14); await e.shot('u12-ride-card'); await esc(5);
await sign('sign:rides'); await e.run(3); const b=await e.find('Roller coaster')??await e.find('Coaster'); await e.click(b.x,b.y); await e.run(3); let st=null;
for (let y=150;y<520&&!st;y+=45) for (let x=300;x<1180&&!st;x+=70) { await page.mouse.move(x,y); P.where=[x,y]; await page.evaluate(()=>window.__handClock.run(1,1)); const h=await hand(); if (/From \$/i.test(h)&&!/way|room|not/i.test(h)) st={x,y} }
if (st) { await e.click(st.x,st.y); await e.run(5); await e.click(st.x+90,st.y+40); await e.run(5); await e.click(st.x+190,st.y+60); await e.run(5); await e.shot('u13-coaster-drawn'); r.push(await e.press('Finish the track')); await e.run(14); await e.shot('u14-coaster-asked') } await esc(5);
await sign('sign:garden'); await e.run(3); await e.press('Hedge'); await e.move(700,300); await e.run(5); await e.shot('u15-hedge'); await esc();
await e.press('=[data-b="book:guests"]'); await e.run(14); await e.shot('u16-guests'); return r.join('\n')
