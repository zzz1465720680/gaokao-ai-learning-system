'use strict';
// Synthetic boundary contracts, NOT a model-grading or semantic-accuracy test.
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const plan=JSON.parse(fs.readFileSync(__dirname+'/../docs/reviews/chinese-closed-issues-20261007/bounded-chain-plan.json','utf8'));
const c={};vm.createContext(c);vm.runInContext(fs.readFileSync(__dirname+'/../js/core/chinese-training.js','utf8'),c);const r=c.ChineseTraining;
const empty={schemaVersion:1,strength:'',issues:[],issue_updates:[],nextStep:'可保留'};
const session=(text,mode='reading')=>({id:'boundary',snapshot:{mode,material:plan.material},versions:[{number:1,text}],issueLedger:[]});
for(const text of [plan.gold.expected_revision,'备用车和司机都到位才在周末加开；平日不变，效果等试行后核对。','目前没有成效统计，不能据此断言没有成效。'])assert.equal(r.validate(structuredClone(empty),session(text)).issues.length,0);
assert.equal(r.validate(structuredClone(empty),session('午休时轻声讨论，能让休息的人少受打扰；有急事时可以到走廊外沟通。','expression')).issues.length,0);
const omission={issue_id:'new',claim:plan.gold.actual_issue,status:'open',quote:'每个周末都加开一趟',evidence:plan.gold.evidence,problem:'把有条件的周末加开写成每个周末都实施',hint:'核对哪些周末才具备加开的条件'};
assert.equal(r.validate({...structuredClone(empty),issues:[omission]},session(plan.initial_text)).issues.length,1);
assert.throws(()=>r.validate({...structuredClone(empty),issues:[{...omission,issue_id:'new',evidence:'材料证明没有成效'}]},session(plan.initial_text)),/证据/);
assert.equal(plan.maximum_new_chat_calls,4);assert.ok(plan.material.includes(plan.gold.evidence));
console.log('PASS synthetic zero-issue reasonable summary/expression and negation/condition fixtures; real omission shape; fabricated citation rejected. No model semantic accuracy claim; paid chain not run.');
