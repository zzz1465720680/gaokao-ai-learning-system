from pathlib import Path
import json
ROOT=Path(__file__).resolve().parents[1]

# 700 基础词表（真实 PDF 提取，来源校验值由回归测试锁定）
data=json.loads((ROOT/'tools/worddata/basic700.json').read_text(encoding='utf-8'))
assert data['total_rows']==len(data['words'])==700
assert len({w['word_id'] for w in data['words']})==700
(ROOT/'js/data/wordList.js').write_text('// Generated from tools/worddata/basic700.json\nwindow.WORD_LIST = '+json.dumps(data,ensure_ascii=False,indent=2)+';\n',encoding='utf-8')

# 3500 核心词库（公开词库 GaoZhong_2，独立数据层；不并入 WORD_LIST，不参与新词 17 组分配）
# 前端层只带运行与展示需要的字段；完整溯源（pos/音标/note）保留在 tools/worddata/gaokao3500.json
d35=json.loads((ROOT/'tools/worddata/gaokao3500.json').read_text(encoding='utf-8'))
assert d35['total_rows']==len(d35['words'])==3668
assert len({w['word_id'] for w in d35['words']})==3668
assert len({w['headword'] for w in d35['words']})==3668
lean={'source_name':d35['source_name'],'source_url':d35['source_url'],'source_repo':d35['source_repo'],
      'source_book_id':d35['source_book_id'],'source_sha256':d35['source_sha256'],
      'retrieved_at':d35['retrieved_at'],'version':d35['version'],'total_rows':d35['total_rows'],
      'words':[]}
for w in d35['words']:
    assert w['word_id'].startswith('W35-') and w['meaning'] and w['headword']
    lean['words'].append({'word_id':w['word_id'],'headword':w['headword'],'meaning':w['meaning'],
                          'phonetic_us':w['phonetic_us'] or w.get('phonetic_uk',''),'rank':w['rank'],
                          'source_file':w['source_file'],'source_label':w['source_label'],
                          'source_type':w['source_type'],'verification_status':w['verification_status']})
(ROOT/'js/data/wordList3500.js').write_text('// Generated from tools/worddata/gaokao3500.json（import_wordlist3500.py）\nwindow.WORD_LIST_3500 = '+json.dumps(lean,ensure_ascii=False,separators=(',',':'))+';\n',encoding='utf-8')
print('wordList.js（700）与 wordList3500.js（%d，精简层）已写出' % len(lean['words']))
