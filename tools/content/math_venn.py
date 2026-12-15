"""Deepen an existing mathematics topic with Venn regions, without new questions."""
from pathlib import Path
from copy import deepcopy
import json
HERE=Path(__file__).parent
D=json.loads((HERE/'math_venn_revision.json').read_text());B=json.loads((HERE/'math_venn_baseline.json').read_text())
KID=D['knowledge_id'];VERSION=D['version'];KEY='math_venn_extension'

def source_record():
    return dict(deepcopy(D['source']),subject='math',supports=[KID],scope='已有集合知识点的Venn图形表达；一则原例扩展图解，一则原创人数情境，不新增刷题。')

def validate_guide(g,math):
    if g.get('subject')!='math' or g.get('source_examples_first') is not True:raise ValueError('Venn must retain source example positions')
    if len(g.get('examples',[]))!=2 or sum(len(e.get('steps',[])) for e in g['examples'])!=12:raise ValueError('Venn worked-example scope drift')
    qids=['Q-MATH-LOGIC-0003-TE-02']
    if g.get('review_question_ids')!=qids or g.get('example_review_question_ids')!=[qids,[]]:raise ValueError('Venn per-example reference mapping drift')
    if not all(qid in math['questions'] and math['questions'][qid]['knowledge_id']==KID for qid in qids):raise ValueError('Venn reference target missing/foreign')
    if next((c for c in math['cards'] if c['id']==KID),None)!=B['math_card']:raise ValueError('Original set card changed')
    if {k:q for k,q in math['questions'].items() if q['knowledge_id']==KID}!=B['math_questions']:raise ValueError('Original five set questions changed')
    v=g.get('diagram',{}).get('visual',{})
    if v.get('kind')!='set-venn-regions' or len(v.get('models',[]))!=2 or len(v.get('operations',[]))!=8:raise ValueError('Venn visual scope drift')
    for model in v['models']:
        regions=model['regions'];counts=[len(x) for x in regions] if model['mode']=='elements' else regions
        if len(counts)!=4 or any(not isinstance(n,int) or n<0 for n in counts):raise ValueError('Invalid Venn region count')
        if sum(counts)!=model['universe_size'] or counts[0]+counts[1]!=model['a_size'] or counts[1]+counts[2]!=model['b_size']:raise ValueError('Venn region totals disagree')
        if model['mode']=='elements':
            elements=sum(regions,[])
            if len(set(elements))!=len(elements):raise ValueError('Venn regions must be disjoint')
    predicates={'all-regions':lambda a,b:False,'intersection':lambda a,b:a and b,'union':lambda a,b:a or b,'difference':lambda a,b:a and not b,'complement-a':lambda a,b:not a,'complement-union':lambda a,b:not(a or b),'complement-intersection':lambda a,b:not(a and b),'symmetric-difference':lambda a,b:a!=b}
    bits=[(True,False),(True,True),(False,True),(False,False)]
    if len({o['key'] for o in v['operations']})!=8:raise ValueError('Duplicate Venn operations')
    for op in v['operations']:
        if op['key'] not in predicates or op['mask']!=[predicates[op['key']](*x) for x in bits]:raise ValueError('Venn operation has incorrect region truth table')

def metadata():
    return {'version':VERSION,'knowledge_id':KID,'original_question_count':5,'new_question_count':0,
      'expanded_existing_examples':1,'new_authored_scenarios':1,'source_examples_first':True,
      'example_reference_question_ids':deepcopy(D['guide']['example_review_question_ids']),
      'support_reference_question_ids':D['guide']['review_question_ids'], 'human_reviewed':False}

def extended_meta():
    m=deepcopy(B['science_meta']);m['lessons']+=1;m['worked_examples']+=2;m['worked_steps']+=12;m['native_diagrams']+=1;m['outline_deepened_ids']=[KID]
    m['recovery_scope']+=' Later outline deepening: Venn explanations for an existing set topic; no new knowledge point or questions.'
    return m

def extend_guides(data,math):
    if data.get('version')!=B['science_guides_version'] or data.get('meta')!=B['science_meta'] or KID in data['guides']:raise ValueError('Unknown Venn extension baseline')
    validate_guide(D['guide'],math)
    out=deepcopy(data);out['guides'][KID]=deepcopy(D['guide']);out['sources'].append(source_record());out['meta']=extended_meta();out['version']+='+'+VERSION;out[KEY]=metadata();return out
