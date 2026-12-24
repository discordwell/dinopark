import re,os,sys
root='src'; g={}
for d,_,fs in os.walk(root):
    for f in fs:
        if not f.endswith('.ts') or f.endswith('.test.ts'): continue
        p=os.path.join(d,f); s=open(p).read(); out=set()
        for m in re.finditer(r"^(?:import|export)\s+(type\s+)?([^;'\"]*?)from\s+'(\.[^']+\.ts)'",s,flags=re.M):
            if m[1]: continue
            names=m[2]
            inner=re.search(r'\{(.*)\}',names,flags=re.S)
            if inner and all(x.strip().startswith('type ') or not x.strip() for x in inner[1].split(',')) and names.strip().startswith('{'): continue
            out.add(os.path.normpath(os.path.join(d,m[3])))
        g[p]=out
sys.setrecursionlimit(20000)
idx={};low={};st=[];on=set();n=[0];sccs=[]
def dfs(v):
    idx[v]=low[v]=n[0];n[0]+=1;st.append(v);on.add(v)
    for w in g.get(v,()):
        if w not in g: continue
        if w not in idx: dfs(w);low[v]=min(low[v],low[w])
        elif w in on: low[v]=min(low[v],idx[w])
    if low[v]==idx[v]:
        c=[]
        while True:
            w=st.pop();on.discard(w);c.append(w)
            if w==v: break
        if len(c)>1: sccs.append(c)
for v in list(g):
    if v not in idx: dfs(v)
for c in sorted(sccs,key=len): print(len(c),' '.join(sorted(c))[:1800])
