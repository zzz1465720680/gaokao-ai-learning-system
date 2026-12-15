"""CONTEXT RECONSTRUCTION: only complete source excerpts visible to this worker.

This file is not the recovered full original teaching_guides.py. The helper
functions below reproduce the original visible definitions; retained lessons
are added separately. No old whole-file hash was available for this file.
"""

def concept(title, body): return {'title': title, 'body': body}
def example(title, problem, steps, answer, transfer):
    return {'title': title, 'problem': problem, 'steps': [{'title': t, 'body': b} for t,b in steps], 'answer': answer, 'transfer': transfer}
def contrast(left, right, rule): return {'left': left, 'right': right, 'rule': rule}
def guide(hook, concepts, examples, contrasts, pitfalls, recap, anatomy=None):
    return {'hook':hook,'concepts':concepts,'examples':examples,'contrasts':contrasts,'pitfalls':pitfalls,'recap':recap,'anatomy':anatomy or [],'human_reviewed':False,'source':'原创分步教学示例；参考语法规则核对，未经独立教师审校。'}

GUIDES = {}
