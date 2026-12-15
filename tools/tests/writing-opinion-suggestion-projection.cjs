// Strict reviewed opinion-suggestion projection for frozen earlier runtime contracts.
const {execFileSync}=require('node:child_process');
const path=require('node:path');
function teachingBeforeOpinionSuggestion(data){
 return JSON.parse(execFileSync('python',['-B','-c',"import json,sys;sys.path.insert(0,'tools/tests');from writing_opinion_suggestion_scope import project;print(json.dumps(project(json.load(sys.stdin),'teaching')))"] ,{cwd:path.resolve(__dirname,'../..'),input:JSON.stringify(data),encoding:'utf8',maxBuffer:20*1024*1024}));
}
module.exports={teachingBeforeOpinionSuggestion};
