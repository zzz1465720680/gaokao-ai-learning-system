"""Trusted, deterministic registration/build service for the bounded physics pilot.

Packages are JSON plus existing workflow-v2 data. They cannot provide imports,
callbacks, output paths, scripts, storage, mastery, grading or unlock policies.
"""
from copy import deepcopy
from pathlib import Path
import argparse
import hashlib
import json
import re
import xml.etree.ElementTree as ET
from content_workflow.v2 import workflow

CONTRACT = 'physics-content-plugin-v1'
NS = '{http://www.w3.org/2000/svg}'
STEP_TITLES = ['确认原题与条件','选择对象与符号','确定物理关系','连接已知与所求','代入或建立判断','交叉核对推理','解释结果与边界','回看答案与迁移']

def fingerprint(value):
    """Accidental mixed-build checksum, not a signature or trust in author code."""
    raw=json.dumps(value,ensure_ascii=False,sort_keys=True,separators=(',',':')).encode('utf-16-le')
    h=2166136261
    for i in range(0,len(raw),2):h=((h^(raw[i]+256*raw[i+1]))*16777619)&0xffffffff
    return str(len(raw)//2)+':'+format(h,'08x')

def runtime_manifest(p):
    m=p['manifest']
    return {'adapter':m['adapter'],'contract':CONTRACT,'knowledge_ids':m['knowledge_ids'],'author_head':m['author_head'],
            'guide_fingerprints':{kid:fingerprint(g) for kid,g in p['guides'].items()},
            'figure_fingerprints':{kid:fingerprint(figure_bundle(p['figures'],kid)) for kid in m['knowledge_ids']}}

def figure_bundle(figures,kid):
    examples=[r for r in figures['examples'] if r['knowledge_id']==kid]
    questions=[r for r in figures['questions'] if r['question_id'].rsplit('-',1)[0]==kid]
    keys=sorted({r[k] for r in examples for k in ['given','solution']}|{r['given'] for r in questions})
    return {'examples':examples,'questions':questions,'figures':{k:figures['figures'][k] for k in keys}}

def require(ok, message):
    if not ok: raise ValueError(message)

def figure_namespace(kid):
    """Canonical card namespace; preserve legacy EM keys without suffix aliases."""
    match=re.fullmatch(r'PHY-(EM|THERM|WAVE|OPT|MOD|EXP|SYN)-([0-9]{4})',kid) if isinstance(kid,str) else None
    require(match is not None and int(match[2])>0,'Unsupported physics card identity: '+str(kid))
    return match[1].lower()+str(int(match[2])).zfill(2)

def read(root, path):
    require(isinstance(path,str) and not Path(path).is_absolute() and '..' not in Path(path).parts, 'Unsafe package path')
    p=(root/path).resolve(); require(p.is_relative_to(root.resolve()),'Package path escapes repository')
    return json.loads(p.read_text())

def dataset(root,path):
    if path=='js/data/scienceGuides.js' and (root/'content/science-module-registry.json').exists():
        from content_plugins.science_modules import read_science
        return read_science(root)
    return json.loads(re.split(r'window\.\w+\s*=\s*',(root/path).read_text(),1)[1].strip().rstrip(';'))

def counts(guides):
    return [len(guides),sum(len(g['examples']) for g in guides.values()),sum(len(e['steps']) for g in guides.values() for e in g['examples'])]

def contacts(reasons,cards,questions):
    out={}
    for r in reasons:
        qid=r['question_id'];kid=qid.rsplit('-',1)[0]
        require(r['reason'].startswith(('core-answer','partial-answer')), 'Missing explicit contact strength')
        scope='core-answer' if r['reason'].startswith('core-answer') else 'partial-answer'
        detail=r['reason']+'\n'+r['locator']+'：'+r['excerpt']
        if qid in out:
            if scope=='core-answer':out[qid]['scope']=scope
            if detail not in out[qid]['detail']:out[qid]['detail']+='\n'+detail
        else:
            row={'question_id':qid,'knowledge_id':kid,'scope':scope,'detail':detail}
            if qid.endswith('-mother'):
                c=cards[kid]['examples'][0]
                row['snapshot']={'id':qid,'subject':'physics','knowledge_id':kid,'type':'open','prompt':c['zh'],'context':'','answer':c['analysis']}
            else:require(qid in questions and questions[qid]['knowledge_id']==kid,'Unknown bank question')
            out[qid]=row
    return list(out.values())

def union(rows):
    out={}
    for rowspec in rows:
        for edge in rowspec:
            q=edge['question_id']
            if q not in out:out[q]=deepcopy(edge)
            else:
                if edge['scope']=='core-answer':out[q]['scope']='core-answer'
                if edge['detail'] not in out[q]['detail']:out[q]['detail']+='\n'+edge['detail']
    return list(out.values())

def compile_package(root,m,physics):
    fields={'schema','id','adapter','author_head','packet_url','packet','submission','knowledge_ids'}
    require(set(m) in (fields,fields|{'diagram_stage_contacts'}),'Unknown manifest capability/field')
    stage_contacts=m.get('diagram_stage_contacts',[])
    require(isinstance(stage_contacts,list) and len(stage_contacts)<=60,'Unbounded stage contact declaration')
    seen_contacts=set()
    for row in stage_contacts:
        require(isinstance(row,dict) and set(row)=={'knowledge_id','stage_id','question_id','scope','excerpt'},'Invalid stage contact fields')
        require(row['knowledge_id'] in m['knowledge_ids'] and row['scope'] in ['partial-answer','core-answer'] and isinstance(row['stage_id'],str) and re.fullmatch(r'stage-(question|analysis|conclusion)-[12]',row['stage_id']) and isinstance(row['question_id'],str) and isinstance(row['excerpt'],str) and row['excerpt'].strip(),'Invalid stage contact identity')
        key=(row['knowledge_id'],row['stage_id'],row['question_id'])
        require(key not in seen_contacts,'Duplicate stage contact');seen_contacts.add(key)
    require(m['schema']=='gaokao-content-package-1' and m['adapter']=='physics-v2-original-pair','Unsupported package schema/adapter')
    require(re.fullmatch(r'[a-z0-9]+(?:-[a-z0-9]+)*',m['id']) and re.fullmatch(r'[a-f0-9]{40}',m['author_head']),'Invalid package identity')
    require(m['packet']=='docs/collaboration/packets/'+m['id'] and m['submission']=='docs/collaboration/submissions/'+m['id'],'Noncanonical package path')
    config=read(root,m['packet']+'/config.json');snapshot=read(root,config['snapshot'])
    require(config['task_id']==m['id'] and config['subject']=='physics','Task identity mismatch')
    require(m['knowledge_ids']==[r['id'] for r in config['lessons']] and 1<=len(m['knowledge_ids'])<=5,'Bounded lesson selection mismatch')
    for kid in m['knowledge_ids']:figure_namespace(kid)
    check=workflow.evaluate(root/m['packet'],root/m['submission'],m['packet_url'])
    require(check['status']=='final_candidate','Existing v2 acceptance failed: '+str(check['errors']))
    cards={c['id']:c for c in physics['cards']};lessons={l['id']:l for l in physics['lessons']};questions=physics['questions']
    for kid,row in {**snapshot['lessons'],**snapshot['related_sources']}.items():
        obj=row.get('source_object',row)
        require(obj['card']==cards[kid] and obj['lesson']==lessons[kid],'Original source/revision changed: '+kid)
    for qid,q in snapshot['questions'].items():
        if not qid.endswith('-mother'):require(questions.get(qid)==q,'Original question/context changed: '+qid)
    for field,value in snapshot['revisions'].items():require(physics.get(field)==value,'Source revision changed: '+field)
    guides={};figures={'knowledge_ids':m['knowledge_ids'],'new_knowledge_ids':[],'examples':[],'questions':[],'figures':{}};assets={};matrix={}
    for kid in m['knowledge_ids']:
        c=cards[kid];ap=m['submission']+'/'+kid+'/lesson.json';sp=m['submission']+'/'+kid+'/diagram.svg';a=read(root,ap)
        require(len(a['examples'])==2 and len(c['examples'])==1 and all(len(e['steps'])==8 for e in a['examples']),'Adapter requires one mother and one training example, eight steps each')
        original=ET.parse(root/sp).getroot();groups={g.attrib.get('id'):g for g in original.findall(NS+'g')}
        require(set(groups)=={f'stage-{s}-{i}' for s in ['question','analysis','conclusion'] for i in [1,2]},'Unsupported SVG stage structure')
        localized={s:[] for s in groups}
        for row in [r for r in stage_contacts if r['knowledge_id']==kid]:
            matches=[sid for sid,group in groups.items() if row['excerpt'] in ' '.join(group.itertext())]
            require(matches==[row['stage_id']],'Stage contact excerpt missing, ambiguous or assigned to wrong stage')
            declared=[r for r in a['exposure']['diagram_svg']['reasons'] if r['question_id']==row['question_id'] and r['reason'].startswith(row['scope']+'：') and row['excerpt'] in r['excerpt']]
            require(bool(declared),'Stage contact has no matching author SVG declaration/strength')
            localized[row['stage_id']].append({'question_id':row['question_id'],'reason':declared[0]['reason'],'locator':sp+'#'+row['stage_id'],'excerpt':row['excerpt']})
        g={'subject':'physics','knowledge_id':kid,'title':c['nameCn'],'source_examples_first':True,'human_reviewed':False,'source':m['id'],'hook':c['what'],'reading_goal':a['scope'][0],'prerequisites':c['prereq'],'source_refs':[ap,sp],'sources':a['sources'],'concept_review':a['concepts'],'scope':a['scope'],'recap':a['recap'],'pitfalls':a['pitfalls'],'persist_source_concepts':True,'show_recap':True,'diagram':{'kind':'comparison','title':'先明确题设与适用条件','description':'对照原题确认对象、条件、单位与方向，具体推导见对应例题。','nodes':[]},'examples':[],'reference_examples_contract':CONTRACT,'content_package':m['id'],'author_provenance':{'head':m['author_head'],'task':m['id'],'source_preserved':True},'neutral_stage_recap':'回看本题条件、符号约定与推理，再按自己的理解记录学习状态。'}
        regions={'concept':contacts(a['exposure']['concepts']['reasons']+a['exposure']['other_text']['reasons'],cards,questions),'diagram':[]}
        for i,e in enumerate(a['examples']):
            n=i+1;key=figure_namespace(kid)+'-e'+str(n)
            problem=c['examples'][0]['zh'] if i==0 else c['trainItems'][0];answer=c['examples'][0]['analysis'] if i==0 else c['trainItems'][1]
            require(problem==e['problem'] or (i==1 and problem=='【原创训练题】'+e['problem']),'Original example changed')
            reasons=[r for r in a['exposure']['examples']['reasons'] if r['locator'].startswith(f'/examples/{i}/')]
            reasons+=sum((localized[f'stage-{stage}-{n}'] for stage in ['question','analysis','conclusion']),[])
            regions['example-'+str(i)]=contacts(reasons,cards,questions)
            steps=[{'title':STEP_TITLES[j],'body':('适用条件：'+'\n'.join(e['assumptions'])+'\n' if j==0 else '')+step+('\n核对：'+'\n'.join(e['checks'])+'\n作者结论：'+e['answer'] if j==7 else '')} for j,step in enumerate(e['steps'])]
            ex={'title':('原母题' if i==0 else '原训练题')+' · '+c['nameCn'],'problem':problem,'question_preview':problem,'answer':answer,'steps':steps,'transfer':e['transfer'],'source_kind':'original-mother' if i==0 else 'original-training','source_locator':ap+f'#/examples/{i}','reference_examples_contract':CONTRACT,'reference_examples':[],'same_question_exposures':[]}
            # Retain inherited training context explicitly inside the persisted panel.
            if i==1:ex['original_question_context']=questions[kid+'-practice'].get('context','')
            for stage,parts,height in [('given',['question'],450),('solution',['analysis','conclusion'],820)]:
                stages=[f'stage-{p}-{n}' for p in parts]
                description=' '.join('【'+s+'】'+' '.join(t.strip() for node in groups[s].iter(NS+'text') for t in node.itertext() if t.strip()) for s in stages)
                item={'asset':'assets/diagrams/physics-kinematics-'+key+'-'+stage+'.svg','stage':stage,'title':('原母题' if i==0 else '原训练题')+' · '+c['nameCn']+('（题设）' if stage=='given' else '（分析与结论）'),'description':description,'width':900,'height':height,'source_asset':sp,'source_stages':stages}
                figures['figures'][key+'-'+stage]=item
                svg=ET.Element(NS+'svg',{'viewBox':f'0 0 900 {height}','width':'900','height':str(height),'font-family':'Noto Sans CJK SC, sans-serif','role':'img','aria-labelledby':'title desc','data-physics-stage':stage})
                ET.SubElement(svg,NS+'title',{'id':'title'}).text=item['title'];ET.SubElement(svg,NS+'desc',{'id':'desc'}).text=description
                defs=original.find(NS+'defs')
                if defs is not None:svg.append(deepcopy(defs))
                ET.SubElement(svg,NS+'rect',{'width':'900','height':str(height),'fill':'#f4f8fc'})
                ET.SubElement(svg,NS+'text',{'x':'32','y':'52','font-size':'26','font-weight':'700','fill':'#18283d'}).text=item['title']
                for j,s in enumerate(stages):
                    panel=deepcopy(groups[s]);panel.attrib['transform']=f'translate(0 {80+370*j})';svg.append(panel)
                ET.register_namespace('',NS[1:-1]);raw=ET.tostring(svg,encoding='utf-8')+b'\n'
                item['asset']=item['asset'][:-4]+'-'+hashlib.sha256(raw).hexdigest()[:16]+'.svg'
                assets[item['asset']]=raw
            given_text=' '.join(groups[f'stage-question-{n}'].itertext())
            # A source condition can itself hint at another bank question. Such a
            # preview is part of the persisted example, never a free question image.
            given_contacts=[r for r in a['exposure']['diagram_svg']['reasons'] if r['excerpt'] in given_text and r['question_id'] != e['question_id']]
            if given_contacts or localized[f'stage-question-{n}']:
                # The displayed preview includes this SVG region. Preserve its
                # explicit contacts even when author prose does not repeat them.
                declared={r['question_id']:r['scope'] for r in regions['example-'+str(i)]}
                missing=[r for r in given_contacts if r['question_id'] not in declared or (r['reason'].startswith('core-answer') and declared[r['question_id']]!='core-answer')]
                regions['example-'+str(i)]=union([regions['example-'+str(i)],contacts(missing,cards,questions)])
                ex['persist_question_preview']=True
            ex['diagram']={'kind':'comparison','nodes':[],'title':('原母题' if i==0 else '原训练题')+' · 逐步分析图','description':figures['figures'][key+'-solution']['description'],'visual':{'kind':'physics-kinematics','source':'fixed-physics-kinematics','key':key+'-solution'}}
            g['examples'].append(ex);figures['examples'].append({'knowledge_id':kid,'index':i,'problem':problem,'given':key+'-given','solution':key+'-solution','reason':'Exact original problem; given-only before durable save, solution after save.'})
        q=questions[kid+'-practice']
        if not g['examples'][1].get('persist_question_preview'):figures['questions'].append({'question_id':q['id'],'prompt':q['prompt'],'context':q.get('context',''),'given':figure_namespace(kid)+'-e2-given','reason':'Exact original training question and inherited context; given only.'})
        matrix[kid]={}
        for region,edges in regions.items():
            same=[r for r in edges if r['question_id'] in questions and r['knowledge_id']==kid];cross=[r for r in edges if r['question_id'] in questions and r['knowledge_id']!=kid];mothers=[r for r in edges if r['question_id'].endswith('-mother')];qids=[r['question_id'] for r in edges if r['question_id'] in questions]
            matrix[kid][region]={'question_ids':qids,'same':same,'cross':cross,'mothers':mothers}
            if region in ['concept','diagram']:
                g[region+'_same_question_exposures']=same;g[region+'_cross_question_exposures']=cross;g[region+'_reference_examples']=mothers
                if region=='concept':g['concept_review_question_ids']=qids
                else:g['diagram']['review_question_ids']=qids
            else:g['examples'][int(region[-1])].update({'reference_examples':mothers,'same_question_exposures':same})
        g['example_review_question_ids']=[matrix[kid]['example-'+str(i)]['question_ids'] for i in range(2)]
        for tag in ['same','cross']:
            g['example_'+tag+'_question_exposures']=[matrix[kid]['example-'+str(i)][tag] for i in range(2)]
            g[tag+'_question_exposures']=union([matrix[kid][r][tag] for r in regions])
        g['reference_examples']=union([matrix[kid][r]['mothers'] for r in regions]);g['review_question_ids']=list(dict.fromkeys(q for r in regions for q in matrix[kid][r]['question_ids']))
        for i in range(2):
            declared={r['question_id']:r['scope'] for r in regions['example-'+str(i)]}
            for stage in ['analysis','conclusion']:
                text=' '.join(groups[f'stage-{stage}-{i+1}'].itertext())
                for r in a['exposure']['diagram_svg']['reasons']:
                    if r['excerpt'] in text:
                        require(r['question_id'] in declared and (not r['reason'].startswith('core-answer') or declared[r['question_id']]=='core-answer'),'Stage-local diagram contact lacks its example receipt')
        # Whole author SVG/fallback are not displayed directly. Require their
        # declared contact strengths to be covered by the displayed examples;
        # new diagram-only answer material is rejected pending a new adapter/review.
        declared={r['question_id']:r['scope'] for r in union([regions['example-0'],regions['example-1']])}
        for area in ['diagram_svg','diagram_fallback']:
            for r in a['exposure'][area]['reasons']:
                require(r['question_id'] in declared and (not r['reason'].startswith('core-answer') or declared[r['question_id']]=='core-answer'),'Diagram-only contact is unsupported by this adapter')
        guides[kid]=g
    return {'manifest':m,'guides':guides,'figures':figures,'assets':assets,'regions':matrix}

def compile_registry(root):
    registry=read(root,'content/registry.json');require(set(registry)=={'schema','packages'} and registry['schema']=='gaokao-content-registry-1','Invalid registry')
    require(isinstance(registry['packages'],list) and len(set(registry['packages']))==len(registry['packages']),'Duplicate registry path')
    ids=set();kids=set();plans=[];physics=dataset(root,'js/data/physics.js')
    for path in registry['packages']:
        m=read(root,path);require(path=='content/packages/'+m['id']+'/manifest.json','Noncanonical manifest path')
        require(m['id'] not in ids and not kids.intersection(m['knowledge_ids']),'Duplicate package or lesson')
        plan=compile_package(root,m,physics);plans.append(plan);ids.add(m['id']);kids.update(m['knowledge_ids'])
    return plans

def project(root,science,figures):
    plans=compile_registry(root);out=deepcopy(science);visuals=deepcopy(figures);assets={};regions={};registry={}
    require(counts(out['guides'])==[out['meta'][k] for k in ['lessons','worked_examples','worked_steps']],'Existing metadata mismatch')
    expected_registry={p['manifest']['id']:runtime_manifest(p) for p in plans}
    previous=out.get('content_plugins',{'schema':'gaokao-content-runtime-1','packages':{}})
    require(set(previous)=={'schema','packages'} and previous['schema']=='gaokao-content-runtime-1' and isinstance(previous['packages'],dict),'Invalid previous registry; explicit migration required')
    registered=previous['packages']
    require(all(expected_registry.get(k)==v for k,v in registered.items()),'Registered package removed or changed; explicit migration required')
    physics=dataset(root,'js/data/physics.js');cards={c['id']:c for c in physics['cards']};ready=set(out['guides'])
    for p in plans:
        m=p['manifest'];new=set(p['guides']);already=m['id'] in registered
        if already:require(all(out['guides'].get(k)==v for k,v in p['guides'].items()),'Previously generated guide drift')
        else:require(not new.intersection(ready),'Package would replace an existing guide; explicit migration required')
        existing_figures=bool(set(p['figures']['figures']).intersection(visuals['figures']) or new.intersection(visuals['knowledge_ids']))
        if existing_figures:
            require(all(visuals['figures'].get(k)==v for k,v in p['figures']['figures'].items()),'Package would replace figure')
            for key in ['knowledge_ids','examples','questions']:
                require(all(visuals[key].count(row)==1 for row in p['figures'][key]),'Figure ownership or mapping drift')
        for kid in m['knowledge_ids']:
            require(set(cards[kid]['prereq'])<=ready,'Unavailable prerequisite: '+kid);ready.add(kid)
        for path,raw in p['assets'].items():
            require(path not in assets,'Duplicate generated asset')
            require(not (root/path).exists() or (root/path).read_bytes()==raw,'Would replace unrelated asset: '+path)
            assets[path]=raw
        out['guides'].update(p['guides']);regions.update(p['regions']);registry[m['id']]=runtime_manifest(p)
        if not already:
            for key,n in zip(['lessons','worked_examples','worked_steps'],counts(p['guides'])):out['meta'][key]+=n
            out['meta']['outline_deepened_ids']+=m['knowledge_ids'];out['version']+='+'+m['id']
            out['sources'].append({'id':m['id'],'supports':m['knowledge_ids'],'sources':[s for g in p['guides'].values() for s in g['sources']],'scope':'Content package; contact is not independent correctness or mastery.'})
        if not existing_figures:
            visuals['version']+='+'+m['id']
            for key in ['knowledge_ids','new_knowledge_ids','examples','questions']:visuals[key]+=p['figures'][key]
            visuals['figures'].update(p['figures']['figures'])
    out['content_plugins']={'schema':'gaokao-content-runtime-1','packages':registry}
    return out,visuals,assets,regions

def write_outputs(root,science,figures,assets,include_science=True):
    for path,raw in assets.items():
        p=root/path;p.parent.mkdir(parents=True,exist_ok=True);p.write_bytes(raw)
    if include_science and (root/'content/science-module-registry.json').exists():
        from content_plugins.science_modules import write_science
        write_science(root,science)
        include_science=False
    for name,var,value in [('scienceGuides.js','SCIENCE_GUIDES',science),('physicsKinematicsFigures.js','PHYSICS_KINEMATICS_FIGURES',figures)]:
        if name=='scienceGuides.js' and not include_science:continue
        (root/'js/data'/name).write_text('/* Generated by tools/build_teaching_guides.py; registered content. */\nwindow.'+var+' = '+json.dumps(value,ensure_ascii=False,separators=(',',':'))+';\n')

def extend_build(root,science):
    out,figures,assets,_=project(root,science,dataset(root,'js/data/physicsKinematicsFigures.js'))
    write_outputs(root,out,figures,assets,include_science=False);return out

def main():
    parser=argparse.ArgumentParser();parser.add_argument('--root',type=Path,default=Path(__file__).resolve().parents[2]);parser.add_argument('--apply',action='store_true');args=parser.parse_args();root=args.root.resolve()
    science,figures,assets,regions=project(root,dataset(root,'js/data/scienceGuides.js'),dataset(root,'js/data/physicsKinematicsFigures.js'))
    if args.apply:
        write_outputs(root,science,figures,assets)
        report=read(root,'docs/recovery/teaching-build.json');report['science']=science['meta'];(root/'docs/recovery/teaching-build.json').write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n')
        target=root/'docs/generated/content-plugins';target.mkdir(parents=True,exist_ok=True);(target/'region-matrix.json').write_text(json.dumps({'lessons':regions},ensure_ascii=False,indent=2)+'\n')
    print(json.dumps({'science':counts(science['guides']),'packages':science['content_plugins'],'assets':len(assets),'applied':args.apply},ensure_ascii=False))

if __name__=='__main__':main()
