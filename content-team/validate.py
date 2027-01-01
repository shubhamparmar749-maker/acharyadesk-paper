#!/usr/bin/env python3
"""python3 content-team/validate.py draft.json existing.json [--extra]  -> OK or a list of problems"""
import json,re,sys,collections,difflib
NEED={'mcq1':25,'fib1':8,'tf1':8,'m2':8,'m3':6,'m4':4}
draft=json.load(open(sys.argv[1])); old=json.load(open(sys.argv[2])); bad=[]
def e(i,m): bad.append(f'{i}: {m}')
TOK=re.compile(r'\[\[(f|sup|sub|rt|vec|lin|bar)\|((?:(?!\[\[|\]\]).)*)\]\]',re.S)
def tokens(i,s):
    t=s
    while True:
        def f(m):
            if m[1]=='f' and m[2].count('|')!=1: e(i,'fraction needs num|den: '+m[0])
            if m[1]!='f' and '|' in m[2]: e(i,'too many parts: '+m[0])
            if not m[2].strip('| '): e(i,'empty token')
            return 'x'
        n=TOK.sub(f,t)
        if n==t: break
        t=n
    if '[[' in t or ']]' in t: e(i,'broken token near '+t[max(0,t.find('[[')-10):][:50])
    for rx,m in ((r'\\[a-zA-Z(\[]','LaTeX'),(r'\$','dollar sign'),(r'</?[a-z]+>','HTML'),(r'https?:','URL'),(r'[\u0900-\u0963\u0966-\u097F]','Devanagari letter'),(r'[\u0AE6-\u0AEF]','Gujarati digit'),(r'\*\*|`','markdown'),(r'sqrt|√','use [[rt|x]]'),(r'\^|_\{','use sup/sub tokens')):
        if re.search(rx,t): e(i,m+': '+str(re.search(rx,t)[0]))
norm=lambda s:re.sub(r'[^\u0A80-\u0AFFa-zA-Z0-9]+','',s).lower()
ids=set(); stems={}; cnt=collections.defaultdict(collections.Counter); pos=collections.Counter()
for o in old: stems[norm(o['q'])]=o['id']
for q in draft:
    i=q.get('id','?')
    if i in ids: e(i,'duplicate id')
    ids.add(i)
    if set(q)-{'id','subject','ch','cat','defaultMarks','q','opts','ans','exp','exam','level','fig','figA'}: e(i,'extra keys')
    for k in ('q','ans','exp'):
        if not str(q.get(k,'')).strip(): e(i,'empty '+k)
        else: tokens(i,q[k])
    c,m=q.get('cat'),q.get('defaultMarks')
    if not q.get('subject') or not isinstance(q.get('ch'),int): e(i,'subject/ch')
    if c in('mcq','fib','tf'):
        if m!=1: e(i,'marks must be 1')
        cnt[q['ch']][c+'1']+=1
    elif c in('theory','sum') and m in(1,2,3,4): cnt[q['ch']][f'm{m}']+=1
    else: e(i,'cat/marks')
    if c=='mcq':
        o=q.get('opts') or []
        if len(o)!=4 or any(not x.startswith(f'({"ABCD"[n]}) ') for n,x in enumerate(o)): e(i,'opts must be (A)..(D)'); continue
        if len({re.sub(r'\s','',x[4:]) for x in o})<4: e(i,'options not distinct')
        for x in o: tokens(i,x)
        if q['ans'] not in o: e(i,'ans not an option')
        else: pos['ABCD'[o.index(q['ans'])]]+=1
        if re.search(r'વિકલ્પ\s*\(?[A-D]',q['exp']): e(i,'exp names an option letter')
    elif 'opts' in q: e(i,'opts only for mcq')
    if q.get('exam','board') not in('board','gujcet','jee','neet') or q.get('level','easy') not in('easy','medium','hard'): e(i,'exam/level')
    if c=='fib' and q['q'].count('__________')!=1: e(i,'needs exactly one __________')
    if c=='tf' and q['ans'] not in('ખરું','ખોટું'): e(i,'tf ans')
    if c=='sum' and not all(w in q['ans'] for w in('આપેલ માહિતી:','સૂત્ર:','ગણતરી:','જવાબ:')): e(i,'sum needs the 4 labelled parts')
    if not q.get('fig') and re.search(r'આકૃતિ(માં| મુજબ| પરથી)',q['q']): e(i,'depends on a figure')
    n=norm(q['q'])
    for s,j in stems.items():
        if s==n or (abs(len(s)-len(n))<0.12*len(n)+2 and c not in('sum',) and difflib.SequenceMatcher(None,s,n,autojunk=False).quick_ratio()>.95 and difflib.SequenceMatcher(None,s,n,autojunk=False).ratio()>.93): e(i,'near duplicate of '+j)
    stems[n]=i
for ch,k in ({} if '--extra' in sys.argv else cnt).items():   # --extra: a top-up set, any counts
    for t,n in NEED.items():
        if k[t]!=n: bad.append(f'ch {ch}: {t} has {k[t]}, needs {n}')
if pos and max(pos.values())>.4*sum(pos.values()): bad.append(f'answer positions uneven {dict(pos)}')
print('\n'.join(bad) if bad else f'OK {len(draft)} questions')
sys.exit(bool(bad))
