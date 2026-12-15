import sys,tempfile,threading,unittest
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'server'))
from chinese_requests import RequestJournal
class Tests(unittest.TestCase):
 def test_late_completion_cannot_resurrect_clear(self):
  with tempfile.TemporaryDirectory() as p:
   a=RequestJournal(p+'/r.sqlite');gate=threading.Event();started=threading.Event();results=[]
   def invoke(): started.set();gate.wait(3);return {'ok':True,'data':{'content':'private result'}}
   t=threading.Thread(target=lambda:results.append(a.run('s','r','fp',invoke)));t.start();self.assertTrue(started.wait(1))
   with self.assertRaises(RuntimeError): RequestJournal(p+'/r.sqlite')
   with a.db() as db: db.execute("UPDATE requests SET status='cleared',response=NULL WHERE request_id='r'")
   gate.set();t.join(3)
   self.assertEqual(a.status('s','r')['error']['kind'],'request_cleared','cleared content resurrected by late completion')
   a.close()
 def test_repeated_status_does_not_keep_connections(self):
  import gc,os
  if not os.path.exists('/proc/self/fd'): self.skipTest('requires Linux fd count')
  with tempfile.TemporaryDirectory() as p:
   j=RequestJournal(p+'/r.sqlite');gc.collect();gc.disable()
   try:
    before=len(os.listdir('/proc/self/fd'))
    for i in range(150): j.status('s','missing')
    after=len(os.listdir('/proc/self/fd'))
    self.assertLessEqual(after,before+3,'sqlite connection leaked until garbage collection')
   finally:gc.enable();gc.collect();j.close()
if __name__=='__main__':unittest.main()
