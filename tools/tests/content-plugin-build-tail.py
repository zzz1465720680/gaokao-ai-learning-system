"""Test-only reversal/replay of the actual ordered post-registry biology tail.
No production builder, registry, guide, or receipt is changed by this helper.
"""
from copy import deepcopy
from pathlib import Path
import importlib,re,sys,json,ast

def discover_biology_calls(root):
    """Read actual ordered build calls, including literal registered package IDs."""
    entry=ast.parse((root/'tools/build_teaching_guides.py').read_text())
    build=next(n for n in entry.body if isinstance(n,ast.FunctionDef) and n.name=='build')
    aliases={};active=False;calls=[]
    for statement in build.body:
        if isinstance(statement,ast.ImportFrom):
            for name in statement.names:aliases[name.asname or name.name]=(statement.module,name.name)
        if not isinstance(statement,ast.Assign) or not isinstance(statement.value,ast.Call):continue
        call=statement.value
        if not isinstance(call.func,ast.Name):continue
        if call.func.id=='extend_registered_content':active=True;continue
        if not active:continue
        module,method=aliases.get(call.func.id,('',''))
        if module.startswith('content.biology_') and method=='extend_guides':calls.append((module.split('.')[-1],None))
        elif module=='content_plugins.biology' and method in ['extend_guides','extend_package']:
            if method=='extend_guides':package='biology-organelles-transport-five'
            else:
                assert len(call.args)==3 and isinstance(call.args[2],ast.Constant) and isinstance(call.args[2].value,str), 'Registered biology call requires literal identity'
                package=call.args[2].value
            calls.append((None,package))
    return calls

def biology_modules(root):
    from content_plugins import biology as registered
    modules=[]
    for name,package in discover_biology_calls(root):
        if package:
            spec=registered.trusted_profile(package);name=spec['legacy'].__name__.split('.')[-1]
            module=registered if package==registered.ID else registered.adapter_for(package)
        else:module=importlib.import_module('content.'+name)
        modules.append((name,module))
    assert len(modules)==len(set(name for name,module in modules)), 'Duplicate biology tail entry'
    return modules

def detach_biology(science,root):
    from content_plugins import build as b
    modules=biology_modules(root);biology=b.dataset(root,'js/data/biology.js');out=deepcopy(science);active=[]
    for name,module in reversed(modules):
        marker=name+'_extension'
        if marker not in out:
            assert not (set(module.KIDS)&set(out['guides'])),'Partially present tail'
            continue
        active.insert(0,(name,module));selected={kid:out['guides'].pop(kid) for kid in module.KIDS}
        for key,n in zip(['lessons','worked_examples','worked_steps'],b.counts(selected)):out['meta'][key]-=n
        out['meta']['outline_deepened_ids']=[k for k in out['meta']['outline_deepened_ids'] if k not in module.KIDS]
        out['meta']['static_svg_diagrams']-=len(module.KIDS)*6
        assert out['version'].count('+'+module.VERSION)==1;out['version']=out['version'].replace('+'+module.VERSION,'')
        assert sum(x.get('id')==module.VERSION for x in out['sources'])==1;out['sources']=[x for x in out['sources'] if x.get('id')!=module.VERSION]
        out.pop(marker)
        probe=deepcopy(out);probe['meta']['recovery_scope']=''
        suffix=module.extend_guides(probe,biology)['meta']['recovery_scope']
        assert suffix and out['meta']['recovery_scope'].endswith(suffix),'Actual biology scope suffix changed: '+name
        out['meta']['recovery_scope']=out['meta']['recovery_scope'][:-len(suffix)]
    def replay(s):
        for name,module in active:s=module.extend_guides(s,biology)
        return s
    return out,replay

if __name__=='__main__':
    root=Path(__file__).resolve().parents[2];sys.path.insert(0,str(root/'tools'))
    from content_plugins import build as b
    actual=b.dataset(root,'js/data/scienceGuides.js');base,replay=detach_biology(actual,root);rebuilt=replay(base)
    assert actual==rebuilt
    assert json.dumps(actual,ensure_ascii=False,separators=(',',':'))==json.dumps(rebuilt,ensure_ascii=False,separators=(',',':'))
    print('PASS actual ordered biology tail detach/replay: full object and serialization; '+str(len(biology_modules(root)))+' modules')
