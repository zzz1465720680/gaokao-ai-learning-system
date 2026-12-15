"""Explicit, auditable links only. Official-paper tasks are not silently substituted."""
BINDINGS={}
def teach(tid,kids,count=None):
    BINDINGS[tid]={'kind':'teach','knowledge_ids':kids.split(),'count':count}
def drill(tid,kids,count):
    BINDINGS[tid]={'kind':'drill','knowledge_ids':kids.split(),'count':count}
def materials(tid,mids):
    BINDINGS[tid]={'kind':'materials','material_ids':mids.split()}
G=lambda ns:' '.join('GRAM-'+n for n in ns.split())
teach('d8-b2-t0',G('0001 0002 0201'),4)
teach('d9-b1-t0',G('0001 0002'),6)
teach('d9-b1-t1',G('0002'),6)
teach('d9-b1-t2',G('0201 0202'),6)
teach('d10-b1-t0',G('0203 0204'),6)
teach('d10-b1-t1',G('0003 0205 0206'),6)
drill('d10-b1-t2',G('0003 0201 0202 0203 0204 0205 0206'),20)
teach('d11-b1-t0',G('0004 0009 0010'),6)
teach('d11-b1-t1',G('0005 0006 0007 0008'),6)
drill('d11-b1-t2',G('0004 0005 0006 0007 0008 0009 0010'),20)
teach('d12-b1-t0',G('0011'),4)
teach('d12-b1-t1',G('0012'),4)
drill('d12-b1-t2',G('0011 0012 0007 0008'),20)
teach('d13-b1-t0',G('0013'),4)
teach('d13-b1-t1',G('0010'),4)
drill('d13-b1-t2',G('0004 0005 0006 0007 0008 0009 0010 0011 0012 0013'),25)
teach('d14-b1-t0',G('0101 0102 0103 0104 0105'),6)
teach('d14-b1-t1',G('0106 0107'),4)
drill('d14-b1-t2',G('0101 0102 0103 0104 0105 0106 0107'),20)
teach('d16-b1-t0',G('0106'),4)
teach('d16-b1-t1',G('0114'),4)
drill('d16-b1-t2',G('0101 0106 0107 0112 0114'),20)
teach('d17-b1-t0',G('0108 0109'),6)
teach('d17-b1-t1',G('0110 0111 0113'),6)
drill('d17-b1-t2',G('0101 0108 0109 0110 0111 0112 0113'),20)
teach('d18-b1-t0',G('0112'),4)
drill('d18-b1-t1',G('0101 0102 0103 0104 0105 0106 0107 0108 0109 0110 0111 0112 0113 0114'),25)
teach('d18-b1-t2',G('0113'),4)
# These later tasks are actual concept teaching, not renamed true-paper exercises.
for tid,kids in {
'd19-b1-t0':'FILL-0001 FILL-0002 FILL-0003',
'd21-b1-t0':'FILL-0004 GRAM-0112',
'd24-b1-t0':'FILL-0005 GRAM-0501','d24-b1-t1':'VOC-0023 VOC-0024','d25-b1-t0':'VOC-0024 GRAM-0501',
'd26-b1-t0':'FILL-0008 GRAM-0301','d26-b1-t1':'GRAM-0301','d26-b1-t2':'GRAM-0304 FILL-0009',
'd28-b1-t0':'FILL-0010 GRAM-0302 READ-0002','d28-b1-t1':'GRAM-0201 GRAM-0203 FILL-0011',
'd30-b1-t0':'GRAM-0202 GRAM-0203','d31-b1-t0':'GRAM-0003 GRAM-0013','d31-b1-t1':'FILL-0012 WRITE-0023','d31-b1-t2':'GRAM-0003',
'd32-b1-t0':'WRITE-0001','d32-b1-t1':'WRITE-0002 WRITE-0004','d34-b1-t0':'WRITE-0005','d34-b1-t1':'WRITE-0006',
'd35-b1-t0':'WRITE-0007 WRITE-0008','d37-b1-t0':'WRITE-0009 WRITE-0010','d38-b1-t0':'WRITE-0011',
'd39-b1-t0':'WRITE-0012','d39-b1-t2':'WRITE-0032',
'd44-b1-t0':'READ-0001','d44-b1-t1':'READ-0001 READ-0003','d45-b1-t0':'READ-0003',
'd47-b1-t0':'READ-0009 READ-0010 READ-0011','d47-b1-t2':'READ-0009',
'd49-b1-t0':'READ-0012 READ-0013','d49-b1-t2':'READ-0013',
'd53-b1-t0':'READ-0005 READ-0006','d53-b1-t1':'READ-0007','d54-b1-t0':'READ-0015',
'd56-b1-t0':'READ-0008','d56-b1-t2':'READ-0008 VOC-0043',
'd59-b1-t0':'READ-0014','d59-b1-t1':'READ-0014','d59-b1-t2':'READ-0014',
'd61-b1-t0':'READ-0020','d61-b1-t1':'READ-0020 CLOZE-0004','d62-b1-t0':'CLOZE-0002 CLOZE-0003','d62-b1-t1':'READ-0021',
'd65-b1-t0':'READ-0021','d65-b1-t1':'READ-0021',
'd67-b1-t0':'CLOZE-0001','d67-b1-t1':'CLOZE-0002','d68-b1-t0':'CLOZE-0003','d68-b1-t1':'CLOZE-0003',
'd70-b1-t0':'CLOZE-0004','d70-b1-t1':'CLOZE-0005','d72-b1-t0':'CLOZE-0006','d72-b1-t1':'CLOZE-0008',
'd74-b1-t0':'CLOZE-0007','d74-b1-t1':'CLOZE-0007','d75-b1-t0':'CLOZE-0007','d75-b1-t2':'CLOZE-0007',
'd77-b1-t0':'VOC-0021 VOC-0022','d80-b1-t1':'CLOZE-0001',
'd95-b1-t0':'READ-0004 GRAM-0002','d98-b1-t0':'WRITE-0028','d100-b1-t0':'WRITE-0028 WRITE-0029',
'd102-b1-t0':'WRITE-0029','d102-b1-t2':'WRITE-0029','d103-b1-t0':'WRITE-0029','d104-b1-t0':'WRITE-0029',
'd105-b1-t1':'WRITE-0029 WRITE-0032','d107-b1-t0':'WRITE-0030','d108-b1-t0':'WRITE-0030 WRITE-0031',
'd111-b1-t0':'WRITE-0031','d112-b1-t0':'WRITE-0031','d115-b1-t0':'WRITE-0032','d117-b1-t0':'WRITE-0033',
'd137-b1-t0':'WRITE-0029','d138-b1-t0':'WRITE-0012 WRITE-0030','d144-b1-t0':'READ-0015','d146-b1-t0':'READ-0015',
'd153-b1-t0':'LISTEN-0002','d156-b1-t0':'LISTEN-0008 LISTEN-0013','d157-b1-t0':'LISTEN-0005',
}.items():teach(tid,kids,None)
for day,setno in [(9,1),(11,2),(13,3),(17,4)]:
    materials(f'd{day}-b2-t0',' '.join(f'CL-{setno:02}-{i:02}' for i in range(1,11)))
for day,n in [(10,1),(12,3),(14,5),(16,7),(18,9),(20,11)]:
    materials(f'd{day}-b2-t0',f'CR-{n:02} CR-{n+1:02}')
for tid,ids in {
'd4-b1-t2':'CC-01','d7-b1-t0':'CR-01 CR-02 CC-01','d7-b1-t1':'CN-01',
'd19-b1-t2':'CF-01','d20-b1-t0':'CF-02 CF-03','d21-b1-t2':'CF-04','d23-b1-t0':'CF-05 CF-06',
'd32-b1-t2':'CW-01 CW-02 CW-03','d33-b1-t0':'CW-01','d34-b1-t3':'CW-06',
'd35-b1-t1':'CW-02 CW-01','d37-b1-t1':'CW-03 CW-04','d38-b1-t1':'CW-05',
'd40-b1-t0':'CF-01 CF-02','d41-b1-t0':'CF-03 CF-04','d42-b1-t0':'CF-05 CF-06',
'd80-b1-t0':'CC-01','d86-b1-t0':'CC-02 CC-03','d87-b1-t0':'CC-04 CC-01',
'd98-b1-t1':'CN-01 CN-02','d103-b1-t1':'CN-01 CN-02','d104-b1-t1':'CN-02 CN-03','d105-b1-t0':'CN-01',
'd114-b1-t0':'CN-02','d116-b1-t0':'CN-03','d122-b1-t0':'CW-06','d123-b1-t0':'CW-07','d124-b1-t0':'CW-09',
'd128-b1-t0':'CN-01','d129-b1-t0':'CN-02','d130-b1-t0':'CN-03',
'd144-b1-t1':'CG-01 CG-02','d145-b1-t0':'CG-02 CG-03',
}.items():materials(tid,ids)
# Tasks with fixed counts are not silently fulfilled with fewer examples or a different output.
# These need specific variants or the learner's own writing, so leave original tasks intact.
for tid in ['d32-b1-t2','d98-b1-t1','d103-b1-t1','d104-b1-t1','d86-b1-t0','d87-b1-t0','d144-b1-t1']:
    BINDINGS.pop(tid,None)
