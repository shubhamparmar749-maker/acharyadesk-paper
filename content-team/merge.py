#!/usr/bin/env python3
"""python3 content-team/merge.py <pack id> <new version> <updatedAt> draft.json...  -> adds checked questions to a pack"""
import json,sys,re,random,collections
pid,ver,at,*files=sys.argv[1:]
P=f'public/packs/{pid}.json'; M='public/packs-manifest.json'
d=json.load(open(P)); m=json.load(open(M)); have={q['id'] for q in d['questions']}
FIX=re.compile(r'બંને|બન્ને|તમામ|એકપણ|એક પણ|નહીં|નહિ|ઉપર|આપેલ|ઉપરોક્ત'); new=[]
for f in files: new+=json.load(open(f))
assert not have&{q['id'] for q in new}, 'ids already in pack'
rnd=random.Random(pid+ver); byc=collections.defaultdict(list)
for q in new:
    if q['cat']=='mcq': byc[q['ch']].append(q)
for ch,l in byc.items():                       # spread right answers evenly over A-D
    free=[q for q in l if not any(FIX.search(o) for o in q['opts'])]
    want=[i%4 for i in range(len(free))]; rnd.shuffle(want)
    for q,w in zip(free,want):
        t=[o[4:] for o in q['opts']]; a=q['ans'][4:]; rest=[x for x in t if x!=a]; assert len(rest)==3,q['id']
        rnd.shuffle(rest); rest.insert(w,a); q['opts']=[f'({"ABCD"[i]}) {x}' for i,x in enumerate(rest)]; q['ans']=q['opts'][w]
order={'mcq':0,'fib':1,'tf':2,'theory':3,'sum':4}
d['questions']=sorted(d['questions']+new,key=lambda q:(q['ch'],order[q['cat']]))   # stable: old ones stay first
d['version']=ver; d['updatedAt']=at
raw=json.dumps(d,ensure_ascii=False,separators=(',',':')); open(P,'w').write(raw)
e=next(p for p in m['packs'] if p['id']==pid); e['version']=ver; e['updatedAt']=at; e['questionsCount']=len(d['questions'])
if 'sizeKB' in e: e['sizeKB']=round(len(raw.encode())/1024)
json.dump(m,open(M,'w'),ensure_ascii=False,indent=2); print(pid,len(new),'added, now',len(d['questions']),len(raw.encode())//1024,'KB')
