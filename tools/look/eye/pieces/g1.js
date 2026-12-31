const ALL=[];
ALL.push("== p1\n"+await (async()=>{
const r=[]; r.push(await sign('sign:animals')); await go(12); await shot('tray-animals'); r.push(await e.buttons()); r.push((await e.text()).slice(0,1500)); r.push(JSON.stringify(await run())); return r.join('\n')

})().catch(x=>"FAILED "+x.stack.slice(0,400)));
ALL.push("== p2\n"+await (async()=>{
const r=[]; r.push(await e.press('Triceratops')); await go(8); const a=await at(453); r.push(JSON.stringify(a)); await e.move(a.x+25,a.y); await go(10); await shot('ghost-pen'); r.push((await e.text()).slice(0,1200)); return r.join('\n')

})().catch(x=>"FAILED "+x.stack.slice(0,400)));
ALL.push("== p3\n"+await (async()=>{
const r=[]; const c=await at(453+2+64*0); await e.click(48+25, 354); await go(10); r.push(JSON.stringify(await run())); await go(30); await shot('first-pen'); await e.key('Escape'); await go(300); await shot('first-minute'); r.push((await e.text()).slice(0,700)); r.push(await e.buttons()); return r.join('\n')

})().catch(x=>"FAILED "+x.stack.slice(0,400)));
ALL.push("== p4\n"+await (async()=>{
const r=[]; 
r.push('(his card comes later)'); await go(20); await shot('card-animal'); r.push(await words()); await e.key('Escape'); await go(10);
r.push(await sign('book:inbox')); await go(15); await shot('inbox'); r.push(await words()); await e.key('Escape'); await go(10);
r.push(await sign('book:goals')); await go(15); await shot('goals'); r.push(await words()); await e.key('Escape'); await go(200);
r.push(await put('animals','Stegosaurus',309+64,'stegosaurus')); r.push(await words());
await go(900); r.push(await words()); r.push(await e.buttons());
return r.join('\n')

})().catch(x=>"FAILED "+x.stack.slice(0,400)));
ALL.push("== p5\n"+await (async()=>{
// months 1 and 2: what comes by itself, the garden by hand, a third animal, the keepers' yard.
const r=[];
await go(500); r.push(now()+' '+await words());
r.push(await sign('sign:garden')); await e.run(10); await shot('tray-garden'); r.push((await e.buttons()).split('\n').filter(l=>Number(l.split(',')[1])<680).join(' ; ').slice(0,900));
await e.key('Escape'); r.push(await sign('sign:land')); await e.run(10); await shot('tray-land'); r.push(await words()); await e.key('Escape'); await e.key('Escape');
r.push(await sign('sign:rides')); await e.run(10); await shot('tray-rides'); r.push(await words()); await e.key('Escape'); await e.key('Escape');
await go(1500); r.push(now()+' '+await words()); r.push(JSON.stringify(await run()));
return r.join('\n')

})().catch(x=>"FAILED "+x.stack.slice(0,400)));
ALL.push("== p6\n"+await (async()=>{
// April on: the keepers' yard, what each new thing looks like, a card of a house and of a guest, a hedge laid by hand.
const r=[];
r.push(await sign('sign:houses')); await e.run(10); await shot('tray-houses'); r.push((await e.buttons()).split('\n').filter(l=>Number(l.split(',')[1])<680).join(' ; ').slice(0,900)); await e.key('Escape'); await e.key('Escape');
r.push(await sign('news')); await e.run(20); await shot('news-pressed'); r.push(await words());
await e.key('Escape'); await e.key('Escape'); await go(30);
r.push(await sign('book:inbox')); await go(15); await shot('inbox-2'); r.push(await words()); await e.key('Escape');
r.push(await sign('book:guests')); await go(15); await shot('guests'); r.push(await words()); await e.key('Escape');
r.push(await sign('book:money')); await go(15); await shot('money'); r.push(await words()); await e.key('Escape');
r.push(await sign('book:threat')); await go(15); await shot('threat'); r.push(await words()); await e.key('Escape');
r.push(await e.state('[...document.querySelectorAll("[data-b]")].map(b=>b.dataset.b).join(" ")'));
return r.join('\n')

})().catch(x=>"FAILED "+x.stack.slice(0,400)));
ALL.push("== p7\n"+await (async()=>{
// The third kind the letter asks for, and the gallimimus' yard; money has to come first.
const r=[]; const cash=async()=>(await run()).cash;
await go(1500); r.push(now()+' '+await words());
if (await cash()>6.6) r.push(await put('animals','Gallimimus',464+65,'gallimimus')); r.push(now()+' '+await words());
r.push(await sign('news')); await e.run(12); await shot('news-2'); r.push(await words()); await e.key('Escape'); await e.key('Escape');
r.push(await e.press('=[data-b="do:threat"]')); await e.run(12); await shot('threat'); r.push(await words()); await e.key('Escape');
r.push(JSON.stringify(await run()));
return r.join('\n')

})().catch(x=>"FAILED "+x.stack.slice(0,400)));
ALL.push("== p8\n"+await (async()=>{
// Minutes three to six: the yard for Bruno, a garden by hand, a line drawn over the pens, near by.
const r=[];
const alarm=async()=>{ if (await e.state('!!window.__control')) { r.push('alarm at '+now()); await shot('alarm'); let k=0; r.push(await defend(async(n)=>{ await shot('control-'+n) })); r.push(await words()) } };
await e.keys('a'); await e.run(24); await e.keys(); await e.run(6);
const s0=await run(); r.push(JSON.stringify(s0));
if (!s0.pens.some(p=>p[1]==='gallimimus')) r.push(await put('animals','Gallimimus',464+65,'gallimimus'));
r.push(await put('houses','Keeper yard',480+33,'yard')); r.push(now()+' '+await words());
await go(120); await alarm();
// flowers, a hedge, trees and benches beside the first walk
const near=await at(391+4); r.push('near '+JSON.stringify(near));
for (const [tile,name,pts] of [['Flowers','flowers',[[60,70],[74,77],[88,84]]],['Trees','trees',[[120,40],[150,55]]],['Bench','bench',[[40,96]]]]) {
  if (!(await e.find('=[data-b="sign:garden"][aria-expanded="true"]'))) await sign('sign:garden'); await e.run(6); r.push(await e.press(tile)); await e.run(4);
  for (const [dx,dy] of pts) { await e.click(near.x+dx, near.y+dy); await e.run(4) } await shot('garden-'+name); await e.key('Escape'); await e.run(3);
}
await e.key('Escape'); await e.run(3); await go(400); await alarm();
// near by
await page.mouse.move(near.x,near.y); for (let i=0;i<4;i++) { await page.mouse.wheel(0,-120); await e.run(4) } await e.run(20); await shot('near'); r.push(JSON.stringify(await e.state('__run.viewNow()')));
for (let i=0;i<4;i++) { await page.mouse.wheel(0,120); await e.run(4) } await e.run(20);
r.push(now()+' '+await words()); r.push(JSON.stringify(await run()));
return r.join('\n')

})().catch(x=>"FAILED "+x.stack.slice(0,400)));
return ALL.join("\n")
