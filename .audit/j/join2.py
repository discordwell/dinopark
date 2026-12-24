import re
def sub(p, pairs):
    s=open(p).read()
    for a,b in pairs:
        assert s.count(a)==1, (p, s.count(a), a[:100])
        s=s.replace(a,b)
    open(p,'w').write(s)
sub('src/core/data/mapNight.ts',[("step: 1.1, on: 4.2, /**","step: 1.1, away: 4.2, /**"),("goes on along the road, `on` metres past","goes on along the road, `away` metres past")])
sub('src/core/breach/gateLeave.ts',[
("input, GATE_LEAVE.free.on) ? b.tick","input, GATE_LEAVE.free.away) ? b.tick"),
])
sub('src/core/journey/gates.ts',[("input, GATE_LEAVE.free.on)","input, GATE_LEAVE.free.away)")])
s=open('src/core/breach/gateLeave.ts').read()
print(re.findall(r"import .*vec2.*|import .*aloft.*",s))
s=re.sub(r"import \{([^}]*)\} from '../geom/vec2.ts'",lambda m:"import {"+m.group(1).replace(" add,"," add,",1).replace("distance,","distance, forward,",1)+"} from '../geom/vec2.ts'",s,count=1)
s=s.replace("import { stooped } from './stoop.ts'\n","import { stooped } from './stoop.ts'\nimport { aloft } from './aloft.ts'\n",1)
open('src/core/breach/gateLeave.ts','w').write(s)
s=open('src/core/breach/mapNight.ts').read()
m=re.search(r"import \{([^}]*)\} from '../data/mapNight.ts'",s); print(m.group(0)[:200])
s=s.replace(m.group(0),m.group(0).replace("import {","import { GATE_LEAVE,",1),1)
open('src/core/breach/mapNight.ts','w').write(s)
