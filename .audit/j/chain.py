import re,os,sys
exec(open('.audit/j/cycles.py').read().split("sys.setrecursionlimit")[0])
from collections import deque
a,b=sys.argv[1:3]
ban=set(sys.argv[3:])
pre={a:None};q=deque([a])
while q:
    v=q.popleft()
    if v==b: break
    for w in sorted(g.get(v,())):
        if w in g and w not in pre and w not in ban: pre[w]=v;q.append(w)
p=[];v=b if b in pre else None
while v: p.append(v);v=pre[v]
print(' <- '.join(p) or 'none')
