#!/usr/bin/env python3
"""Commit-linked content workflow. No author checksum step or author code execution."""
import argparse
import json
import math
import os
from pathlib import Path, PurePosixPath
import re
import shutil
import subprocess
import struct
import sys
import xml.etree.ElementTree as ET

VERSION = 'content-workflow-2'
HERE = Path(__file__).resolve().parent
AREAS = ('concepts', 'examples', 'diagram_svg', 'diagram_fallback', 'other_text')
COMMIT = re.compile(r'[0-9a-f]{40}')
ID = re.compile(r'[A-Za-z0-9][A-Za-z0-9_-]{0,99}')
PLACEHOLDER = re.compile(r'^\s*(?:TODO|TBD|待填写|请填写)(?:\s*[:：].*)?\s*$', re.I)
MAX_FILE = 4_000_000
SVG_TAGS = {'svg','g','title','desc','text','tspan','path','rect','line','polyline','polygon','circle','ellipse','defs','marker'}
SVG_ATTRS = {'id','viewBox','width','height','x','y','x1','x2','y1','y2','cx','cy','r','rx','ry','d','points','transform','fill','stroke','stroke-width','stroke-dasharray','stroke-linecap','stroke-linejoin','opacity','fill-opacity','stroke-opacity','font-size','font-family','font-weight','text-anchor','dominant-baseline','dx','dy','marker-start','marker-mid','marker-end','markerWidth','markerHeight','refX','refY','orient','markerUnits','preserveAspectRatio','role','aria-label'}

class Invalid(ValueError):
    pass

def need(value, message):
    if not value:
        raise Invalid(message)

def canonical(obj):
    return (json.dumps(obj, ensure_ascii=False, sort_keys=True, indent=2, allow_nan=False)+'\n').encode()

def rel(value):
    need(isinstance(value,str) and value and '\\' not in value and ':' not in value and '\x00' not in value, 'invalid relative path')
    p = PurePosixPath(value)
    need(not p.is_absolute() and all(x not in ('','.', '..') for x in value.split('/')), 'unsafe path: '+value)
    return value

def unique_paths(paths):
    seen={}
    for path in paths:
        rel(path)
        parts=path.split('/')
        for n in range(1,len(parts)+1):
            original='/'.join(parts[:n]);key=original.casefold()
            need(key not in seen or seen[key]==original,'casefold path collision: '+original)
            seen[key]=original

def source_ref_guard(path):
    parts=rel(path).casefold().split('/')
    blocked={'.git','.ssh','.aws','.gnupg','.codex','.config','.azure','.kube'}
    names={'.netrc','.npmrc','.pypirc','credentials','credentials.json','secrets.json','id_rsa','id_dsa','id_ecdsa','id_ed25519'}
    need(not any(p in blocked for p in parts),'sensitive control directory cannot be a source ref')
    name=parts[-1]
    need(name not in names and not name.startswith(('.env','id_rsa.','id_dsa.','id_ecdsa.','id_ed25519.')) and not name.endswith(('.pem','.key','.p12','.pfx','.keystore','.kdbx')),'sensitive credential file cannot be a source ref')

def safe(path):
    p = Path(os.path.abspath(path))
    for q in (p, *p.parents):
        need(not q.is_symlink(), 'symlink forbidden: '+str(q))
    return p

def read(path):
    p=safe(path)
    need(p.is_file() and p.stat().st_size <= MAX_FILE, 'missing/oversize file: '+str(p))
    return p.read_bytes()

def load(path):
    def pairs(items):
        d={}
        for k,v in items:
            need(k not in d,'duplicate JSON key: '+k);d[k]=v
        return d
    try:
        return json.loads(read(path), object_pairs_hook=pairs, parse_constant=lambda x: (_ for _ in ()).throw(Invalid('nonfinite JSON')))
    except (UnicodeError,json.JSONDecodeError) as e:
        raise Invalid('invalid JSON: '+str(path)) from e

def scan(root):
    root=safe(root);need(root.is_dir(),'missing directory: '+str(root))
    result={}
    for p in sorted(root.rglob('*')):
        safe(p)
        need(p.is_dir() or p.is_file(),'special file forbidden')
        if p.is_file():result[rel(p.relative_to(root).as_posix())]=read(p)
    unique_paths(result)
    need(len(result)<=2000,'too many files')
    return result

def newdir(path):
    p=safe(path);need(not p.exists(),'output already exists: '+str(p))
    need(p.parent.is_dir(),'output parent missing')
    p.mkdir();return p

def separate_output(out, *inputs):
    target=safe(out)
    for source in inputs:
        if source is None:continue
        source=safe(source)
        if source.is_file():
            need(target!=source,'output collides with input')
        else:
            need(target!=source and source not in target.parents,'output must be outside input directories')
    need(target!=HERE and HERE not in target.parents,'output must be outside pinned tool directory')

def write(root,name,data):
    p=safe(root/rel(name));p.parent.mkdir(parents=True,exist_ok=True)
    with p.open('xb') as f:f.write(data if isinstance(data,bytes) else data.encode())

def text(x):
    return isinstance(x,str) and bool(x.strip()) and not PLACEHOLDER.search(x)

def texts(x):
    return isinstance(x,list) and bool(x) and all(text(t) for t in x)

def git(repo,*args):
    need(shutil.which('git'), 'git is unavailable; use offline mode')
    run=subprocess.run(['git','-c','core.fsmonitor=false','-c','core.hooksPath=/dev/null','-C',str(safe(repo)),*args],capture_output=True,timeout=30)
    need(run.returncode==0,'git read failed: '+run.stderr.decode(errors='replace')[:200])
    return run.stdout

def config_check(c):
    need(isinstance(c,dict) and c.get('schema')==VERSION,'config schema')
    need(set(c)<= {'schema','task_id','base_commit','subject','lessons','snapshot','source_refs','submission_prefix','extra_allowlist','batch_exception','synthetic'},'unknown config field')
    need(ID.fullmatch(c.get('task_id','')),'task_id')
    need(COMMIT.fullmatch(c.get('base_commit','')),'base_commit must be full SHA')
    need(text(c.get('subject')),'subject')
    lessons=c.get('lessons');need(isinstance(lessons,list) and lessons,'lessons')
    need(1<=len(lessons)<=5 or text(c.get('batch_exception')),'batch maximum is 5 lessons; larger batches require explicit exception')
    ids=[]
    for item in lessons:
        need(set(item)=={'id','goals','special_diagram'},'lesson config fields')
        need(ID.fullmatch(item.get('id','')) and texts(item.get('goals')) and text(item.get('special_diagram')),'lesson config values')
        ids.append(item['id'])
    need(len(ids)==len(set(ids)),'duplicate lesson ID')
    unique_paths(ids)
    prefix=rel(c['submission_prefix']);need(prefix.startswith('docs/collaboration/submissions/'),'submission prefix')
    refs=c.get('source_refs');need(isinstance(refs,list) and refs and all(isinstance(p,str) for p in refs),'source_refs must be a file list')
    need(len(refs)==len(set(refs)),'duplicate source ref')
    for p in refs:source_ref_guard(p)
    unique_paths(refs)
    need(c.get('snapshot') in refs,'snapshot must be a frozen source ref')
    for p in c.get('extra_allowlist',[]):
        rel(p);need(p.endswith('.md') and not p.startswith('evidence/') and '/' not in p,'extra allowlist only top-level .md notes')
    unique_paths(author_files(c))
    return ids

def author_files(c):
    return sorted(['review.json']+[f'{i["id"]}/{n}' for i in c['lessons'] for n in ('lesson.json','diagram.svg')]+c.get('extra_allowlist',[]))

def snapshot_check(s,c):
    need(isinstance(s,dict) and s.get('base_commit',c['base_commit'])==c['base_commit'],'snapshot baseline')
    need(isinstance(s.get('lessons'),dict) and isinstance(s.get('questions'),dict),'snapshot lessons/questions')
    for qid,q in s['questions'].items():
        need(ID.fullmatch(qid) and isinstance(q,dict) and q.get('id')==qid,'question stable ID')
    for item in c['lessons']:
        lesson=s['lessons'].get(item['id']);need(isinstance(lesson,dict),'missing source lesson')
        need(isinstance(lesson.get('original_examples'),list) and lesson['original_examples'],'source examples')
        for e in lesson['original_examples']:
            need(set(e)=={'question_id','problem'} and e['question_id'] in s['questions'] and text(e['problem']),'frozen example')
        need(isinstance(lesson.get('source_object'),dict),'complete original source object required')


SHARED_FILES = ('workflow.py', 'protocol.md', 'lesson.template.json')


def packet_reference(url):
    match=re.fullmatch(r'https://github\.com/([A-Za-z0-9_.-]+/[A-Za-z0-9_.-]+)/tree/([0-9a-f]{40})/(.+)',url or '')
    need(match is not None,'packet URL must be a fixed GitHub tree/40-character-commit/path link')
    repository,commit,path=match.groups();rel(path)
    need(path.startswith('docs/collaboration/packets/'),'packet URL must point to a task packet directory')
    return {'url':url,'repository':repository,'commit':commit,'path':path}


def packet_docs(c,frozen):
    ids=config_check(c);s=json.loads(frozen[c['snapshot']]);snapshot_check(s,c)
    docs={}
    docs['config.json']=canonical(c)
    for p,b in frozen.items():docs['frozen/'+p]=b
    for kid in ids:
        d=load(HERE/'lesson.template.json');d['knowledge_id']=kid
        orig=s['lessons'][kid]['original_examples'];d['original_examples']=orig
        d['original_questions']=[s['questions'][e['question_id']] for e in orig]
        d['examples']=[{'question_id':e['question_id'],'problem':e['problem'],'assumptions':['TODO'],'steps':['TODO'],'answer':'TODO','checks':['TODO'],'transfer':'TODO'} for e in orig]
        d['exposure']={a:{'question_ids':[],'reasons':[],'note':'TODO'} for a in AREAS}
        docs[f'templates/{kid}/lesson.json']=canonical(d)
        docs[f'templates/{kid}/diagram.svg']=b'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 900 400"><title>TODO</title><desc>TODO</desc><text x="20" y="40">TODO</text></svg>\n'
    docs['templates/review.json']=canonical({'schema':VERSION,'lessons':{i:{'self_review_complete':False,'evidence_refs':[],'limitations':['TODO'],'correction_proposals':[]} for i in ids},'unverified':['Independent scientific and exposure review','Runtime and device QA','Human visual inspection']})
    for name in c.get('extra_allowlist',[]):docs['templates/'+name]=b'TODO\n'
    shared='tools/content_workflow/v2/'
    docs['TASK.md']=(f'# {c["task_id"]}\n\nStatus: prepared. '+('SYNTHETIC TEST ONLY. ' if c.get('synthetic') else '')+f'Base: {c["base_commit"]}\nShared protocol/tool: {shared} (use the packet commit version).\nRead frozen sources; author only the manifest author_files. Save each lesson locally; deliver once when complete. No automatic git operations.\n\n'+ '\n'.join(f'## {i["id"]}\nGoals: {"; ".join(i["goals"])}\nDiagram: {i["special_diagram"]}' for i in c['lessons'])+'\n').encode()
    docs['PROMPT.txt']=(f'Read TASK.md, manifest.json and {shared}protocol.md at the supplied fixed GitHub packet link. Fill templates into a fresh author directory. Use the shared prepare/check/deliver entry points where Python 3.9+ is available; otherwise return files and explicitly mark tool checks not run. No new check_content.py. Deliver the full batch once. Do not modify runtime, old packages, or this frozen packet.\n').encode()
    return docs


def prepare(config,source_root,out,repo=None):
    separate_output(out,source_root,config,repo)
    c=load(config);config_check(c);source_root=safe(source_root)
    frozen={p:read(source_root/rel(p)) for p in c['source_refs']}
    snapshot_check(load(source_root/c['snapshot']),c)
    provenance='local_source_copy; baseline origin not independently verified'
    if repo:
        for p,b in frozen.items():need(git(repo,'show',c['base_commit']+':'+p)==b,'Git baseline source mismatch')
        provenance='local_git_object_matches_base; remote origin not verified'
    docs=packet_docs(c,frozen)
    manifest={'schema':VERSION,'status':'prepared','task_id':c['task_id'],'base_commit':c['base_commit'],'source_provenance':provenance,'author_files':author_files(c),'packet_files':sorted(docs)}
    root=newdir(out)
    for n,b in docs.items():write(root,n,b)
    write(root,'manifest.json',canonical(manifest))
    return {'status':'prepared','path':str(root),'files':sorted([*docs,'manifest.json']),'next':'Publish the packet once; provide its fixed GitHub commit directory link.','content_validation':'not_run'}


def packet_load(packet,packet_url,repo=None):
    reference=packet_reference(packet_url);packet=safe(packet)
    m=load(packet/'manifest.json')
    need(set(m)=={'schema','status','task_id','base_commit','source_provenance','author_files','packet_files'} and m.get('schema')==VERSION and m.get('status')=='prepared','packet manifest schema; use v1 for already issued v1 packets')
    c=load(packet/'config.json');config_check(c)
    need(m['source_provenance'] in ('local_source_copy; baseline origin not independently verified','local_git_object_matches_base; remote origin not verified'),'source provenance declaration')
    need(m['author_files']==author_files(c) and m['base_commit']==c['base_commit'] and m['task_id']==c['task_id'],'manifest config disagreement')
    frozen={p:read(packet/'frozen'/rel(p)) for p in c['source_refs']}
    s=load(packet/'frozen'/c['snapshot']);snapshot_check(s,c)
    expected=packet_docs(c,frozen)
    need(m['packet_files']==sorted(expected),'packet file list mismatch')
    files=scan(packet);files.pop('manifest.json',None)
    need(files==expected,'packet missing/extra/drifted files')
    provenance='fixed_link_supplied_origin_unverified'
    if repo:
        for p,b in scan(packet).items():
            need(git(repo,'show',reference['commit']+':'+reference['path']+'/'+p)==b,'packet differs from fixed Git commit')
        for name in SHARED_FILES:
            need(git(repo,'show',reference['commit']+':tools/content_workflow/v2/'+name)==read(HERE/name),'tool differs from packet commit version')
        provenance='local_git_packet_and_tool_match; remote origin not verified'
    return m,c,s,reference,provenance


def svg_check(raw):
    need(len(raw)<=1_000_000,'SVG too large')
    st=raw.decode('utf-8');need(not re.search(r'<!|<\?',st),'SVG declarations/entities/processing forbidden')
    try:root=ET.fromstring(st)
    except ET.ParseError as e:raise Invalid('SVG XML parse failed') from e
    def local(tag):
        need(tag.startswith('{http://www.w3.org/2000/svg}') or '{' not in tag,'SVG foreign namespace')
        return tag.split('}')[-1]
    need(local(root.tag)=='svg','SVG root')
    v=root.attrib.get('viewBox','').split();need(len(v)==4,'SVG viewBox')
    try:v=[float(x) for x in v]
    except ValueError as e:raise Invalid('SVG viewBox numeric') from e
    need(all(math.isfinite(x) for x in v) and v[2]>0 and v[3]>0,'SVG finite positive viewBox')
    need(max(abs(x) for x in v)<=100000 and 0.125<=v[2]/v[3]<=8,'SVG viewBox dimensions/aspect limit')
    dimensions=[]
    for field,fallback in (('width',v[2]),('height',v[3])):
        value=root.attrib.get(field)
        if value is None:dimensions.append(fallback);continue
        need(re.fullmatch(r'(?:[0-9]+(?:\.[0-9]+)?|\.[0-9]+)(?:px)?',value),'SVG root dimensions require simple px values')
        number=float(value.removesuffix('px'));need(0<number<=10000,'SVG root dimension limit');dimensions.append(number)
    need(0.125<=dimensions[0]/dimensions[1]<=8,'SVG intrinsic aspect limit')
    names=[]
    for node in root.iter():
        tag=local(node.tag);need(tag in SVG_TAGS,'unsafe SVG element: '+tag);names.append(tag)
        if tag in ('title','desc','text','tspan') and (''.join(node.itertext())).strip():need(text(''.join(node.itertext())),'SVG placeholder text')
        for k,value in node.attrib.items():
            need(k in SVG_ATTRS,'unsafe SVG attribute: '+k)
            need('\\' not in value and '/*' not in value and '*/' not in value,'SVG CSS escapes/comments forbidden')
            need(not re.search(r'(?i)javascript:|data:|https?:|file:|@import|expression|[<>]',value),'unsafe SVG value')
            if 'url' in value.lower():need(re.fullmatch(r'url\(#[A-Za-z0-9_-]+\)',value) is not None,'unsafe SVG URL')
    need('title' in names and 'desc' in names,'SVG title/desc required')
    need(all(any(local(n.tag)==tag and text(''.join(n.itertext())) for n in root.iter()) for tag in ('title','desc')),'SVG title/desc must be nonempty')
    visible=' '.join(''.join(n.itertext()) for n in root.iter() if local(n.tag) in ('text','title','desc'))
    need(text(visible),'SVG placeholder/empty text')
    return visible


def pointer(obj,loc):
    need(isinstance(loc,str) and loc.startswith('/'),'JSON pointer required')
    try:
        for part in loc[1:].split('/'):
            key=part.replace('~1','/').replace('~0','~')
            obj=obj[int(key)] if isinstance(obj,list) else obj[key]
    except (KeyError,IndexError,ValueError,TypeError) as e:raise Invalid('unresolved exposure pointer') from e
    need(isinstance(obj,str),'exposure locator must point to a string')
    return obj


def lesson_check(d,kid,s,svg):
    need(isinstance(d,dict) and d.get('schema')==VERSION and d.get('knowledge_id')==kid,'lesson identity')
    need(set(d)==set(load(HERE/'lesson.template.json')),'unknown/missing lesson fields')
    need(d.get('status')=='AUTHOR_DRAFT' and d.get('human_reviewed') is False,'author status')
    need(text(d.get('title')) and texts(d.get('scope')) and texts(d.get('pitfalls')) and texts(d.get('recap')),'lesson prose')
    concepts=d.get('concepts');need(isinstance(concepts,list) and concepts,'concepts required')
    for x in concepts:need(isinstance(x,dict) and set(x)=={'title','body'} and all(text(v) for v in x.values()),'concept structure')
    orig=s['lessons'][kid]['original_examples'];need(canonical(d.get('original_examples'))==canonical(orig),'original example drift/order')
    need(canonical(d.get('original_questions'))==canonical([s['questions'][e['question_id']] for e in orig]),'original question object drift')
    ex=d.get('examples');need(isinstance(ex,list) and len(ex)==len(orig),'example count')
    for e,o in zip(ex,orig):
        need(isinstance(e,dict) and set(e)=={'question_id','problem','assumptions','steps','answer','checks','transfer'},'example schema')
        need(e['question_id']==o['question_id'] and e['problem']==o['problem'],'original problem or ID changed')
        need(all(texts(e.get(k)) for k in ('assumptions','steps','checks')) and len(e['steps'])>=3 and text(e.get('answer')) and text(e.get('transfer')),'example depth/structure')
    need(isinstance(d.get('diagram'),dict) and set(d['diagram'])=={'file','fallback'} and d['diagram']['file']=='diagram.svg' and text(d['diagram']['fallback']),'diagram fallback/path')
    sources=d.get('sources');need(isinstance(sources,list) and sources,'independent sources required')
    sourceids=[]
    for x in sources:
        need(isinstance(x,dict) and set(x)=={'id','url','locator','supports','limits','read'},'source schema')
        need(ID.fullmatch(x.get('id','')) and isinstance(x.get('url'),str) and re.match(r'https?://[^/\s]+',x['url']) and text(x.get('locator')) and texts(x.get('supports')) and text(x.get('limits')) and x.get('read') is True,'source reading declaration')
        sourceids.append(x['id'])
    need(len(sourceids)==len(set(sourceids)),'duplicate source ID')
    exp=d.get('exposure');need(isinstance(exp,dict) and set(exp)==set(AREAS),'all exposure areas required')
    own={x['question_id'] for x in orig}
    for area,x in exp.items():
        need(isinstance(x,dict) and set(x)=={'question_ids','reasons','note'} and text(x.get('note')),'exposure area declaration')
        q=x['question_ids'];need(isinstance(q,list) and all(isinstance(i,str) for i in q) and len(q)==len(set(q)) and set(q)<=set(s['questions']),'unknown/duplicate exposure ID')
        need(isinstance(x['reasons'],list),'exposure reasons')
        seen=set()
        for reason in x['reasons']:
            need(isinstance(reason,dict) and set(reason)=={'question_id','locator','excerpt','reason'},'exposure reason schema')
            qid=reason['question_id'];need(qid in q and text(reason['reason']) and text(reason['excerpt']),'exposure reason/ID')
            loc=reason['locator']
            if area=='diagram_svg':need(loc=='svg:text','SVG locator');actual=svg
            else:
                allowed={'concepts':('/concepts/',),'examples':('/examples/',),'diagram_fallback':('/diagram/fallback',),'other_text':('/title','/scope/','/pitfalls/','/recap/')}[area]
                need(any(loc==p or loc.startswith(p) for p in allowed),'locator does not belong to exposure area')
                actual=pointer(d,loc)
            need(reason['excerpt'] in actual,'exposure excerpt not present')
            seen.add(qid)
        need(seen==set(q),'every exposure ID requires real locator and reason')
        if area in ('examples','diagram_svg','diagram_fallback'):need(own<=set(q),'own questions must be exposed in examples, SVG and fallback')
    for idx,e in enumerate(ex):
        need(any(r['question_id']==e['question_id'] and r['locator'].startswith(f'/examples/{idx}/') for r in exp['examples']['reasons']),'own example exposure must locate corresponding example')
    return sourceids


def scope_check(c,submission,reference,repo=None):
    base=reference['commit'];prefix=c['submission_prefix']+'/'
    allowed={prefix+p for p in author_files(c)}|{prefix+'evidence/check.json',prefix+'evidence/handoff.md'}
    if repo:
        repo=safe(repo);need(safe(submission)==safe(repo/c['submission_prefix']),'git submission path mismatch')
        changed=set(git(repo,'diff','--no-ext-diff','--no-textconv','--no-renames','--name-only','-z',base,'--').decode().strip('\0').split('\0'))-{''}
        changed|=set(git(repo,'ls-files','--others','--exclude-standard','-z').decode().strip('\0').split('\0'))-{''}
        for p in changed:rel(p)
        need(changed<=allowed,'git changed path outside allowlist')
        return {'status':'local_git_scope_checked','base':base,'checked_head':git(repo,'rev-parse','HEAD').decode().strip(),'changed':sorted(changed),'remote_origin':'not_verified'}
    return {'status':'scope_unverified','base':base,'detail':'Local author file list checked. Maintainer verifies final author commit and Git diff after delivery.'}


def evaluate(packet,submission,packet_url,repo=None):
    m,c,s,reference,provenance=packet_load(packet,packet_url,repo);files=scan(submission)
    # Fixed generated evidence is not author input; final Git diff still includes it.
    files.pop('evidence/check.json',None);files.pop('evidence/handoff.md',None)
    errors=[]
    expected=set(author_files(c));actual=set(files)
    if actual!=expected:errors.append('author files mismatch: missing='+str(sorted(expected-actual))+' extra='+str(sorted(actual-expected)))
    sources={}
    for note in c.get('extra_allowlist',[]):
        try:need(text(read(Path(submission)/note).decode('utf-8')),'extra note empty or placeholder')
        except (Invalid,UnicodeError) as e:errors.append(note+': '+str(e))
    for item in c['lessons']:
        kid=item['id']
        try:sources[kid]=lesson_check(load(Path(submission)/kid/'lesson.json'),kid,s,svg_check(read(Path(submission)/kid/'diagram.svg')))
        except (Invalid,TypeError,KeyError,ValueError,AttributeError) as e:errors.append(kid+': '+str(e))
    try:
        rv=load(Path(submission)/'review.json')
        need(isinstance(rv,dict) and set(rv)=={'schema','lessons','unverified'} and rv['schema']==VERSION,'review schema')
        need(set(rv['lessons'])=={i['id'] for i in c['lessons']} and texts(rv['unverified']),'review lessons/limitations')
        for kid,x in rv['lessons'].items():
            need(set(x)=={'self_review_complete','evidence_refs','limitations','correction_proposals'} and x['self_review_complete'] is True,'self-review must be declared complete')
            need(texts(x['evidence_refs']) and set(x['evidence_refs'])<=set(sources.get(kid,[])) and texts(x['limitations']) and isinstance(x['correction_proposals'],list),'review evidence references/limitations')
    except (Invalid,TypeError,KeyError,ValueError,AttributeError) as e:errors.append('review: '+str(e))
    try:scope=scope_check(c,submission,reference,repo)
    except (Invalid,TypeError,KeyError,ValueError) as e:scope={'status':'failed'};errors.append('scope: '+str(e))
    return {'schema':VERSION,'status':'checkpoint' if errors else 'final_candidate','mechanical_checks':'failed' if errors else 'passed','errors':errors,'author_files':sorted(files),'packet_url':packet_url,'source_files':c['source_refs'],'source_provenance':{'packet_declaration':m['source_provenance'],'independent_verification':'not_run'},'packet_provenance':provenance,'scope':scope,'independent_scientific_review':'not_verified','independent_exposure_semantics':'not_verified','runtime_device_qa':'not_run','human_visual_review':'not_verified','synthetic':bool(c.get('synthetic'))}


def png_valid(raw,width):
    if len(raw)<24 or not raw.startswith(b'\x89PNG\r\n\x1a\n') or raw[12:16]!=b'IHDR':return False
    w,h=struct.unpack('>II',raw[16:24])
    return w==width and 0<h<=7200 and w*h<=8_000_000

def render(submission,out,c,enabled):
    if not enabled:return {'status':'not_run','reason':'not requested'}
    executable=shutil.which('rsvg-convert') or shutil.which('inkscape')
    if not executable:return {'status':'not_run','reason':'no installed rsvg-convert or Inkscape'}
    records=[]
    for item in c['lessons']:
        source=safe(Path(submission)/item['id']/'diagram.svg');svg_check(read(source))
        for width in (360,900):
            target=out/f'{item["id"]}-{width}.png'
            args=([executable,'-w',str(width),'-o',str(target),str(source)] if Path(executable).name=='rsvg-convert' else [executable,str(source),'--export-type=png',f'--export-width={width}',f'--export-filename={target}'])
            try:
                run=subprocess.run(args,capture_output=True,timeout=30)
                ok=run.returncode==0 and target.is_file() and png_valid(read(target),width)
                records.append({'lesson':item['id'],'width':width,'status':'exported' if ok else 'failed'})
            except (subprocess.TimeoutExpired,OSError,Invalid) as e:records.append({'lesson':item['id'],'width':width,'status':'failed','reason':str(e)[:150]})
    return {'status':'exported' if all(x['status']=='exported' for x in records) else 'partial_or_failed','tool':Path(executable).name,'files':records,'human_visual_review':'not_verified'}


def checked_inputs(packet,submission):
    """Private check-time byte copies detect edits without a checksum workflow."""
    author=scan(submission);author.pop('evidence/check.json',None);author.pop('evidence/handoff.md',None)
    return {**{'author/'+p:b for p,b in author.items()},
            **{'packet/'+p:b for p,b in scan(packet).items()},
            **{'tools/'+n:read(HERE/n) for n in SHARED_FILES}}


def preview_inputs(result,report,c):
    need(isinstance(result,dict),'render result schema')
    if result.get('status')=='not_run':
        need(set(result)=={'status','reason'} and text(result['reason']),'render not-run declaration')
        return {}
    need(result.get('status') in ('exported','partial_or_failed'),'invalid render status')
    need(set(result)=={'status','tool','files','human_visual_review'} and result['tool'] in ('rsvg-convert','inkscape') and result['human_visual_review']=='not_verified','render provenance declaration')
    records=result['files'];need(isinstance(records,list),'render evidence records')
    expected={(x['id'],w) for x in c['lessons'] for w in (360,900)}
    need(len(records)==len(expected) and all(isinstance(x,dict) for x in records) and {(x.get('lesson'),x.get('width')) for x in records}==expected,'incomplete render evidence')
    need(all(x.get('status') in ('exported','failed') for x in records),'render result status')
    need((result['status']=='exported')==all(x['status']=='exported' for x in records),'render success mismatch')
    previews={}
    for item in records:
        need(set(item)<={'lesson','width','status','reason'},'unknown render record field')
        if item['status']=='exported':
            name=f'{item["lesson"]}-{item["width"]}.png';rel(name)
            raw=read(Path(report).parent/'previews'/name)
            need(png_valid(raw,item['width']),'render artifact missing/invalid')
            previews['previews/'+name]=raw
    return previews


def check(packet,submission,packet_url,out,repo=None,render_images=False):
    separate_output(out,packet,submission,repo)
    inputs=checked_inputs(packet,submission)
    result=evaluate(packet,submission,packet_url,repo)
    root=newdir(out)
    if render_images and not result['errors']:
        previews=root/'previews';previews.mkdir()
        result['render']=render(submission,previews,load(Path(packet)/'config.json'),True)
    else:result['render']={'status':'not_run','reason':'not requested or mechanical errors'}
    need(inputs==checked_inputs(packet,submission),'inputs changed during check; rerun on stable files')
    inputs.update(preview_inputs(result['render'],root/'check.json',load(Path(packet)/'config.json')))
    for p,b in inputs.items():write(root,'checked-inputs/'+p,b)
    write(root,'check.json',canonical(result));return result


def deliver(packet,submission,packet_url,report,out,repo=None):
    separate_output(out,packet,submission,repo,report,Path(report).parent)
    previous=load(report);fresh=evaluate(packet,submission,packet_url,repo)
    need(fresh['status']=='final_candidate','cannot deliver: mechanical checks or self-review incomplete')
    need({k:v for k,v in previous.items() if k!='render'}==fresh,'stale or fabricated check report; rerun check on final files')
    c=load(Path(packet)/'config.json');render_result=previous.get('render')
    inputs=checked_inputs(packet,submission)
    inputs.update(preview_inputs(render_result,report,c))
    need(scan(Path(report).parent/'checked-inputs')==inputs,'checked inputs changed or missing; rerun check on final files')
    fresh['render']=render_result
    root=newdir(out);prefix=c['submission_prefix']
    # Use the exact bytes just checked, rather than re-read mutable author paths.
    for name in author_files(c):write(root,prefix+'/'+name,inputs['author/'+name])
    write(root,prefix+'/evidence/check.json',canonical(fresh))
    summary=f'# {c["task_id"]} handoff\n\nStatus: final_candidate; AUTHOR_DRAFT. '+('SYNTHETIC ONLY. ' if c.get('synthetic') else '')+f'\nAuthor files: {len(author_files(c))}; machine evidence: 2.\nPacket: {packet_url}\nScope: {fresh["scope"]["status"]}\nRender: {render_result.get("status")} (human visual review not verified).\n\nContent correctness, exposure semantics and diagram/text consistency need the scoped maintainer review. There is no teacher or human-review gate. Runtime/device checks are not run by this tool. See check.json for the file list and review.json for author declarations. No commit/push/merge/deploy performed. After one authorized batch commit, supply its fixed GitHub commit link; the maintainer checks its final Git diff and files.\n'
    write(root,prefix+'/evidence/handoff.md',summary)
    return {'status':'final_candidate','bundle':str(root),'files':sorted(scan(root)),'packet_url':packet_url,'scope':fresh['scope'],'unverified':['content/exposure/diagram review','runtime/device QA','remote provenance unless separately verified']}


def main():
    parser=argparse.ArgumentParser(description=__doc__);sub=parser.add_subparsers(dest='command',required=True)
    p=sub.add_parser('prepare');p.add_argument('--config',required=True);p.add_argument('--source-root',required=True);p.add_argument('--out',required=True);p.add_argument('--repo')
    for name in ('check','deliver'):
        p=sub.add_parser(name);p.add_argument('--packet',required=True);p.add_argument('--submission',required=True);p.add_argument('--packet-url',required=True);p.add_argument('--out',required=True);p.add_argument('--repo')
        if name=='check':p.add_argument('--render',action='store_true')
        else:p.add_argument('--report',required=True)
    a=parser.parse_args();kw=vars(a);cmd=kw.pop('command')
    if 'render' in kw:kw['render_images']=kw.pop('render')
    try:
        result=globals()[cmd](**kw);print(json.dumps(result,ensure_ascii=False,indent=2));return 1 if result.get('status')=='checkpoint' else 0
    except (Invalid,OSError,ValueError,TypeError,KeyError,subprocess.SubprocessError) as e:
        print(json.dumps({'status':'blocked','error':str(e)},ensure_ascii=False),file=sys.stderr);return 2

if __name__=='__main__':sys.exit(main())
