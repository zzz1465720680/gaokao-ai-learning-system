// Strict historical projection of the current continuation delta in memory.
const {execFileSync}=require('node:child_process');
const path=require('node:path');
function teachingBeforeContinuationReading(data){
 return JSON.parse(execFileSync('python',['-B','-c',"import json,sys;sys.path.insert(0,'tools/tests');from writing_continuation_reading_scope import project;print(json.dumps(project(json.load(sys.stdin),'teaching')))"] ,{cwd:path.resolve(__dirname,'../..'),input:JSON.stringify(data),encoding:'utf8',maxBuffer:20*1024*1024}));
}
module.exports={teachingBeforeContinuationReading};
