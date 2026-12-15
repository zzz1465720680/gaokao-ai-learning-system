"""Existing bisection topic: explain interval updates, stopping and a fixed flow demo."""
from pathlib import Path
from copy import deepcopy
from fractions import Fraction
import json
HERE=Path(__file__).parent;D=json.loads((HERE/'math_bisection_revision.json').read_text());B=json.loads((HERE/'math_bisection_baseline.json').read_text())
KID=D['knowledge_id'];VERSION=D['version'];KEY='math_bisection_extension'
QIDS=['Q-MATH-FUNC-0018-TR-03','Q-MATH-FUNC-0018-TE-02']
def source_record():return dict(deepcopy(D['source']),subject='math',supports=[KID],scope='已有二分法知识点的程序框图、区间更新和误差控制；不新增卡片或练习题。')
def validate(guide,math):
 if guide.get('subject')!='math' or guide.get('source_examples_first') is not True:raise ValueError('Bisection display metadata drift')
 if len(guide.get('examples',[]))!=2 or sum(len(e.get('steps',[])) for e in guide['examples'])!=13:raise ValueError('Bisection example scope drift')
 if guide.get('review_question_ids')!=QIDS or guide.get('example_review_question_ids')!=[[QIDS[0]],[]]:raise ValueError('Bisection reference mapping drift')
 if next((c for c in math['cards'] if c['id']==KID),None)!=B['math_card'] or {k:q for k,q in math['questions'].items() if q['knowledge_id']==KID}!=B['math_questions']:raise ValueError('Bisection original card/questions drift')
 if guide.get('diagram',{}).get('visual')!={'kind':'bisection-workflow','function':'x²−2','a':1,'b':2,'epsilon':0.03125,'max_halvings':4,'source':'fixed-authored-demo'}:raise ValueError('Only the validated fixed bisection model is supported')
def exact_trace():
 a,b=Fraction(1),Fraction(2);epsilon=Fraction(1,32);rows=[]
 for n in range(5):
  c=(a+b)/2;fa=a*a-2;fb=b*b-2;fc=c*c-2;error=(b-a)/2
  rows.append(dict(n=n,a=str(a),b=str(b),c=str(c),fa=str(fa),fb=str(fb),fc=str(fc),width=str(b-a),error=str(error),stop='exact' if fc==0 else 'width' if error<=epsilon else 'continue',side='left' if fa*fc<0 else 'right'))
  if fc==0 or error<=epsilon:break
  if fa*fc<0:b=c
  else:a=c
 return rows

def record():return {'version':VERSION,'knowledge_id':KID,'expanded_existing_examples':2,'new_knowledge_points':0,'new_questions':0,'worked_steps':13,'review_question_ids':QIDS,'example_review_question_ids':D['guide']['example_review_question_ids'],'fixed_exact_trace':exact_trace(),'human_reviewed':False}
def extended_meta():
 out=deepcopy(B['science_meta']);out['lessons']+=1;out['worked_examples']+=2;out['worked_steps']+=13;out['native_diagrams']+=1;out['outline_deepened_ids']=out.get('outline_deepened_ids',[])+[KID];out['recovery_scope']+=' Later outline deepening: existing bisection examples, stopping branches and a fixed four-halving demonstration.';return out

def extend_guides(data,math):
 if data.get('version')!=B['science_version'] or data.get('meta')!=B['science_meta'] or KID in data['guides']:raise ValueError('Unknown bisection baseline')
 validate(D['guide'],math)
 out=deepcopy(data);out['guides'][KID]=deepcopy(D['guide']);out['sources'].append(source_record());out['meta']=extended_meta();out['version']+='+'+VERSION;out[KEY]=record();return out
