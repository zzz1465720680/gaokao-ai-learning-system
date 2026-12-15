"""Import the user's supplied PDF table, retaining source row and page references."""
import json,hashlib,shutil,sys
from pathlib import Path
import pdfplumber
ROOT=Path(__file__).resolve().parents[1]
source=Path(sys.argv[1]) if len(sys.argv)>1 else ROOT/'assets/materials/basic700-source.pdf'
target=ROOT/'assets/materials/basic700-source.pdf'
target.parent.mkdir(parents=True,exist_ok=True)
if source.resolve()!=target.resolve():shutil.copyfile(source,target)
groups=['名词、代词','动词','形容词、副词','冠词、介词、数词']
words=[];group=-1;previous=0
with pdfplumber.open(target) as pdf:
 for page_num,page in enumerate(pdf.pages,1):
  for table in page.extract_tables():
   for row in table:
    if len(row)<3 or not row[0] or not row[0].strip().isdigit():continue
    num=int(row[0])
    if num==1:group+=1;previous=0
    if num!=previous+1:raise ValueError(f'Non-sequential source rows: page {page_num}, row {num}')
    previous=num
    word=' '.join((row[1] or '').split());meaning=' '.join((row[2] or '').split())
    if not word or not meaning:raise ValueError('Empty word or meaning')
    wid=f'WORD700-G{group+1}-{num:04}'
    words.append(dict(word_id=wid,sense_id=wid+'-SOURCE-SENSES',headword=word,
      meaning=meaning,related=' '.join((row[3] or '').split()),group=groups[group],
      source_page=page_num,source_row=num,source_file='assets/materials/basic700-source.pdf',
      source_type='USER_PROVIDED_PDF',verification_status='STRUCTURE_OK',
      note='原词表释义组，可能含多个词义；提取不等于独立内容审校。'))
if len(words)!=700 or len({w['word_id'] for w in words})!=700:raise ValueError('Source row count mismatch')
data=dict(source_name='02 标准版FREE高考英语700基础词汇表',source_sha256=hashlib.sha256(target.read_bytes()).hexdigest(),
 version='source-import-1',total_rows=len(words),words=words)
dest=ROOT/'tools/worddata/basic700.json';dest.parent.mkdir(exist_ok=True)
dest.write_text(json.dumps(data,ensure_ascii=False,indent=2),encoding='utf-8')
print('Imported 700 source rows, sequential indices verified across four groups.')
