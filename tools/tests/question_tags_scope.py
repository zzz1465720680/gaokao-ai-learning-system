"""Strict test-only inverse of the one-card, zero-question outline addition."""
from pathlib import Path
import sys
sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
from content import english_question_tags as Q
def project(data,kind):
 if Q.canonical(data)!=Q.B['sha256'][kind]:
  from basic_questions_scope import project as before_forms
  data=before_forms(data,kind)
 fn={'kb':Q.project_kb,'course':Q.project_course,'teaching':Q.project_teaching,'bank':Q.project_bank}[kind]
 out=fn(data,False)
 if Q.canonical(out)!=Q.B['sha256'][kind]:raise ValueError('Unrelated '+kind+' drift outside question-tag scope')
 return out
def baseline_kb(data):return project(data,'kb')
def baseline_course(data):return project(data,'course')
def baseline_teaching(data):return project(data,'teaching')
def baseline_bank(data):return project(data,'bank')
def baseline_runtime_bytes(path,raw):
 if path!='js/ui/pages-teaching.js':return raw
 from biology_units_scope import baseline_runtime_bytes as before_units_ui
 raw=before_units_ui(path,raw)
 add="    if(l.practice_status==='EXPLANATION_ONLY' && !qs.length)return h('div.explanation-only-practice',[p(l.practice_gap || '本课暂未配套独立练习，可以先看完整示范并记录自己的理解。','teaching-lead'),p('尚未提供正式检测；自评和已读记录不会换算成掌握分。','hint')]);\n"
 text=raw.decode()
 if text.count(add)!=1:raise ValueError('Question-tag explanation-only UI drift')
 previous=text.replace(add,'',1)
 if previous!=Q.B['runtime_before'][path]:raise ValueError('Unrelated teaching UI drift')
 return previous.encode()
