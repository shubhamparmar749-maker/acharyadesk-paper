#!/usr/bin/env python3
"""python3 content-team/blind.py draft.json blind.json  -> questions without answers, for the independent check"""
import json,sys
json.dump([{k:q[k] for k in('id','ch','cat','defaultMarks','q','opts') if k in q} for q in json.load(open(sys.argv[1])) if q['cat']!='theory'],open(sys.argv[2],'w'),ensure_ascii=False,indent=1)
