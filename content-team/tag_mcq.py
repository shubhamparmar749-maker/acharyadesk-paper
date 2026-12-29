#!/usr/bin/env python3
"""python3 content-team/tag_mcq.py [--force]  -> gives every MCQ an exam pattern (exam) and a level, in all packs
exam: board | gujcet | jee | neet     level: easy | medium | hard
Std 12 Physics ch 1 is tagged by hand (HAND). The rest: difficulty is estimated from the length and number of steps of the
solution and ranked inside each subject; the exam pattern follows the kind of question (fact, numerical, assertion-reason).
A tag that is already there is kept unless --force is given. New MCQs may carry their own exam/level."""
import json,re,sys,glob,hashlib,collections
X={'b':'board','g':'gujcet','j':'jee','n':'neet'}; LV={'e':'easy','m':'medium','h':'hard'}
HAND={}
def hand(pre,s):
    for i,c in enumerate(s.split(),1): HAND[f'{pre}{i:02d}']=(X[c[0]],LV[c[1]])
HAND.update({f'12ph1_m{i}':('board','easy') for i in (1,2,3,4)}); HAND['p12_c1_m2']=('gujcet','easy')
hand('p12c1n_m','be ge ge ge gm bh nm ne be ge bm be gm gm bm be ne be nm be be ne nm nm ne')
hand('p12c1r_m','ge nm ge ne be jm ne be jm bm bh ge ne nm ge gm gm ne gm gm ne nm jm bm nm be je jm gm je nm je gm jm ne nm nm nm nh jm gm')
hand('p12c1d_m','bm gh bh gm nm gh jm je ne nh be je gh nh gh gm bm nm gh nh bh je jh jh ne ne bm nm jh jh jh be bm gm bh jh jh nh je')
FIX={'gujcet':'gujcet','neet':'neet'}
W={ # board, gujcet, jee, neet
 'fact':{'easy':(50,22,8,20),'medium':(25,25,20,30),'hard':(12,16,30,42)},
 'num':{'easy':(20,40,20,20),'medium':(10,35,30,25),'hard':(5,20,50,25)},
 'ar':{l:(0,0,30,70) for l in LV.values()},
 'maths':{'easy':(50,30,20,0),'medium':(25,40,35,0),'hard':(10,25,65,0)},
 'bio':{'easy':(45,25,0,30),'medium':(25,30,0,45),'hard':(15,25,0,60)}}
def score(q):
    e=q.get('exp',''); t=re.sub(r'\[\[\w+\||\]\]|\|',' ',e)
    return min(len(t),420)/60+1.2*min(e.count('='),7)+.8*min(len(re.findall(r'\[\[(?:f|rt)\|',e)),6)+min(len(q['q']),320)/110+1.5*('વિધાન (A)' in q['q'])+.7*('[[rt|' in ''.join(q['opts']))
RECALL=re.compile(r'એકમ|પારિમાણિક|કહેવાય|કહે છે|કોણે|શેના માટે વપરાય|નામ શું|કઈ કસોટી|સૂત્ર કયું')
def kind(q,sub):
    if 'વિધાન (A)' in q['q'] or 'કારણ (R)' in q['q']: return 'ar'
    if sub in('maths','biology'): return 'maths' if sub=='maths' else 'bio'
    return 'num' if re.search(r'\d',q['ans'][4:]) and q.get('exp','').count('=')>=1 else 'fact'
if __name__=='__main__':
    force='--force' in sys.argv; T=collections.Counter()
    for f in sorted(glob.glob('public/packs/*.json')):
        d=json.load(open(f)); sci=re.match(r'std1[12]_(physics|chemistry|maths|biology)$',d['id'])
        for s in d['subjects']:
            M=[q for q in d['questions'] if q['cat']=='mcq' and q['subject']==s['id']]; R=sorted(M,key=lambda q:(score(q),q['id'])); n=len(R)
            for i,q in enumerate(R):
                if q.get('exam') and q.get('level') and not force: continue
                lv='easy' if i<.38*n else 'medium' if i<.78*n else 'hard'
                rec=kind(q,s['id']) in('fact','bio') and RECALL.search(q['q'])
                if lv=='hard' and s['id']!='biology' and score(q)<5.5: lv='medium'     # short one-step solutions are never hard
                if rec and lv=='hard': lv='medium'
                if q['id'] in HAND: q['exam'],q['level']=HAND[q['id']]; continue
                if s['id'] in FIX: ex=FIX[s['id']]
                elif not sci: ex='board'
                else:
                    w=W[kind(q,s['id'])][lv]; h=int(hashlib.md5(q['id'].encode()).hexdigest(),16)%sum(w); ex='board'
                    for k,v in zip(X.values(),w):
                        if h<v: ex=k; break
                        h-=v
                if rec and ex=='jee': ex='neet'
                q['exam'],q['level']=ex,lv
            for q in M: T[q['exam'],q['level']]+=1
        json.dump(d,open(f,'w'),ensure_ascii=False,separators=(',',':'))
    print(sum(T.values()),'MCQs'); [print(f'{x:7}',*[f'{l} {T[x,l]:4}' for l in LV.values()]) for x in X.values()]
