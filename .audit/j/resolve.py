import re
def res(p, new):
    s=open(p).read()
    blocks=re.findall(r"<<<<<<< HEAD\n(.*?)=======\n(.*?)>>>>>>> origin/main\n",s,flags=re.S)
    assert len(blocks)==len(new),(p,len(blocks))
    it=iter(new)
    s=re.sub(r"<<<<<<< HEAD\n(.*?)=======\n(.*?)>>>>>>> origin/main\n",lambda m:next(it)(m.group(1),m.group(2)),s,flags=re.S)
    open(p,'w').write(s)
res('src/contract/breach.ts',[lambda a,b:a.replace("import type { Vec2 } from '../core/geom/vec2.ts'\n",'')+b])
res('src/contract/way.ts',[lambda a,b:''.join(l+'\n' for l in a.split('\n')[:2])+b])
res('src/core/breach/animals/follows.ts',[lambda a,b:b.replace("% TICK_HZ === 0","% (f.pace === undefined ? TICK_HZ : TICK_HZ / 3) === 0")])
res('src/core/breach/hits.ts',[lambda a,b:a.replace("doorSnapshot(level, b.cut.player, b.cut.tick)","doorSnapshot(level, b.cut.player, b.cut.tick, b.hits)")])
res('src/core/scripted/mapReader.ts',[lambda a,b:''.join(l+'\n' for l in a.split('\n')[:3])+b])
def eye(a,b):
    return "  const eye = jeepEye(level, b, carriedEye(b, v3(b.player.at.x, eyeHeightOf(b.player) + (b.player.underground === null ? feetOf(level, b.player) : 0) + eyeDrop(level, b) - LANDS.most * landing(b), b.player.at.z)))\n"
def gate(a,b):
    b=b.replace("way.leaving?.dark !== true ? 'open'","way.leaving?.dark !== true && way.shutting?.open !== 0 ? 'open'")
    i=b.index("      const half = TOWN_GATE.gap.half"); 
    return b[:i]+"      entities.push(...leavesOf('way:gate', level.way.town.gate, parted, way.leaving?.give ?? 0))\n"
res('src/core/view/firstPersonView.ts',[eye,gate])
