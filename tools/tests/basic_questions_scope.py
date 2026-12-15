"""Strict test-only inverse of the one-card/two-output basic-question addition."""
from pathlib import Path
import sys
sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
from content import english_basic_questions as F
def project(data,kind):
 from writing_openings_scope import project as before_openings
 if F.canonical(data)!=F.B['sha256'][kind]:data=before_openings(data,kind)
 out=getattr(F,'project_'+kind)(data,False)
 if F.canonical(out)!=F.B['sha256'][kind]:raise ValueError('Unrelated '+kind+' drift outside basic-question scope')
 return out
def baseline_kb(data):return project(data,'kb')
def baseline_course(data):return project(data,'course')
def baseline_teaching(data):return project(data,'teaching')
def baseline_bank(data):return project(data,'bank')
