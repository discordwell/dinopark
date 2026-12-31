const S=process.cwd() + '/src/core/';
const { areaSpec, kindOf } = await import(S+'data/areas.ts'); const { W, xOf, yOf, cellOf } = await import(S+'frontback/park.ts');
const M = 24;
const areas = async () => JSON.parse(await e.state('JSON.stringify(__areas.isle().areas.map(a=>({id:a.id,pens:a.site.pens.map(p=>({id:p.id,species:p.species,corner:p.corner,name:p.name})),b:a.site.buildings.map(b=>({kind:b.kind,corner:b.corner})),resorts:(a.resorts??[]).map(r=>({corner:r.corner,side:r.side})),nursery:a.nursery?{corner:a.nursery.corner}:null,parties:0})))'));
const first = async (kind) => (await areas()).find((a) => kindOf(a.id) === kind);
const pageOf = async (id, c, dx = 0.5, dy = 0.5) => JSON.parse(await e.state(`JSON.stringify(__areas.pageOf(${areaSpec(id).x + (xOf(c) + dx) * M},${areaSpec(id).z + (yOf(c) + dy) * M}))`));
const lookAt = async (id, c, half, dx = 0.5, dy = 0.5) => { await e.state(`(__areas.enter(${JSON.stringify(id)}),__areas.look({x:${areaSpec(id).x + (xOf(c) + dx) * M},z:${areaSpec(id).z + (yOf(c) + dy) * M},half:${half}}))`); await e.run(4) };
const s = async (n) => { await e.run(2); return e.shot(n) };
const shut = async () => { for (let i = 0; i < 4; i++) { if (!(await e.find('=[data-b][aria-expanded="true"]')) && !(await e.state('__areas.zones().full'))) break; await e.key('Escape'); await e.run(2) } };
